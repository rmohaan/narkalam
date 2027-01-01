package in.muhurtham;

import static in.muhurtham.RuleEngine.*;

import java.io.IOException;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api")
class DecisionApi {

  private final CalendarRepository store;
  private final RuleEngine engine;
  private final Map<String, JsonNode> cities = new LinkedHashMap<>();
  private final JsonNode catalog;

  DecisionApi(CalendarRepository store, RuleEngine engine) {
    this.store = store;
    this.engine = engine;
    for (var city : resource("tamil-nadu.json"))
      cities.put(city.get(0).asString(), city);
    var config =
      (tools.jackson.databind.node.ObjectNode) engine.rules.deepCopy();
    config.set("policy", engine.policy);
    var sources = (tools.jackson.databind.node.ObjectNode) config.get(
      "sources"
    );
    sources.set("classicalYoga", engine.policy.get("namaYoga").get("source"));
    sources.set("ghati", engine.policy.get("namaYoga").get("unitSource"));
    sources.set("vainasikha", engine.personal.get("source"));
    var solar = engine.policy.get("solarDays");
    sources.set("solarDays", solar.get("source"));
    sources.set("karinal", solar.get("karinalSource"));
    sources.set("solarMonth", solar.get("monthSource"));
    sources.set("pada88", engine.personal.get("secondary"));
    sources.set("taraReference", engine.personal.get("taraReference"));
    sources.set("moonReference", engine.personal.get("moonReference"));
    var targets = config.putObject("targets");
    for (int s = 1; s <= 27; s++) for (int p = 0; p <= 4; p++) {
      var avoid = engine.avoid(s, p);
      var entry = targets.putObject(s + "-" + p);
      entry.put("star", avoid.star());
      var a = entry.putArray("quarters");
      for (int j = 0; j < (p == 0 ? 4 : 1); j++) a.add(
        (avoid.quarter() + j) % 108
      );
    }
    // Supply preview lookups from the same functions as the evaluator. Editing
    // a detail popup never sends a temporary profile back to the server.
    var table = config.putObject("lookup");
    var special = table.putArray("special");
    for (int d = 0; d < 7; d++) for (int star = 1; star <= 27; star++) for (
      int sun = 1;
      sun <= 27;
      sun++
    ) special.add(engine.special(d, star, sun));
    var taraException = table.putArray("taraException");
    for (int i = 1; i <= 27; i++) for (
      int q = 1;
      q <= 4;
      q++
    ) taraException.add(engine.taraException(i, q));
    var moonException = table.putArray("moonException");
    for (int phase = 1; phase <= 2; phase++) for (
      int h = 1;
      h <= 12;
      h++
    ) moonException.add(engine.moonException(h, phase));
    var tara = table.putArray("tara");
    var moon = table.putArray("moon");
    var house = table.putArray("house");
    for (int s = 1; s <= 27; s++) {
      for (int b = 1; b <= 27; b++) tara.add(engine.tara(s, b));
      for (int q = 1; q <= 4; q++) moon.add(engine.moon(s, q));
    }
    for (int m = 1; m <= 12; m++) for (int b = 1; b <= 12; b++) house.add(
      engine.house(m, b)
    );
    var selections = config.putObject("selections");
    var rec = config.putObject("recommendations");
    for (int id = 0; id < 14; id++) for (boolean custom : List.of(false, true))
      for (boolean subha : List.of(false, true)) {
        var f = JSON.createObjectNode()
          .put("from", "06:00")
          .put("to", "18:00")
          .put("min", 30)
          .put("custom", custom)
          .put("subha", subha);
        var plan = engine.new Plan("Chennai", id, f);
        var event = plan.e;
        var row = rec.putObject(id + "-" + custom + "-" + subha);
        row.set("day", JSON.valueToTree(plan.weekdays));
        row.set("star", JSON.valueToTree(plan.stars));
        row.set(
          "month",
          event.get("month").isEmpty()
            ? engine.rules.get("generalMonths")
            : event.get("month")
        );
        row.set("hora", engine.rules.get("goodHora"));
        row.set("gow", engine.rules.get("goodGowri"));
        row.set("tithi", event.get("tithi"));
        row.set("rasi", event.get("lagna"));
        row.set(
          "kar",
          custom || event.get("kar").isEmpty()
            ? engine.common.get("kar")
            : event.get("kar")
        );
        row.set("tamil", engine.common.get("tamil"));
        row.putArray("pak").add(0).add(1);
        row.putArray("phase").add(1);
        var yoga = row.putArray("yoga");
        for (var y : engine.common.get("yoga"))
          if (!custom || y.asInt() != 26) yoga.add(y);
        var selected = selections.putObject(id + "-" + custom + "-" + subha);
        for (String k : List.of(
          "month",
          "hora",
          "gow",
          "yoga",
          "tamil",
          "kar"
        )) {
          if (
            k.equals("month")
              ? event.get("month").isEmpty()
              : plan.active.stream().anyMatch(rule -> rule.id().equals(k))
          ) continue;
          selected.set(k, row.get(k));
        }
      }
    catalog = config;
  }

