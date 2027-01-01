package in.muhurtham;

import java.time.*;
import java.util.*;
import java.util.function.Predicate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

// Immutable reference data shared by requests. Plans, traces and birth inputs are request-local.
@Component
final class RuleEngine {

  static final JsonMapper JSON = new JsonMapper();

  static JsonNode resource(String name) {
    try (var in = RuleEngine.class.getResourceAsStream("/" + name)) {
      return JSON.readTree(Objects.requireNonNull(in, name));
    } catch (Exception e) {
      throw new IllegalStateException(name, e);
    }
  }

  static final List<String> SOLAR_CHECKS = List.of("karinal", "thaniya");
  final JsonNode rules, policy, books, common, personal, tolerance;

  static boolean has(JsonNode list, int value) {
    if (list != null) for (var item : list)
      if (item.asInt() == value) return true;
    return false;
  }

  static boolean flag(JsonNode f, String k) {
    return f.path(k).asBoolean(false);
  }

  static int num(JsonNode f, String k) {
    return f.path(k).asInt(0);
  }

  static void require(boolean ok) {
    if (!ok) throw new IllegalArgumentException(
      "Invalid planner request or rule"
    );
  }

  static final Map<String, Integer> limits = Map.ofEntries(
    Map.entry("star", 27),
    Map.entry("tithi", 15),
    Map.entry("kar", 11),
    Map.entry("yoga", 27),
    Map.entry("month", 12),
    Map.entry("tamil", 3),
    Map.entry("hora", 6),
    Map.entry("gow", 7),
    Map.entry("day", 6),
    Map.entry("phase", 2),
    Map.entry("pak", 4),
    Map.entry("rasi", 12)
  );

  private final Map<String, NamaYoga> schedules;

  @org.springframework.beans.factory.annotation.Autowired
  RuleEngine(RuleRepository repository, CalendarRepository calendar) {
    this(repository, calendar.snapshot());
  }

  RuleEngine(RuleRepository repository, Almanac data) {
    rules = repository.rules();
    policy = repository.policy();
    books = repository.calendars();
    common = policy.get("common");
    var yogaPolicy = policy.get("namaYoga");
    require(
      num(yogaPolicy, "half") == 19 &&
        num(yogaPolicy, "secondsPerGhati") == 1440
    );
    var opening = yogaPolicy.get("openingGhatis");
    require(opening.size() == 6);
    for (int id : List.of(1, 6, 9, 10, 13, 15))
      require(
        num(opening, String.valueOf(id)) > 0 && !has(common.get("yoga"), id)
      );
    schedules = Map.of(
      "drik",
      new NamaYoga(data, "drik", yogaPolicy),
      "vakya",
      new NamaYoga(data, "vakya", yogaPolicy)
    );
    personal = policy.get("personal");
    tolerance = policy.get("tolerance");
    require(
      num(policy, "version") > 0 &&
        num(tolerance, "maximum") >= 0 &&
        num(tolerance, "maximum") <= 4 &&
        num(tolerance, "percent") == 20
    );
    for (var id : tolerance.get("eligible")) {
      String k = id.asString();
      require(
        Set.of("personal", "second", "chandra", "partnerChandra").contains(k) ||
          (k.startsWith("filter-") &&
            !k.equals("filter-day") &&
            limits.containsKey(k.substring(7)))
      );
    }
    for (String key : SOLAR_CHECKS) {
      var months = policy.get("solarDays").get(key);
      require(months.isArray() && months.size() == 12);
      for (var dates : months) {
        require(dates.isArray() && !dates.isEmpty());
        var seen = new HashSet<Integer>();
        for (var d : dates)
          require(
            d.isIntegralNumber() &&
              d.asInt() >= 1 &&
              d.asInt() <= 32 &&
              seen.add(d.asInt())
          );
      }
    }
    validateSet("day", policy.get("vehicle").get("weekdays"));
    var conditional = policy.get("vehicle").get("conditionalTithi");
    validateSet("tithi", conditional);
    for (var t : conditional)
      require(!has(rules.get("events").get(5).get("tithi"), t.asInt()));
    validateSet("hora", rules.get("goodHora"));
    validateSet("gow", rules.get("goodGowri"));
    for (String k : List.of("yoga", "kar", "tamil"))
      validateSet(k, common.get(k));

    require(rules.get("events").size() == 14);
    for (int i = 0; i < 14; i++) {
      var e = rules.get("events").get(i);
      require(
        e.get("id").asInt() == i &&
          rules.get("sources").has(e.get("source").asString())
      );
      if (e.has("avoidMonth")) for (var m : e.get("avoidMonth"))
        require(!has(e.get("month"), m.asInt()));
      for (String k : List.of(
        "day",
        "star",
        "tithi",
        "month",
        "kar",
        "lagna",
        "avoidMonth",
        "avoidLagna",
        "peakMonth",
        "preferredHora"
      ))
        if (e.has(k)) validateSet(
          k.equals("lagna") || k.equals("avoidLagna")
            ? "rasi"
            : k.endsWith("Month")
              ? "month"
              : k.equals("preferredHora")
                ? "hora"
                : k,
          e.get(k)
        );
    }
    for (var book : books) {
      require(book.get("rows").size() == 365);
      for (var row : book.get("rows"))
        if (row.isArray()) {
          require(!row.isEmpty() && row.size() % 2 == 0);
          int prev = -1;
          for (var minute : row) {
            require(minute.asInt() > prev && minute.asInt() < 2880);
            prev = minute.asInt();
          }
        }
    }
    require(
      num(personal, "vainasikha") == 22 && num(personal, "quarter") == 88
    );
  }

