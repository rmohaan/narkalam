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
    if (data.schema() == 1 && Set.of("v1.2", "v1.3", "v1.4").contains(data.engine())) {
      // Recompute cached locations from their coordinates. Preserve the old
      // snapshot until the complete replacement passes serialization checks.
      try (var stream = FileStore.class.getResourceAsStream("/rules.json")) {
        var current = mapper.readTree(Objects.requireNonNull(stream)).get("rules");
        var rules = (tools.jackson.databind.node.ObjectNode) data.rules().deepCopy();
        if (rules.get("sources") instanceof tools.jackson.databind.node.ObjectNode sources)
          for (String key : List.of("february", "sarvartha", "amrita", "ravi", "vehicleHora"))
            sources.set(key, current.get("sources").get(key));
        var vehicle = (tools.jackson.databind.node.ObjectNode) rules.get("events").get(5);
        vehicle.set("hora", current.get("events").get(5).get("hora"));
        rules.set("special", current.get("special"));
        ((tools.jackson.databind.node.ArrayNode) rules.get("am")).set(4, current.get("am").get(4));
        rules.set("dur", current.get("dur"));
        rules.set("extraVarjyam", current.get("extraVarjyam"));
        var locations = new ArrayList<Place>();
        var updated = new Almanac(1, "v1.5", rules, data.start(), data.positions(), locations);
        for (var p : data.locations()) {
          var engine = new CalendarEngine(updated, p.latitude(), p.longitude(), ZoneId.of(p.zone()), p.method());
          locations.add(engine.year(p.id().replaceFirst("_v1[.][234]$", "_v1.5")));
        }
        persist(updated);
      }
    }
    if (
      data.schema() != 1 ||
      data.positions().length < 9000 ||
      !data.engine().equals("v1.5")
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

  public Planner(CalendarRepository store) {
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
      new TreeSet<>(ZoneId.getAvailableZoneIds())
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
