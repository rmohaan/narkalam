package in.muhurtham;

import static org.junit.jupiter.api.Assertions.*;

import java.io.File;
import java.time.*;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class LocationTest {

  @Test
  void transitionAndPolarNight() throws Exception {
    var a = new JsonMapper().readValue(
      new File("../data/panchangam-2027.json"),
      Almanac.class
    );
    var ny = new CalendarEngine(
      a,
      40.7128,
      -74.006,
      ZoneId.of("America/New_York"),
      "drik"
    );
    for (var d : new LocalDate[] {
      LocalDate.of(2027, 3, 13),
      LocalDate.of(2027, 11, 6),
    }) {
      var s = ny.day(d).spans();
      assertEquals(
        2,
        s
          .stream()
          .map(x -> x[14])
          .distinct()
          .count()
      );
      assertTrue(s.stream().allMatch(x -> x[15] >= 1 && x[15] <= 12));
    }
    var arctic = new CalendarEngine(
      a,
      69.65,
      18.96,
      ZoneId.of("Europe/Oslo"),
      "drik"
    );
    assertTrue(
      arctic
        .day(LocalDate.of(2027, 12, 21))
        .spans()
        .isEmpty()
    );
    assertTrue(
      arctic
        .day(LocalDate.of(2027, 6, 21))
        .spans()
        .isEmpty()
    );
  }
}
