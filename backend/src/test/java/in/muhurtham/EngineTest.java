package in.muhurtham;

import static org.junit.jupiter.api.Assertions.*;

import java.io.File;
import java.time.*;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class EngineTest {

  @Test
  void historicalExamples() {
    assertEquals(28.42, Vakya.moon(1851974), 0.02);
    assertEquals(145.65, Vakya.moon(1868158), 0.04);
    assertEquals(220.585, Vakya.sun(1868158), 0.01);
  }

  @Test
  void solarAndAngularBoundaries() throws Exception {
    var a = new JsonMapper().readValue(
      new File("../data/panchangam-2027.json"),
      Almanac.class
    );
    var z = ZoneId.of("Asia/Kolkata");
    for (String m : new String[] { "drik", "vakya" }) {
      var cal = new CalendarEngine(a, 13.0827, 80.2707, z, m);
      var place = cal.year("test");
      assertEquals(366, place.days().size());
      for (var d : place.days()) {
        long cursor = d.rise();
        for (long[] s : d.spans()) {
          assertEquals(cursor, s[0]);
          assertTrue(s[1] > s[0]);
          assertTrue(s[2] >= 1 && s[2] <= 27);
          cursor = s[1];
        }
        assertEquals(d.next(), cursor);
      }
      for (int[] sample : new int[][] {
        { 1, 15, 653 },
        { 7, 16, 639 },
      }) {
        var day = cal.day(LocalDate.of(2027, sample[0], sample[1]));
        long t = day
          .spans()
          .stream()
          .filter(s -> (s[10] & 1) > 0)
          .findFirst()
          .orElseThrow()[0];
        assertEquals(
          sample[2],
          Instant.ofEpochSecond(t).atZone(z).toLocalTime().toSecondOfDay() / 60
        );
      }
    }
  }

  // Drik Panchang, New Delhi. Dates after midnight belong to the same solar day.
  @Test
  void februaryDrikReference() throws Exception {
    var data = new JsonMapper().readValue(new File("../data/panchangam-2027.json"), Almanac.class);
    var zone = ZoneId.of("Asia/Kolkata");
    var engine = new CalendarEngine(data, 28.6139, 77.209, zone, "drik");
    for (var ref : new int[][] {
      // date, rise, set, Tithi, Nakshatra, Karana, Yoga, Rahu begins (minutes from midnight)
      {11, 423, 1088, 1638, 1782, 915, 1220, 839},
      {18, 417, 1093, 867, 1265, 867, 1370, 840}
    }) {
      var date = LocalDate.of(2027, 2, ref[0]);
      var d = engine.day(date);
      long midnight = date.atStartOfDay(zone).toEpochSecond();
      // The geometric solar centre differs from the published sunrise and sunset.
      assertTrue(Math.abs(d.rise() - midnight - 60L * ref[1]) < 300);
      assertTrue(Math.abs(d.set() - midnight - 60L * ref[2]) < 300);
      int j = 3;
      for (int key : new int[]{3, 2, 4, 5}) {
        long first = d.spans().getFirst()[key];
        long transition = d.spans().stream().filter(x -> x[key] != first).findFirst().orElseThrow()[0];
        assertTrue(Math.abs(transition - midnight - 60L * ref[j++]) < 90);
      }
      long rahu = d.spans().stream().filter(x -> (x[10]&1)!=0).findFirst().orElseThrow()[0];
      assertTrue(Math.abs(rahu - midnight - 60L * ref[7]) < 120);
    }
  }

  @Test
  void chennaiDrikScreenshotFebruary18() throws Exception {
    var data = new JsonMapper().readValue(new File("../data/panchangam-2027.json"), Almanac.class);
    var zone = ZoneId.of("Asia/Kolkata");
    var date = LocalDate.of(2027, 2, 18);
    var day = new CalendarEngine(data, 13.0827, 80.2707, zone, "drik").day(date);
    long start = date.atStartOfDay(zone).toEpochSecond();
    // Chennai screenshot uses 06:30 and 18:15. Preserve the geometric centre convention.
    assertTrue(Math.abs(day.rise() - start - 390*60) < 300);
    assertTrue(Math.abs(day.set() - start - 1095*60) < 300);
    for (int[] sample : new int[][] {
      {3,12,13,867}, {2,7,8,1265}, {5,3,4,1370}, {4,2,3,867}, {4,3,4,1491}
    }) {
      int k = sample[0];
      var spans = day.spans();
      int i = 1;
      while (i < spans.size() && spans.get(i)[k] != sample[2]) i++;
      assertTrue(i < spans.size());
      assertEquals(sample[1], spans.get(i-1)[k]);
      assertTrue(Math.abs(spans.get(i)[0] - start - sample[3]*60L) < 90);
    }
  }
}