  static void validateSet(String k, JsonNode a) {
    require(limits.containsKey(k) && a.isArray() && a.size() <= 28);
    for (var v : a)
      require(
        v.isIntegralNumber() &&
          v.asInt() >=
            (Set.of("hora", "gow", "day", "pak").contains(k) ? 0 : 1) &&
          v.asInt() <= limits.get(k)
      );
  }

  int tara(int star, int birth) {
    return Math.floorMod(star - birth, 9) + 1;
  }

  boolean taraException(int count, int pada) {
    int position = ((count - 1) % 9) + 1;
    int blocked = num(
      personal.get("secondRoundBlockedPada"),
      Integer.toString(position)
    );
    return blocked > 0 && count > 9 && (count > 18 || pada != blocked);
  }

  boolean moonException(int house, int phase) {
    return phase == 1 && house != 8 && has(personal.get("waxingHouses"), house);
  }

  static int resolveBird(int star, int half, int direct) {
    require(direct >= -1 && direct < 5 && half >= 0 && half <= 2);
    if (direct >= 0) return direct;
    if (star == 0 || half == 0) return -1;
    int group =
      star <= 5 ? 0 : star <= 11 ? 1 : star <= 16 ? 2 : star <= 21 ? 3 : 4;
    return half == 1 ? group : 4 - group;
  }

  int activity(int bird, long[] span) {
    if (bird < 0) return -1;
    int slot = (int) span[13];
    return (
      rules
        .get("pakshi")
        .get(bird + (span[3] > 15 ? 5 : 0))
        .get(slot / 10)
        .asString()
        .charAt(slot % 10) - '0'
    );
  }

  int house(int moon, int rasi) {
    return Math.floorMod(moon - rasi, 12) + 1;
  }

  int moon(int star, int pada) {
    return ((star - 1) * 4 + pada - 1) / 9 + 1;
  }

  int special(int day, int star, int sun) {
    var special = rules.get("special");
    return (
      (has(special.get("sarvartha").get(day), star) ? 1 : 0) |
      (special.get("amrita").get(day).asInt() == star ? 2 : 0) |
      (day == 4 && star == 8 ? 4 : 0) |
      (day == 0 && star == 8 ? 8 : 0) |
      (has(special.get("ravi"), Math.floorMod(star - sun, 27) + 1) ? 16 : 0)
    );
  }

  record Birth(int star, int pada, int rasi, int partner, int partnerPada) {
    Birth {
      require(
        star >= 0 &&
          star <= 27 &&
          pada >= 0 &&
          pada <= 4 &&
          rasi >= 0 &&
          rasi <= 12 &&
          partner >= 0 &&
          partner <= 27 &&
          partnerPada >= 0 &&
          partnerPada <= 4
      );
    }
  }

