package in.muhurtham;

import static org.junit.jupiter.api.Assertions.*;
import java.io.File;
import java.time.*;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ReferenceTest {
  // Drik Panchang, 25–31 December 2026, reordered Sunday first.
  // Amirdha, Dhanam, Uthi, Laabam, Sugam, Rogam, Soram, Visham = 0..7.
  private static final String[] GOWRI = {
    "2053146714672053", "0753146246207531", "5314627062705314",
    "3146720520531467", "1462075307531462", "4627053153146270", "6270531431462706"
  };

  @Test void solarHoursAndGowriAcrossTheYear() throws Exception {
    var mapper = new JsonMapper();
    var input = mapper.readValue(new File("../data/panchangam-2027.json"), Almanac.class);
    var source = mapper.readTree(new File("../data/rules.json"));
    var data = new Almanac(1, source.get("engine").asString(), source.get("rules"),
        input.start(), input.positions(), java.util.List.of());
    for (String method : new String[]{"drik", "vakya"}) {
      var engine = new CalendarEngine(data,13.0827,80.2707,ZoneId.of("Asia/Kolkata"),method);
      for (Day day : engine.year("test").days()) {
        int weekday = LocalDate.parse(day.date()).getDayOfWeek().getValue()%7;
        for (long[] span : day.spans()) {
          for (long instant : new long[]{span[0],span[1]-1}) {
            boolean night = instant >= day.set();
            long start = night ? day.set() : day.rise(), end = night ? day.next() : day.set();
            double fraction = (instant-start+0.499999)/(end-start);
            int eighth = (night?8:0)+(int)(fraction*8);
            int hour = (night?12:0)+(int)(fraction*12);
            assertEquals(GOWRI[weekday].charAt(eighth)-'0',span[9],day.date());
            assertEquals(Math.floorMod(weekday-2*hour,7),span[8],day.date());
            assertEquals(weekday,span[11]);
          }
        }
      }
    }
  }

  @Test void nithraPrintedStartMinutes() {
    int[] starts = {360,505,649,793,937,1080,1225,1369,73,217};
    for (int i=0;i<starts.length;i++) {
      assertEquals(i,CalendarEngine.pakshiSlot(starts[i]));
      assertEquals((i+9)%10,CalendarEngine.pakshiSlot(starts[i]-1));
    }
  }
}
