package in.muhurtham;

import static in.muhurtham.RuleEngine.*;
import static org.junit.jupiter.api.Assertions.*;

import java.io.File;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import tools.jackson.databind.node.ObjectNode;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class RuleEngineTest {

  static RuleEngine engine;
  static Almanac data;
  static final String DEFAULTS =
    "{\"subha\":true,\"reference\":true,\"min\":30,\"from\":\"06:00\",\"to\":\"18:00\",\"block\":31,\"bird\":-1}";

  static ObjectNode filters() {
    return (ObjectNode) JSON.readTree(DEFAULTS);
  }

  @BeforeAll
  static void load() throws Exception {
    data = JSON.readValue(
      new File("../data/panchangam-2027.json"),
      Almanac.class
    );
    engine = new RuleEngine(new FileRuleRepository(), data);
  }

  @Test
  void participantExceptionsRespectRoundTransitQuarterAndPhase() {
    for (int birth = 1; birth <= 27; birth++) for (
      int star = 1;
      star <= 27;
      star++
    ) {
      int count = Math.floorMod(star - birth, 27) + 1;
      for (int pada = 1; pada <= 4; pada++) {
        boolean expected = switch (count) {
          case 12 -> pada != 1;
          case 14 -> pada != 4;
          case 16 -> pada != 3;
          case 21, 23, 25 -> true;
          default -> false;
        };
        assertEquals(expected, engine.taraException(count, pada));
      }
    }
    for (int phase = 1; phase <= 2; phase++) for (
      int h = 1;
      h <= 12;
      h++
    ) assertEquals(
      phase == 1 && Set.of(2, 5, 9).contains(h),
      engine.moonException(h, phase)
    );
  }

  @Test
  void sevenOpeningPeriodsAndBothCalendars() {
    var policy = engine.policy.get("namaYoga");
    var minutes = Map.of(1, 72, 6, 144, 9, 120, 10, 144, 13, 216, 15, 72);
    for (int id = 1; id <= 27; id++) {
      assertEquals(
        100 + (id == 19 ? 40001 : minutes.getOrDefault(id, 0) * 60),
        NamaYoga.cutoff(policy, id, 100, 80101)
      );
    }
    for (String method : List.of("drik", "vakya")) {
      var cal = new CalendarEngine(
        data,
        11.00555,
        76.96612,
        ZoneId.of("Asia/Kolkata"),
        method
      );
      var schedule = new NamaYoga(data, method, policy);
      var seen = new HashSet<Integer>();
      for (int d = 1; d <= 365; d++) {
        var day = cal.day(LocalDate.ofYearDay(2027, d));
        long cursor = day.rise();
        for (var s : schedule.split(day.spans())) {
          assertEquals(cursor, s[0]);
          assertTrue(s[1] > s[0]);
          cursor = s[1];
          int id = (int) s[5];
          if (!minutes.containsKey(id) && id != 19) {
            assertEquals(17, s.length);
            continue;
          }
          assertEquals(18, s.length);
          long start = cal.yogaStarts.floorKey(s[0]),
            end = cal.yogaStarts.higherKey(start);
          assertEquals(
            id == 19 ? (start + end + 1) / 2 : start + minutes.get(id) * 60L,
            s[17]
          );
          assertTrue(s[0] >= s[17] || s[1] <= s[17]);
          if (s[0] == s[17]) seen.add(id);
        }
        assertEquals(day.next(), cursor);
      }
      assertEquals(Set.of(1, 6, 9, 10, 13, 15, 19), seen);
    }
  }

  void compare(boolean vehicle) {
    var expected = resource("baseline9.json");
    int checked = 0;
    List<String> changes = new ArrayList<>();
    for (var city : resource("tamil-nadu.json"))
      for (var method : List.of("drik", "vakya")) {
        String name = city.get(0).asString();
        double lat = city.get(1).asDouble(),
          lon = city.get(2).asDouble();
        var days = data
          .locations()
          .stream()
          .filter(
            p ->
              p.latitude() == lat &&
              p.longitude() == lon &&
              p.method().equals(method)
          )
          .findFirst()
          .orElseGet(() ->
            new CalendarEngine(
              data,
              lat,
              lon,
              ZoneId.of("Asia/Kolkata"),
              method
            ).year("test")
          )
          .days();
        assertEquals(366, days.size());
        for (int e = 0; e < 14; e++) {
          if ((e == 5) != vehicle) continue;
          String key = name + "/" + method + "/" + e;
          var result = engine.new Plan(
            name,
            e,
            filters().put("karinal", false).put("thaniya", false)
          ).run(days, false);
          // Independently clip the prior results at sunrise and reapply duration.
          var expectedWindows = new ArrayList<String>();
          for (var row : result.rows()) {
            var d = days.get(LocalDate.parse(row.date()).getDayOfYear());
            for (var w : row.times()) {
              long a = w.start,
                b = w.end;
              if (blocked(d.priorSolar())) a = Math.max(a, d.rise());
              if (blocked(d.solar())) b = Math.min(b, d.rise());
              if (b / 60 - (a + 59) / 60 >= 30) expectedWindows.add(
                row.date() + "/" + a + "/" + b
              );
            }
          }
          var current = engine.new Plan(name, e, filters()).run(days, false);
          var found = new ArrayList<String>();
          for (var row : current.rows())
            for (var w : row.times())
              found.add(row.date() + "/" + w.start + "/" + w.end);
          assertEquals(expectedWindows, found, key);
          var actual = JSON.createObjectNode();
          for (var row : result.rows())
            actual.set(
              row.date(),
              JSON.valueToTree(
                row
                  .times()
                  .stream()
                  .map(w -> List.of(w.start, w.end))
                  .toList()
              )
            );
          var book = expected.get(key);
          assertNotNull(book);
          for (var d : days.subList(1, 366)) {
            if (
              !book
                .path(d.date())
                .toString()
                .equals(actual.path(d.date()).toString())
            ) changes.add(
              key +
                " " +
                d.date() +
                " " +
                book.path(d.date()) +
                " -> " +
                actual.path(d.date())
            );
            checked++;
          }
        }
      }
    assertEquals((vehicle ? 1 : 13) * 12 * 365, checked);
    try {
      java.nio.file.Files.write(
        java.nio.file.Path.of(
          "target",
          vehicle ? "vehicle-impact.txt" : "other-impact.txt"
        ),
        changes
      );
    } catch (java.io.IOException ex) {
      throw new java.io.UncheckedIOException(ex);
    }
    // Preserve the original baseline and allow only the reviewed Dwadashi additions.
    if (vehicle) assertEquals(
      resource("vehicle11.json"),
      JSON.valueToTree(changes)
    );
    else assertTrue(changes.isEmpty(), changes::toString);
  }

  @Test
  @Order(1)
  void vehicle() {
    compare(true);
  }

  @Test
  @Order(2)
  void allOtherEvents() {
    compare(false);
  }

  @Test
  void allBirthQuarters() {
    for (int star = 1; star <= 27; star++) for (int p = 0; p <= 4; p++) {
      var a = engine.avoid(star, p);
      assertEquals(star <= 6 ? star + 21 : star - 6, a.star());
      for (int i = 0; i < 108; i++) {
        boolean hit = false;
        for (int q = 1; q <= 4; q++) if (
          (p == 0 || q == p) && ((star - 1) * 4 + q + 86) % 108 == i
        ) hit = true;
        assertEquals(hit, a.hit(i / 4 + 1, (i % 4) + 1));
      }
    }
  }

  @Test
  void strictInAllModes() {
    var input = filters()
      .put("birth", 1)
      .put("pada", 2)
      .put("subha", false)
      .put("relaxed", true)
      .put("reference", false)
      .put("block", 0);
    long t = LocalDate.of(2027, 2, 18).toEpochDay() * 86400 + 12000;
    var prev = new Day("2027-02-17", 0, 0, 0, 0, List.of());
    var spans = List.of(
      new long[] {
        t,
        t + 3600,
        22,
        13,
        3,
        3,
        11,
        1,
        3,
        4,
        0,
        4,
        1,
        0,
        19800,
        2,
        23,
      },
      new long[] {
        t + 3600,
        t + 7200,
        23,
        13,
        3,
        3,
        11,
        1,
        3,
        4,
        0,
        4,
        1,
        0,
        19800,
        2,
        23,
      },
      new long[] {
        t + 7200,
        t + 10800,
        23,
        13,
        3,
        3,
        11,
        1,
        3,
        4,
        0,
        4,
        2,
        0,
        19800,
        2,
        23,
      }
    );
    var days = List.of(
      prev,
      new Day(
        "2027-02-18",
        0,
        t,
        t + 43200,
        t + 86400,
        spans,
        new SolarDate(11, 6),
        new SolarDate(11, 5)
      )
    );
    for (int e = 0; e < 14; e++) {
      var r = engine.new Plan("Coimbatore", e, input).run(days, true);
      assertTrue(r.trace().get(0).failed().contains("vainasikha"));
      assertTrue(r.trace().get(1).failed().contains("pada88"));
      assertFalse(r.trace().get(2).failed().contains("pada88"));
      for (var row : r.rows())
        for (var w : row.times()) assertTrue(w.start >= t + 7200);
    }
    assertTrue(
      engine.new Plan("Coimbatore", 0, input.put("pada", 0))
        .run(days, true)
        .rows()
        .isEmpty()
    );
  }

  @Test
  void vehicleDwadashiRequiresAnExactMatch() {
    long t = LocalDate.of(2027, 2, 18).toEpochDay() * 86400 + 12000;
    var input = filters().put("reference", false).put("relaxed", true);
    var span = new long[] {
      t,
      t + 3600,
      7,
      12,
      2,
      3,
      11,
      1,
      3,
      2,
      0,
      4,
      3,
      0,
      19800,
      2,
      23,
    };
    var days = List.of(
      new Day("2027-02-17", 0, 0, 0, 0, List.of()),
      new Day(
        "2027-02-18",
        0,
        t,
        t + 43200,
        t + 86400,
        List.of(span),
        new SolarDate(11, 6),
        new SolarDate(11, 5)
      )
    );
    for (int lunarDay : List.of(12, 27)) {
      span[3] = lunarDay;
      var plan = engine.new Plan("Coimbatore", 5, input);
      assertFalse(plan.run(days, true).rows().isEmpty());
      span[2] = 19;
      assertTrue(plan.run(days, true).rows().isEmpty());
      span[2] = 7;
      var adverse = engine.new Plan(
        "Coimbatore",
        5,
        input.deepCopy().put("rasi", 12)
      );
      assertTrue(adverse.run(days, true).rows().isEmpty());
      span[3] = 13;
      assertFalse(adverse.run(days, true).rows().isEmpty());
    }
  }

  @Test
  void generalWindowsUseEverySelectedEventRatingWithoutChangingTimes() {
    long t = LocalDate.of(2027, 2, 11).toEpochDay() * 86400 + 12000;
    var spans = List.of(
      new long[] {
        t,
        t + 3600,
        27,
        5,
        6,
        3,
        10,
        1,
        3,
        2,
        0,
        4,
        2,
        0,
        19800,
        11,
        23,
      },
      new long[] {
        t + 3600,
        t + 7200,
        27,
        5,
        6,
        3,
        10,
        1,
        3,
        2,
        0,
        4,
        4,
        0,
        19800,
        11,
        23,
      }
    );
    var day = new Day(
      "2027-02-11",
      0,
      t - 18000,
      t + 25200,
      t + 68400,
      spans,
      new SolarDate(10, 28),
      new SolarDate(10, 27)
    );
    var days = List.of(new Day("2027-02-10", 0, 0, 0, 0, List.of()), day);
    for (boolean custom : List.of(false, true)) {
      var f = filters().put("custom", custom);
      var general = engine.new Plan("Chennai", 0, f);
      for (int i = 0; i < 14; i++) {
        var event = engine.new Plan("Chennai", i, f);
        var result = general.run(days, true, event);
        assertEquals(1, result.rows().size());
        var times = result.rows().getFirst().times();
        assertEquals(1, times.size());
        var w = times.getFirst();
        assertEquals(t, w.start);
        assertEquals(t + 7200, w.end);
        for (var s : spans)
          assertEquals(
            event.ratings(event.fact(s, LocalDate.parse(day.date()), day)),
            w.ratings.get(s[0])
          );
        if (i == 5) assertEquals("preferred", w.ratings.get(t).get("star"));
        if (i == 1) assertEquals("bad", w.ratings.get(t + 3600).get("star"));
        if (i == 4) assertEquals("bad", w.ratings.get(t).get("rasi"));
        if (i == 9) assertEquals(
          "bad",
          w.ratings.get(t + 3600).get("daylight")
        );
      }
    }
  }

  // Independent transcription of the two columns in the published table.
  static final String[] KARI = {
    "6 15",
    "7 16 17",
    "1 6",
    "2 10 20",
    "2 9 28",
    "16 29",
    "6 20",
    "1 10 17",
    "6 9 11",
    "1 2 3 11 17",
    "15 16 17",
    "6 15 19",
  };
  static final String[] THANI = {
    "3 20",
    "22",
    "27 22",
    "7 20",
    "7 18",
    "9 26",
    "8",
    "14 20",
    "26 8",
    "8 15",
    "15 24",
    "18 24",
  };

  static boolean hit(SolarDate date, String[] table) {
    return Arrays.asList(table[date.month() - 1].split(" ")).contains(
      "" + date.number()
    );
  }

  static boolean blocked(SolarDate d) {
    return hit(d, KARI) || hit(d, THANI);
  }

  @Test
  void solarDatesAndStrictSwitches() {
    for (var p : data.locations()) {
      var days = p.days();
      var f = filters()
        .put("relaxed", true)
        .put("subha", false)
        .put("block", 0)
        .put("from", "00:00")
        .put("to", "00:00");
      var plan = engine.new Plan("Chennai", 0, f);
      int kari = 0,
        thani = 0,
        both = 0;
      for (var d : days.subList(1, 366)) {
        var date = LocalDate.parse(d.date());
        assertEquals(
          d.priorSolar().month() == d.solar().month()
            ? d.priorSolar().number() + 1
            : 1,
          d.solar().number()
        );
        assertEquals(d.priorSolar(), d.solarAt(d.rise() - 1));
        assertEquals(d.solar(), d.solarAt(d.rise()));
        var fact = plan.fact(d.spans().getFirst(), date, d);
        boolean a = hit(d.solar(), KARI),
          b = hit(d.solar(), THANI);
        assertEquals(a, plan.solarHit("karinal", fact));
        assertEquals(b, plan.solarHit("thaniya", fact));
        if (a) kari++;
        if (b) thani++;
        if (a && b) both++;
      }
      assertEquals(34, kari);
      assertEquals(22, thani);
      assertEquals(2, both);
      for (int mask = 0; mask < 4; mask++) {
        var input = f
          .deepCopy()
          .put("karinal", (mask & 1) > 0)
          .put("thaniya", (mask & 2) > 0);
        var day = days
          .stream()
          .filter(d -> d.solar().equals(new SolarDate(11, 15)))
          .findFirst()
          .orElseThrow();
        int idx = days.indexOf(day);
        var out = engine.new Plan("Chennai", 0, input).run(
          days.subList(idx - 1, idx + 1),
          true
        );
        for (var part : out.trace()) {
          assertEquals(
            part.start() >= day.rise() && (mask & 1) > 0,
            part.failed().contains("karinal")
          );
          assertEquals(
            part.start() >= day.rise() && (mask & 2) > 0,
            part.failed().contains("thaniya")
          );
          assertTrue(part.tolerated().isEmpty());
        }
      }
    }
  }
}
