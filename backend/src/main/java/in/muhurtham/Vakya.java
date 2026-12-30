package in.muhurtham;

import static java.lang.Math.*;

import java.time.*;

/** Vakya Karana reconstruction. See README for edition, conventions and examples. */
final class Vakya {

  private static final long EPOCH = Instant.parse(
    "2013-11-27T00:57:00Z"
  ).getEpochSecond();
  private static final double YEAR = 365.25 + 5. / 576;
  private static final int[] CORRECTION = {
    0, 14, 32, 54, 78, 105, 133, 163, 194, 224, 254, 284, 311, 335, 358, 376,
    391, 403, 411, 415, 416, 412, 406, 398, 386, 374, 361, 347, 334, 322, 311,
    303, 297, 295, 296, 301, 309, 322,
  };
  private static final double[] MOON = new double[249];

  static {
    // Pai et al., section 8. Reconstruct the 248 entries to the nearest arcminute.
    for (int i = 0; i <= 248; i++) {
      double anomaly = (i * 360. * 4574211340428709.) / 126040405436547500.;
      MOON[i] =
        round(
          60 *
            ((360. * i * 4909031760.) / 134122987500. -
              toDegrees(asin((7. / 80) * sin(toRadians(anomaly)))))
        ) / 60.;
    }
  }

  static double sun(double kali) {
    double elapsed = (kali + 1237. / 576) % YEAR;
    int i = (int) (elapsed / 10);
    double m =
      CORRECTION[i] + (elapsed / 10 - i) * (CORRECTION[i + 1] - CORRECTION[i]);
    return elapsed - m / 60;
  }

  static double moon(int kali) {
    int rest = kali - 1600984,
      q1 = rest / 12372,
      q2 = (rest % 12372) / 3031,
      q3 = ((rest % 12372) % 3031) / 248,
      i = ((rest % 12372) % 3031) % 248;
    double base =
      (212 * 3600 +
        7 +
        q1 * (297 * 3600 + 48 * 60 + 10) +
        q2 * (337 * 3600 + 31 * 60 + 1) +
        q3 * (27 * 3600 + 44 * 60 + 6)) /
      3600.;
    double speed = i == 0 ? MOON[1] : MOON[i] - MOON[i - 1];
    return (
      (base + MOON[i] + ((speed - 791. / 60) * (32 * q3 - 8 * q2)) / 3600.) %
      360
    );
  }

  static double longitude(long t, int k) {
    double day = 1868158 + (t - EPOCH) / 86400.;
    if (k == 0) return sun(day);
    int n = (int) floor(day);
    double a = moon(n);
    return a + (day - n) * IEEEremainder(moon(n + 1) - a, 360);
  }
}
