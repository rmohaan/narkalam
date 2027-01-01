package in.muhurtham;

import static java.lang.Math.*;

import java.time.*;
import java.util.*;
import tools.jackson.databind.JsonNode;

record SolarDate(int month, int number) {
  // The file starts on 31 December. Margazhi 1 precedes the ephemeris.
  static List<Day> annotate(List<Day> days) {
    var result = new ArrayList<Day>(days.size());
    var start = LocalDate.of(2026, 12, 16);
    SolarDate previous = null;
    for (Day d : days) {
      if (d.spans().isEmpty()) {
        result.add(d);
        continue;
      }
      // The sign immediately before local sunset determines the Tamil date.
      int month = (int) d
        .spans()
        .stream()
        .filter(s -> s[0] < d.set() && d.set() <= s[1])
        .findFirst()
        .orElseThrow()[6];
      var date = LocalDate.parse(d.date());
      if (previous != null && previous.month() != month) start = date;
      var current = new SolarDate(
        month,
        Math.toIntExact(date.toEpochDay() - start.toEpochDay() + 1)
      );
      result.add(
        new Day(
          d.date(),
          d.previous(),
          d.rise(),
          d.set(),
          d.next(),
          d.spans(),
          current,
          previous
        )
      );
      previous = current;
    }
    return List.copyOf(result);
  }
}

record Day(
  String date,
  long previous,
  long rise,
  long set,
  long next,
  List<long[]> spans,
  SolarDate solar,
  SolarDate priorSolar
) {
  Day(
    String date,
    long previous,
    long rise,
    long set,
    long next,
    List<long[]> spans
  ) {
    this(date, previous, rise, set, next, spans, null, null);
  }

  SolarDate solarAt(long t) {
    return t < rise ? priorSolar : solar;
  }
}

record Place(
  String id,
  String method,
  double latitude,
  double longitude,
  String zone,
  List<Day> days
) {
  Place {
    days = SolarDate.annotate(days);
  }
}

record Almanac(
  int schema,
  String engine,
  JsonNode rules,
  long start,
  double[][] positions,
  List<Place> locations
) {}

final class CalendarEngine {

  private final Almanac data;
  private final JsonNode rules;
  final NavigableMap<Long, Integer> yogaStarts = new TreeMap<>();
  private final NavigableSet<Long> boundaries = new TreeSet<>();
  private final NavigableMap<Long, Long> voids = new TreeMap<>();
  private final double lat, lon;
  private final ZoneId zone;
  private final String method;
  private final Map<LocalDate, long[]> solar = new HashMap<>();
  private static final LocalDate FIRST = LocalDate.of(2026, 12, 31);

  CalendarEngine(
    Almanac data,
    double latitude,
    double longitude,
    ZoneId zone,
    String method
  ) {
    this.method = method;
    this.data = data;
    rules = data.rules();
    lat = toRadians(latitude);
    lon = longitude;
    this.zone = zone;
    // Locate every angular boundary once. No minute sampling of search results.
    long end = data.start() + 3600L * (data.positions().length - 2);
    Long last = null;
    for (long t = data.start(); t < end; t += 3600) {
      for (int k = 0; k < 6; k++) {
        int before = index(t, k);
        if (index(t + 3600, k) == before) continue;
        long a = t,
          b = t + 3600;
        while (b - a > 1) {
          long mid = (a + b) / 2;
          if (index(mid, k) == before) a = mid;
          else b = mid;
        }
        boundaries.add(b);
        if (k == 2) yogaStarts.put(b, index(b, 2) + 1);
        if (k == 0) {
          if (last != null) {
            addVarjyam(last, b, rules.get("varj").get(before).asInt());
            for (var offset : rules
              .path("extraVarjyam")
              .path(String.valueOf(before + 1)))
              addVarjyam(last, b, offset.asInt());
          }
          last = b;
        }
      }
    }
  }

  private void addVarjyam(long start, long end, int offset) {
    long x = point(start, end, offset, 60);
    long y = point(start, end, offset + 4, 60);
    boundaries.add(x);
    boundaries.add(y);
    voids.put(x, y);
  }

  double angle(long t, int k) {
    if (k < 2 && method.equals("vakya")) return Vakya.longitude(t, k);
    int i = (int) ((t - data.start()) / 3600);
    double a = data.positions()[i][k],
      b = data.positions()[i + 1][k];
    return (
      a + (IEEEremainder(b - a, 360) * ((t - data.start()) % 3600)) / 3600.
    );
  }

  int index(long t, int k) {
    double sun = angle(t, 0),
      moon = angle(t, 1);
    double x = switch (k) {
      case 0, 4 -> moon;
      case 1 -> moon - sun;
      case 2 -> moon + sun;
      default -> sun;
    };
    int count = switch (k) {
      case 1 -> 60;
      case 3 -> 12;
      case 4 -> 108;
      default -> 27;
    };
    return (int) floor(((((x % 360) + 360) % 360) * count) / 360.);
  }

  double altitude(long t) {
    double dec = toRadians(angle(t, 3));
    return (
      sin(lat) * sin(dec) +
      cos(lat) * cos(dec) * cos(toRadians(angle(t, 2) + lon))
    );
  }

  long[] sun(LocalDate d) {
    return solar.computeIfAbsent(d, day -> {
      long start = day.atStartOfDay(zone).toEpochSecond(),
        end = day.plusDays(1).atStartOfDay(zone).toEpochSecond();
      long[] pair = new long[2];
      for (long t = start; t < end; t += 600) {
        long a = t,
          b = min(t + 600, end);
        boolean up = altitude(a) >= 0;
        if (altitude(b) >= 0 == up) continue;
        while (b - a > 1) {
          long mid = (a + b) / 2;
          if (altitude(mid) >= 0 == up) a = mid;
          else b = mid;
        }
        pair[up ? 1 : 0] = b;
      }
      return pair;
    });
  }