  @GetMapping("/config")
  Object config() {
    return Map.of("rules", catalog, "zones", List.of("Asia/Kolkata"));
  }

  @GetMapping("/rules/version")
  Object version() {
    return Map.of(
      "version",
      engine.policy.get("version"),
      "calendar",
      store.snapshot().engine()
    );
  }

  @GetMapping("/rules/events/{id}")
  Object event(@PathVariable int id) {
    if (id < 0 || id >= 14) throw new ResponseStatusException(
      HttpStatus.NOT_FOUND
    );
    return Map.of(
      "event",
      catalog.get("events").get(id),
      "policy",
      engine.policy,
      "sources",
      catalog.get("sources")
    );
  }

  @GetMapping("/rules/{id}")
  Object rule(@PathVariable String id) {
    if (!engine.policy.has(id)) throw new ResponseStatusException(
      HttpStatus.NOT_FOUND
    );
    return Map.of(
      "id",
      id,
      "version",
      engine.policy.get("version"),
      "definition",
      engine.policy.get(id)
    );
  }

  record Query(
    String city,
    int event,
    Integer ratingEvent,
    LocalDate from,
    LocalDate to,
    JsonNode filters
  ) {}

  @PostMapping("/search")
  ResponseEntity<Result> search(@RequestBody Query q) throws IOException {
    return evaluate(q, false);
  }

  @PostMapping({ "/explain", "/evaluate" })
  ResponseEntity<Result> explain(@RequestBody Query q) throws IOException {
    return evaluate(q, true);
  }

  @PostMapping("/compare")
  ResponseEntity<List<Result>> compare(
    @RequestBody List<Query> queries
  ) throws IOException {
    if (
      queries.isEmpty() || queries.size() > 3
    ) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    var output = new ArrayList<Result>();
    var local = new ArrayList<Result>();
    for (var q : queries) {
      if (q == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
      var result = evaluate(q, true).getBody();
      output.add(result);
      if (result.keys().contains("reference")) {
        var f = (tools.jackson.databind.node.ObjectNode) q.filters.deepCopy();
        f.put("reference", false);
        local.add(
          evaluate(
            new Query(q.city, q.event, q.ratingEvent, q.from, q.to, f),
            false
          ).getBody()
        );
      } else local.add(
        new Result(
          result.version(),
          result.rows(),
          result.failures(),
          List.of(),
          result.keys(),
          result.checks(),
          result.limit()
        )
      );
    }
    output.addAll(local);
    return ResponseEntity.ok()
      .cacheControl(CacheControl.noStore())
      .body(output);
  }

  private ResponseEntity<Result> evaluate(
    Query q,
    boolean audit
  ) throws IOException {
    try {
      var city = cities.get(q.city);
      var f = q.filters;
      require(
        city != null &&
          q.from != null &&
          q.to != null &&
          q.from.getYear() == 2027 &&
          q.to.getYear() == 2027 &&
          !q.from.isAfter(q.to) &&
          (!audit || q.from.equals(q.to)) &&
          f != null &&
          f.isObject()
      );
      String method = f.path("method").asString("");
      require(method.equals("drik") || method.equals("vakya"));
      for (String k : List.of(
        "birth",
        "second",
        "rasi",
        "pada",
        "secondPada",
        "secondRasi",
        "secondBird",
        "secondHalf",
        "lagna",
        "secondLagna",
        "half",
        "bird",
        "block",
        "min"
      ))
        if (f.has(k)) require(
          f.get(k).isIntegralNumber() && f.get(k).canConvertToInt()
        );
      for (String k : List.of(
        "subha",
        "relaxed",
        "reference",
        "custom",
        "ashtama",
        "requireSupport",
        "supportPak",
        "balamExceptions",
        "classicalYoga",
        "karinal",
        "thaniya"
      ))
        if (f.has(k)) require(f.get(k).isBoolean());
      require(f.has("subha") && f.has("block") && f.has("reference"));
      for (String k : List.of("selected", "omit", "prefer"))
        if (f.has(k)) require(f.get(k).isObject());
      var plan = engine.new Plan(q.city, q.event, f);
      require(
        q.ratingEvent == null || q.event == 0 || q.ratingEvent == q.event
      );
      var colours =
        q.ratingEvent == null || q.ratingEvent == q.event
          ? plan
          : engine.new Plan(q.city, q.ratingEvent, f);
      var days = store
        .load(
          city.get(1).asDouble(),
          city.get(2).asDouble(),
          city.get(3).asString(),
          method
        )
        .days()
        .subList(q.from.getDayOfYear() - 1, q.to.getDayOfYear() + 1);
      return ResponseEntity.ok()
        .cacheControl(CacheControl.noStore())
        .body(plan.run(days, audit, colours));
    } catch (IllegalArgumentException ex) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Invalid search settings"
      );
    }
  }
}
