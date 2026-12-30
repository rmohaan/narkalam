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
}