  record Avoid(int star, int quarter, boolean uncertain) {
    boolean hit(int s, int p) {
      int delta = Math.floorMod((s - 1) * 4 + p - 1 - quarter, 108);
      return delta == 0 || (uncertain && delta < 4);
    }
  }

  Avoid avoid(int birth, int pada) {
    return new Avoid(
      ((birth - 1 + num(personal, "vainasikha") - 1) % 27) + 1,
      ((birth - 1) * 4 + Math.max(1, pada) - 1 + num(personal, "quarter") - 1) %
        108,
      pada == 0
    );
  }

  record Fact(
    long[] s,
    LocalDate date,
    Day day,
    int civil,
    int star,
    int pada,
    int tithi,
    int phase,
    int moon,
    int pak
  ) {
    int value(String k) {
      return switch (k) {
        case "star" -> star;
        case "tithi" -> tithi;
        case "phase" -> phase;
        case "day" -> civil;
        case "pak" -> pak;
        case "kar" -> (int) s[4];
        case "yoga" -> (int) s[5];
        case "month" -> (int) s[6];
        case "tamil" -> (int) s[7];
        case "hora" -> (int) s[8];
        case "gow" -> (int) s[9];
        case "rasi" -> (int) s[15];
        default -> throw new IllegalArgumentException(k);
      };
    }
  }

  record Rule(
    String id,
    String criterion,
    boolean relaxed,
    Predicate<Fact> fails
  ) {}

  record Segment(
    long start,
    long end,
    long[] span,
    List<String> failed,
    List<String> tolerated
  ) {}

  static final class Window {

    public long start, end;
    public final List<long[]> parts = new ArrayList<>();
    public final List<String> mismatches;
    public final int checks;
    long score;
    public final Map<Long, Map<String, String>> ratings = new HashMap<>();

    Window(long a, List<String> misses, int count) {
      start = a;
      mismatches = misses;
      checks = count;
    }
  }

  record Row(String date, List<Window> times) {}

  record Result(
    int version,
    List<Row> rows,
    Map<String, Long> failures,
    List<Segment> trace,
    List<String> keys,
    int checks,
    int limit
  ) {}

  final class Plan {

    final List<Rule> active = new ArrayList<>();
    final List<Predicate<Fact>> preferences = new ArrayList<>();
    final JsonNode f, e, book;
    final String city;
    final int event, bird, block, left, right, min;
    final boolean custom, subha;
    final NamaYoga schedule;
    final Birth birth;
    final Set<Integer> stars = new LinkedHashSet<>(),
      weekdays = new LinkedHashSet<>();
    final Set<String> relaxable = new HashSet<>();

    void add(String id, String key, boolean optional, Predicate<Fact> fails) {
      active.add(new Rule(id, key, optional && relaxable.contains(id), fails));
    }

    void hard(String id, Predicate<Fact> fails) {
      add(id, id, false, fails);
    }

    boolean solarHit(String key, Fact x) {
      var d = Objects.requireNonNull(x.day.solarAt(x.s[0]));
      return has(
        policy
          .get("solarDays")
          .get(key)
          .get(d.month() - 1),
        d.number()
      );
    }

    boolean festival(Fact x) {
      return has(
        policy.path("festival").path(city).get(x.date.toString()),
        event
      );
    }

    boolean conditionalTithi(Fact x) {
      return (
        event == 5 &&
        has(policy.get("vehicle").get("conditionalTithi"), x.tithi)
      );
    }

    boolean badTithi(Fact x) {
      if (conditionalTithi(x)) return !stars.contains(x.star);
      return e.get("tithi").isEmpty()
        ? has(common.get("blockedTithi"), x.tithi) || x.s[3] == 30
        : !has(e.get("tithi"), x.tithi) || (event == 5 && x.s[3] == 30);
    }

    boolean badHora(Fact x) {
      return (
        !has(rules.get("goodHora"), x.value("hora")) ||
        (x.s[8] == 1 && x.phase == 2)
      );
    }

