package in.muhurtham;

import java.io.IOException;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

interface CalendarRepository {
  Place load(
    double lat,
    double lon,
    String zone,
    String method
  ) throws IOException;
  Almanac snapshot();
}

@Component
class FileStore implements CalendarRepository {

  private final Path path = Path.of(
    System.getenv().getOrDefault(
      "MUHURTHAM_FILE",
      "../data/panchangam-2027.json"
    )
  ).toAbsolutePath();
  private final JsonMapper mapper = new JsonMapper();
  private volatile Almanac data;

  FileStore() throws IOException {
    data = mapper.readValue(path.toFile(), Almanac.class);
    if (data.schema() == 1 && Set.of("v1.2", "v1.3", "v1.4", "v1.5", "v1.6", "v1.7").contains(data.engine())) {
      // Recompute cached locations from their coordinates. Preserve the old
      // snapshot until the complete replacement passes serialization checks.
      try (var stream = FileStore.class.getResourceAsStream("/rules.json")) {
        var current = mapper.readTree(Objects.requireNonNull(stream)).get("rules");
        var rules = (tools.jackson.databind.node.ObjectNode) data.rules().deepCopy();
        // Replace versioned rule tables together, keeping user coordinates and ephemeris.
        for (String key : List.of("sources", "events", "special", "am", "bad", "dur",
            "generalMonths", "extraVarjyam", "gow", "goodHora", "goodGowri"))
          rules.set(key, current.get(key));
        var locations = new ArrayList<Place>();
        var updated = new Almanac(1, "v1.8", rules, data.start(), data.positions(), locations);
        for (var p : data.locations()) {
          var engine = new CalendarEngine(updated, p.latitude(), p.longitude(), ZoneId.of(p.zone()), p.method());
          locations.add(engine.year(p.id().replaceFirst("_v1[.][234567]$", "_v1.8")));
        }
        persist(updated);
      }
    }
    if (
      data.schema() != 1 ||
      data.positions().length < 9000 ||
      !data.engine().equals("v1.8")
    ) throw new IOException("Incompatible almanac");
    for (String m : List.of("drik", "vakya"))
      load(13.0827, 80.2707, "Asia/Kolkata", m);
  }

  public Almanac snapshot() {
    return data;
  }

  public synchronized Place load(
    double lat,
    double lon,
    String zone,
    String method
  ) throws IOException {
    if (
      !(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) ||
      !ZoneId.getAvailableZoneIds().contains(zone)
    ) throw new ResponseStatusException(
      HttpStatus.BAD_REQUEST,
      "Invalid location"
    );
    String id =
      lat + "_" + lon + "_" + zone + "_" + method + "_" + data.engine();
    for (var p : data.locations()) if (p.id().equals(id)) return p;
    var place = new CalendarEngine(
      data,
      lat,
      lon,
      ZoneId.of(zone),
      method
    ).year(id);
    var list = new ArrayList<>(data.locations());
    list.add(place);
    var updated = new Almanac(
      data.schema(),
      data.engine(),
      data.rules(),
      data.start(),
      data.positions(),
      List.copyOf(list)
    );
    persist(updated);
    return place;
  }

  private void persist(Almanac updated) throws IOException {
    var tmp = Files.createTempFile(path.getParent(), "calendar", ".tmp");
    try {
      mapper.writeValue(tmp.toFile(), updated);
      mapper.readValue(tmp.toFile(), Almanac.class);
      Files.copy(
        path,
        path.resolveSibling(path.getFileName() + ".bak"),
        StandardCopyOption.REPLACE_EXISTING
      );
      Files.move(
        tmp,
        path,
        StandardCopyOption.ATOMIC_MOVE,
        StandardCopyOption.REPLACE_EXISTING
      );
      data = updated;
    } finally {
      Files.deleteIfExists(tmp);
    }
  }
}

@SpringBootApplication
@RestController
public class Planner {

  private final CalendarRepository store;

  private record Location(double lat, double lon, String zone) {}
  private final Set<Location> locations = new HashSet<>();

  public Planner(CalendarRepository store) throws IOException {
    try (var stream = Planner.class.getResourceAsStream("/tamil-nadu.json")) {
      for (var city : new JsonMapper().readTree(Objects.requireNonNull(stream))) {
        locations.add(new Location(city.get(1).asDouble(), city.get(2).asDouble(), city.get(3).asString()));
      }
    }
    this.store = store;
  }

  public static void main(String[] args) {
    SpringApplication.run(Planner.class, args);
  }

  @GetMapping("/api/config")
  public Object config() {
    return Map.of(
      "rules",
      store.snapshot().rules(),
      "zones",
      List.of("Asia/Kolkata")
    );
  }

  @GetMapping("/api/calendar")
  public Object calendar(
    @RequestParam double lat,
    @RequestParam double lon,
    @RequestParam String zone,
    @RequestParam LocalDate from,
    @RequestParam LocalDate to,
    @RequestParam(defaultValue = "drik") String method
  ) throws IOException {
    if (
      !locations.contains(new Location(lat, lon, zone)) ||
      from.getYear() != 2027 ||
      to.getYear() != 2027 ||
      to.isBefore(from) ||
      !List.of("drik", "vakya").contains(method)
    ) throw new ResponseStatusException(
      HttpStatus.BAD_REQUEST,
      "Unsupported calendar request"
    );
    return store
      .load(lat, lon, zone, method)
      .days()
      .subList(from.getDayOfYear() - 1, to.getDayOfYear() + 1);
  }
}