  static long point(long a, long b, int n, int parts) {
    return a + round(((b - a) * n) / (double) parts);
  }

  static int slot(long t, long a, long b, int parts) {
    // Match point() exactly, including an astronomical cut at a half-second tie.
    return (int) (((2 * (t - a) + 1) * parts - 1) / (2 * (b - a)));
  }

  boolean has(String key, int w, int val) {
    for (var v : rules.get(key).get(w)) if (v.asInt() == val) return true;
    return false;
  }

  // Eastern ecliptic/horizon intersection, expressed on the same approximate
  // Lahiri frame in both profiles. Polar latitudes need separate treatment.
  int lagna(long t) {
    if (abs(toDegrees(lat)) >= 66) return 0;
    double days = (t - 946728000L) / 86400.;
    double theta = toRadians(
      (280.46061837 + 360.98564736629 * days + lon) % 360
    );
    double eps = toRadians(23.439291 - (0.0130042 * days) / 36525);
    double lambda = toDegrees(
      atan2(cos(theta), -sin(theta) * cos(eps) - tan(lat) * sin(eps))
    );
    double ayan = 23.857092 + (0.013968 * days) / 365.25;
    return (int) floor(((lambda - ayan + 360) % 360) / 30) + 1;
  }

  // Printed starts: 06:00, 08:25, 10:49, 13:13, 15:37. Repeat after 18:00.
  static int pakshiSlot(int minute) {
    int elapsed = (minute + 1080) % 1440;
    return (elapsed / 720) * 5 + max(0, (elapsed % 720) - 1) / 144;
  }

  Day day(LocalDate d) {
    int w = d.getDayOfWeek().getValue() % 7;
    long prev = sun(d.minusDays(1))[0],
      rise = sun(d)[0],
      set = sun(d)[1],
      next = sun(d.plusDays(1))[0];
    var spans = new ArrayList<long[]>();
    if (rise == 0 || set <= rise || next <= set) return new Day(
      d.toString(),
      prev,
      rise,
      set,
      next,
      spans
    );
    var cuts = new TreeSet<>(boundaries.subSet(rise, true, next, true));
    for (int n : new int[] { 8, 12, 15 })
      for (int i = 0; i <= n; i++) {
        cuts.add(point(rise, set, i, n));
        cuts.add(point(set, next, i, n));
      }
    for (long t = rise; t < next; t += 300) {
      long left = t,
        right = min(next, t + 300);
      int sign = lagna(t);
      if (lagna(right) == sign) continue;
      while (right - left > 1) {
        long mid = (left + right) / 2;
        if (lagna(mid) == sign) left = mid;
        else right = mid;
      }
      cuts.add(right);
    }
    // Printed Pakshi schedule uses local fixed wall time, independent of the solar day.
    for (int i = -5; i <= 11; i++) {
      long wall = d
        .atTime(6, 0)
        .plusMinutes(144L * i + (i % 5 == 0 ? 0 : 1))
        .atZone(zone)
        .toEpochSecond();
      if (wall > rise && wall < next) cuts.add(wall);
    }
    for (
      var tr = zone.getRules().nextTransition(Instant.ofEpochSecond(rise));
      tr != null && tr.getInstant().getEpochSecond() < next;

    ) {
      cuts.add(tr.getInstant().getEpochSecond());
      break;
    }
    long a = rise;
    for (long b : cuts) {
      if (b <= a) continue;
      long t = (a + b) / 2;
      boolean night = t >= set;
      long l = night ? set : rise,
        h = night ? next : set;
      int eighth = slot(t, l, h, 8),
        hora = (w + 5 * (slot(t, l, h, 12) + (night ? 12 : 0))) % 7;
      int gow = rules
        .get("gow")
        .get(eighth + (night ? 8 : 0))
        .get(w)
        .asInt();
      int flag = 0;
      if (!night) {
        if (eighth == rules.get("rahu").get(w).asInt()) flag |= 1;
        if (eighth == rules.get("yama").get(w).asInt()) flag |= 2;
        if (eighth == rules.get("guli").get(w).asInt()) flag |= 4;
      }
      if (has("dur", w, slot(t, l, h, 15) + (night ? 15 : 0))) flag |= 8;
      var v = voids.floorEntry(t);
      if (v != null && t < v.getValue()) flag |= 16;
      int star = index(t, 0) + 1,
        k = index(t, 1),
        kar = k == 0 ? 11 : k >= 57 ? k - 49 : ((k - 1) % 7) + 1;
      int tamil = has("am", w, star) ? 1 : has("bad", w, star) ? 3 : 2;
      var time = Instant.ofEpochSecond(t).atZone(zone);
      int min = time.getHour() * 60 + time.getMinute();
      int pak =
        pakshiSlot(min) +
        10 * ((time.getDayOfWeek().getValue() + (min < 360 ? 6 : 0)) % 7);
      spans.add(new long[] {
        a,
        b,
        star,
        k / 2 + 1,
        kar,
        index(t, 2) + 1,
        index(t, 3) + 1,
        tamil,
        hora,
        gow,
        flag,
        w,
        (index(t, 4) % 4) + 1,
        pak,
        time.getOffset().getTotalSeconds(),
        lagna(t),
        index(t, 5) + 1, // Solar Nakshatra for Ravi Yoga
      });
      a = b;
    }
    return new Day(d.toString(), prev, rise, set, next, spans);
  }

  Place year(String id) {
    return new Place(
      id,
      method,
      toDegrees(lat),
      lon,
      zone.getId(),
      FIRST.datesUntil(LocalDate.of(2028, 1, 1))
        .map(this::day)
        .toList()
    );
  }
}