    boolean badKar(Fact x) {
      return (
        !has(common.get("kar"), x.value("kar")) &&
        !(
          event == 1 &&
          !custom &&
          x.s[4] == num(policy.get("marriage"), "extraKarana")
        )
      );
    }

    boolean badYoga(Fact x) {
      if (
        schedule != null && x.s.length > 17 && x.s[17] > 0 && x.s[0] >= x.s[17]
      ) return false;
      return (
        !has(common.get("yoga"), x.value("yoga")) || (custom && x.s[5] == 26)
      );
    }

    boolean badQuarter(Fact x) {
      return (
        num(
          policy.get("marriage").get("blockedPada"),
          String.valueOf(x.star)
        ) == x.pada
      );
    }

    boolean daylight(Fact x) {
      return (
        x.s[0] >= x.day.rise() && x.s[0] < (x.day.rise() + x.day.set() + 1) / 2
      );
    }

    Plan(String city, int event, JsonNode f) {
      require(event >= 0 && event < 14);
      this.city = city;
      this.event = event;
      this.f = f;
      schedule = flag(f, "classicalYoga")
        ? schedules.get(f.path("method").asString("drik"))
        : null;
      e = rules.get("events").get(event);
      for (var k : tolerance.get("eligible")) relaxable.add(k.asString());
      subha = flag(f, "subha");
      custom = flag(f, "custom");
      block = num(f, "block");
      min = num(f, "min");
      left = clock(f.path("from").asString(""));
      right = clock(f.path("to").asString(""));
      require(block >= 0 && block <= 31 && min > 0 && min <= 1440);
      birth = new Birth(
        num(f, "birth"),
        num(f, "pada"),
        num(f, "rasi"),
        num(f, "second"),
        num(f, "secondPada")
      );
      bird = resolveBird(birth.star, num(f, "half"), f.path("bird").asInt(-1));
      int supportBird = resolveBird(
        birth.partner,
        num(f, "secondHalf"),
        f.path("secondBird").asInt(-1)
      );
      int supportSign = num(f, "secondRasi");
      require(supportSign >= 0 && supportSign <= 12);
      for (String k : List.of("lagna", "secondLagna"))
        require(num(f, k) >= 0 && num(f, k) <= 12);
      if (flag(f, "supportPak")) {
        require(supportBird >= 0);
        hard("supportPak", x -> activity(supportBird, x.s) > 1);
      }
      book = flag(f, "reference") ? books.get(city + event) : null;
      boolean named = event > 0 && event < 13;
      var supplied = rules.get("supplied").get(event);
      for (var star : custom && !supplied.isEmpty() ? supplied : e.get("star"))
        if (
          e.get("star").isEmpty() || has(e.get("star"), star.asInt())
        ) stars.add(star.asInt());
      var days =
        event == 5 ? policy.get("vehicle").get("weekdays") : e.get("day");
      if (days.isEmpty() && (subha || named)) {
        days = common.get("fallbackDays");
        if (event == 11) weekdays.add(0);
      }
      for (var d : days)
        if (
          !(subha || named) || !has(common.get("blockedDays"), d.asInt())
        ) weekdays.add(d.asInt());
      for (String key : SOLAR_CHECKS)
        if (f.path(key).asBoolean(true)) hard(key, x -> solarHit(key, x));
      for (int i = 0; i < 5; i++) {
        int bit = 1 << i;
        if ((block & bit) != 0) hard("block" + i, x -> (x.s[10] & bit) != 0);
      }
      if (subha || named) {
        hard("civil", x -> !weekdays.contains(x.civil));
        hard("vara", x -> !weekdays.contains((int) x.s[11]));
        hard("tithi", this::badTithi);
      }
      if (subha || event == 5) {
        hard("hora", this::badHora);
        hard("gow", x -> !has(rules.get("goodGowri"), x.value("gow")));
      } else if (
        has(f.path("selected").get("hora"), 1) &&
        !flag(f.path("omit"), "hora") &&
        !flag(f.path("prefer"), "hora")
      ) add("moonHora", "hora", false, x -> x.s[8] == 1 && x.phase == 2);
      if (named && !e.get("star").isEmpty()) hard(
        "star",
        x -> !stars.contains(x.star)
      );
      if (named && !e.path("avoidMonth").isEmpty()) hard(
        "month",
        x -> has(e.get("avoidMonth"), x.value("month")) && !festival(x)
      );
      if (event == 5) {
        var pitru = policy.get("vehicle").get("pitru");
        var first = LocalDate.parse(pitru.get(0).asString());
        var last = LocalDate.parse(pitru.get(1).asString());
        hard("pitru", x -> {
          var d = x.s[0] < x.day.rise() ? x.date.minusDays(1) : x.date;
          return !d.isBefore(first) && !d.isAfter(last);
        });
      }
      if (subha) {
        hard("yoga", this::badYoga);
        hard("kar", this::badKar);
        hard("tamil", x -> !has(common.get("tamil"), x.value("tamil")));
      }
      if (flag(e, "beforeNoon")) hard("daylight", x -> !daylight(x));
      if (!e.path("avoidLagna").isEmpty()) add(
        "avoidLagna",
        "rasi",
        false,
        x -> x.s[15] == 0 || has(e.get("avoidLagna"), x.value("rasi"))
      );
      if (event == 1) hard("quarter", this::badQuarter);
      personalRules(birth.star, birth.pada, false);
      personalRules(birth.partner, birth.partnerPada, true);
      lunarRules(birth.rasi, false);
      lunarRules(supportSign, true);
      for (String k : f.path("selected").propertyNames()) {
        var list = f.get("selected").get(k);
        validateSet(k, list);
        if (list.isEmpty()) continue;
        boolean omit = flag(f.path("omit"), k);
        if (k.equals("pak")) require(bird >= 0);
        if (!omit && flag(f.path("prefer"), k)) preferences.add(x ->
          has(list, x.value(k))
        );
        else add(
          "filter-" + k,
          k.equals("day") ? "civil" : k,
          !omit,
          x -> has(list, x.value(k)) == omit
        );
      }
    }

