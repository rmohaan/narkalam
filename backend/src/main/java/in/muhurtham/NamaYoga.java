package in.muhurtham;

import static in.muhurtham.RuleEngine.*;

import java.time.ZoneId;
import java.util.*;
import tools.jackson.databind.JsonNode;

// The Sun + Moon longitude is geocentric. One schedule per calculation method
// covers all cities and requests, including a yoga already active at midnight.
final class NamaYoga {

  record Period(int id, long cutoff, long end) {}

  private final NavigableMap<Long, Period> periods = new TreeMap<>();

  NamaYoga(Almanac data, String method, JsonNode policy) {
    var starts = new CalendarEngine(
      data,
      0,
      0,
      ZoneId.of("Asia/Kolkata"),
      method
    ).yogaStarts;
    for (var entry : starts.entrySet()) {
      long start = entry.getKey();
      Long end = starts.higherKey(start);
      if (end == null) break;
      int id = entry.getValue();
      long cut = cutoff(policy, id, start, end);
      if (cut > start) periods.put(start, new Period(id, cut, end));
    }
  }

  static long cutoff(JsonNode policy, int id, long start, long end) {
    if (id == num(policy, "half")) return start + (end - start + 1) / 2;
    int ghatis = num(policy.get("openingGhatis"), String.valueOf(id));
    return Math.min(
      end,
      start + (long) ghatis * num(policy, "secondsPerGhati")
    );
  }

  // Only classical decision spans carry an extra cutoff timestamp. Never
  // mutate the file-backed 17-field spans or recompute their solar metadata.
  List<long[]> split(List<long[]> spans) {
    var result = new ArrayList<long[]>(spans.size() + 1);
    for (var s : spans) {
      var entry = periods.floorEntry(s[0]);
      if (
        entry == null ||
        entry.getValue().id() != s[5] ||
        entry.getValue().end() < s[1]
      ) {
        result.add(s);
        continue;
      }
      long cutoff = entry.getValue().cutoff();
      long[] part = Arrays.copyOf(s, 18);
      part[17] = cutoff;
      if (s[0] < cutoff && cutoff < s[1]) {
        long[] first = part.clone();
        first[1] = cutoff;
        result.add(first);
        part[0] = cutoff;
      }
      result.add(part);
    }
    return result;
  }
}