    // Count inclusive from each person's own birth star and quarter. These hard
    // exclusions are independent of the nine-position Tara cycle.
    void lunarRules(int sign, boolean partner) {
      if (sign == 0) return;
      if (flag(f, "ashtama")) hard(
        partner ? "partnerAshtama" : "ashtama",
        x -> house(x.moon, sign) == 8
      );
      if (partner && !f.path("requireSupport").asBoolean(true)) return;
      String key = partner ? "partnerChandra" : "chandra";
      add(key, key, true, x -> {
        int h = house(x.moon, sign);
        return (
          !has(personal.get("chandra"), h) &&
          !(
            f.path("balamExceptions").asBoolean(true) &&
            moonException(h, x.phase)
          )
        );
      });
    }

    void personalRules(int star, int pada, boolean partner) {
      if (star == 0) return;
      String key = partner ? "second" : "personal";
      Avoid a = avoid(star, pada);
      hard(partner ? "partner22" : "vainasikha", x -> x.star == a.star);
      hard(partner ? "partner88" : "pada88", x -> a.hit(x.star, x.pada));
      if (partner && !f.path("requireSupport").asBoolean(true)) return;
      add(
        key,
        key,
        true,
        x ->
          !has(personal.get("tara"), tara(x.star, star)) &&
          !(
            f.path("balamExceptions").asBoolean(true) &&
            taraException(Math.floorMod(x.star - star, 27) + 1, x.pada)
          )
      );
    }

    Fact fact(long[] s, LocalDate date, Day day) {
      int star = (int) s[2],
        p = (int) s[12],
        phase = s[3] > 15 ? 2 : 1;
      int pak = activity(bird, s);
      return new Fact(
        s,
        date,
        day,
        date.getDayOfWeek().getValue() % 7,
        star,
        p,
        (((int) s[3] - 1) % 15) + 1,
        phase,
        moon(star, p),
        pak
      );
    }

    Map<String, String> ratings(Fact x) {
      var m = new HashMap<String, String>();
      for (String key : SOLAR_CHECKS)
        m.put(key, solarHit(key, x) ? "bad" : "good");
      boolean named = event > 0 && event < 13;
      for (String k : List.of(
        "civil",
        "vara",
        "hora",
        "gow",
        "tamil",
        "yoga",
        "tithi",
        "kar"
      ))
        m.put(k, "good");
      m.put(
        "star",
        stars.contains(x.star)
          ? named
            ? "preferred"
            : "good"
          : named && !e.get("star").isEmpty()
            ? "bad"
            : "neutral"
      );
      m.put(
        "rasi",
        has(e.get("lagna"), x.value("rasi"))
          ? named
            ? "preferred"
            : "good"
          : "neutral"
      );
      m.put("phase", x.phase == 1 ? "good" : "neutral");
      if (
        !custom && e.get("kar").size() < 6 && has(e.get("kar"), x.value("kar"))
      ) m.put("kar", "preferred");
      if (has(e.get("preferredHora"), x.value("hora"))) m.put(
        "hora",
        "preferred"
      );
      int month = x.value("month");
      m.put(
        "month",
        festival(x) || has(e.get("peakMonth"), month)
          ? "preferred"
          : has(e.get("avoidMonth"), month)
            ? "bad"
            : has(
                  e.get("month").isEmpty()
                    ? rules.get("generalMonths")
                    : e.get("month"),
                  month
                )
              ? "good"
              : "neutral"
      );
      if (
        named &&
        !e.get("day").isEmpty() &&
        (event == 5 ||
          !e.get("day").equals(rules.get("events").get(0).get("day")))
      ) {
        m.put("civil", "preferred");
        m.put("vara", "preferred");
      }
      if (
        named &&
        !e.get("tithi").isEmpty() &&
        !e.get("tithi").equals(rules.get("events").get(0).get("tithi"))
      ) m.put("tithi", "preferred");
      // General windows may contain values rejected by event-only searches.
      if (event == 1 && badQuarter(x)) m.put("star", "bad");
      if (
        !e.path("avoidLagna").isEmpty() &&
        (x.value("rasi") == 0 || has(e.get("avoidLagna"), x.value("rasi")))
      ) m.put("rasi", "bad");
      if (flag(e, "beforeNoon")) m.put(
        "daylight",
        daylight(x) ? "preferred" : "bad"
      );
      else if (event == 10 && daylight(x)) m.put("daylight", "preferred");
      if (conditionalTithi(x)) m.put("tithi", "good");
      if (badTithi(x)) m.put("tithi", "bad");
      if (badHora(x)) m.put("hora", "bad");
      if (badYoga(x)) m.put("yoga", "bad");
      if (badKar(x)) m.put("kar", "bad");
      if (!has(rules.get("goodGowri"), x.value("gow"))) m.put("gow", "bad");
      if (!has(common.get("tamil"), x.value("tamil"))) m.put("tamil", "bad");
      if (!weekdays.contains(x.civil)) m.put("civil", "bad");
      if (!weekdays.contains((int) x.s[11])) m.put("vara", "bad");
      return m;
    }

    List<long[]> published(LocalDate date, long mid) {
      List<long[]> out = new ArrayList<>();
      if (book != null) for (int d = -1; d <= 0; d++) {
        int index = date.getDayOfYear() - 1 + d;
        if (index < 0) continue;
        var row = book.get("rows").get(index);
        if (!row.isArray()) continue;
        for (int i = 0; i < row.size(); i += 2) {
          long a = mid + Math.max(0, row.get(i).asInt() + 1440 * d) * 60L,
            b = mid + Math.min(1440, row.get(i + 1).asInt() + 1440 * d) * 60L;
          if (b > a) out.add(new long[] { a, b });
        }
      }
      return out;
    }

    // An input span has constant Panchangam values. Further split it only at
    // clock, civil-date and publication boundaries. Use half-open intervals.
    Result run(List<Day> days, boolean explain) {
      return run(days, explain, this);
    }

    // General results keep their own filters and boundaries. Only the per-span
    // colour assessment uses the selected occasion.
    Result run(List<Day> days, boolean explain, Plan colours) {
      var rows = new ArrayList<Row>();
      var failures = new LinkedHashMap<String, Long>();
      var trace = new ArrayList<Segment>();
      int count =
        (int) active.stream().map(Rule::criterion).distinct().count() +
        (book == null ? 0 : 1);
      int allowed = flag(f, "relaxed")
        ? Math.min(
            num(tolerance, "maximum"),
            (count * num(tolerance, "percent")) / 100
          )
        : 0;
      var keys = new ArrayList<>(active.stream().map(Rule::id).toList());
      if (book != null) keys.add("reference");
      for (int i = 1; i < days.size(); i++) {
        Day day = days.get(i);
        var date = LocalDate.parse(day.date());
        long mid = date.toEpochDay() * 86400 - 19800;
        var spans = published(date, mid);
        var times = new ArrayList<Window>();
        var cuts = new TreeSet<Long>();
        cuts.add(mid);
        cuts.add(mid + 86400);
        cuts.add(mid + left * 60L);
        cuts.add(mid + right * 60L);
        for (var span : spans) {
          cuts.add(span[0]);
          cuts.add(span[1]);
        }
        int traceStart = trace.size();
        for (int j = i - 1; j <= i; j++) for (long[] s : schedule == null
          ? days.get(j).spans()
          : schedule.split(days.get(j).spans())) {
          long end = Math.min(mid + 86400, s[1]);
          for (long a = Math.max(mid, s[0]), b; a < end; a = b) {
            b = Math.min(end, cuts.higher(a));
            long time = (a - mid) / 60;
            if (
              left < right
                ? time < left || time >= right
                : time < left && time >= right
            ) continue;
            var x = fact(s, date, day);
            var failed = new ArrayList<String>();
            var misses = new ArrayList<String>();
            for (var rule : active)
              if (rule.fails.test(x)) {
                (rule.relaxed ? misses : failed).add(rule.id);
                if (!explain && !failed.isEmpty()) break;
              }
            if (book != null) {
              boolean inside = false;
              for (var span : spans)
                if (a >= span[0] && a < span[1]) inside = true;
              if (!inside) failed.add("reference");
            }
            if (
              !failed.isEmpty() ||
              misses.size() > (conditionalTithi(x) ? 0 : allowed)
            ) {
              failed.addAll(misses);
              misses.clear();
            }
            if (explain) trace.add(new Segment(a, b, s, failed, misses));
            if (!failed.isEmpty()) {
              String key = failed.getFirst();
              if (key.startsWith("filter-")) key = key.substring(7);
              if (key.startsWith("block")) key = "block";
              else if (key.equals("civil") || key.equals("vara")) key = "day";
              failures.merge(key, b - a, Long::sum);
              continue;
            }
            if (
              times.isEmpty() ||
              times.getLast().end != a ||
              !times.getLast().mismatches.equals(misses)
            ) times.add(new Window(a, misses, count));
            var window = times.getLast();
            window.end = b;
            if (window.parts.isEmpty() || window.parts.getLast() != s) {
              window.parts.add(s);
              window.ratings.put(s[0], colours.ratings(x));
            }
            for (var pref : preferences)
              if (pref.test(x)) window.score += b - a;
          }
        }
        for (var it = times.iterator(); it.hasNext(); ) {
          var w = it.next();
          if (w.end / 60 - (w.start + 59) / 60 >= min) continue;
          it.remove();
          failures.merge("min", 1L, Long::sum);
          if (explain) for (var t : trace.subList(traceStart, trace.size()))
            if (t.start >= w.start && t.end <= w.end) t.failed.add("min");
        }
        if (!times.isEmpty()) rows.add(new Row(day.date(), times));
      }
      if (!preferences.isEmpty()) rows.sort(
        Comparator.comparingLong((Row row) ->
          row.times
            .stream()
            .mapToLong(w -> w.score)
            .sum()
        ).reversed()
      );
      return new Result(
        num(policy, "version"),
        rows,
        failures,
        trace,
        keys,
        count,
        allowed
      );
    }
  }

  static int clock(String text) {
    require(text.matches("([01][0-9]|2[0-3]):[0-5][0-9]"));
    return (
      Integer.parseInt(text.substring(0, 2)) * 60 +
      Integer.parseInt(text.substring(3))
    );
  }
}
