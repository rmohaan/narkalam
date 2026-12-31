import { test, expect } from "@playwright/test";
import { defaults, matches, type Day } from "../app/engine";

for (const method of ["drik", "vakya"] as const) {
  test(
    method + " checks civil date and sunrise Vara for every event",
    async ({ request }) => {
      const { rules } = await (await request.get("/api/config")).json();
      const zone = "Asia/Kolkata";
      const days: Day[] = await (
        await request.get("/api/calendar", {
          params: {
            lat: 13.0827,
            lon: 80.2707,
            zone,
            method,
            from: "2027-01-01",
            to: "2027-12-31",
          },
        })
      ).json();
      expect(days).toHaveLength(366);
      const feb = days.slice(31, 60);
      for (const event of [0, 1]) {
        const result = matches(
          feb,
          { ...defaults, method },
          rules,
          event,
          zone,
          "Chennai",
        );
        expect(result.rows.map((r) => Number(r.day.date.slice(-2)))).toEqual(
          event === 1 ? [11, 25] : [11, 18, 25],
        );
      }
      const all = {
        ...defaults,
        method,
        from: "00:00",
        to: "00:00",
        min: 5,
        block: 0,
      };
      const blocked = [2, 6];
      for (const event of rules.events.keys()) {
        const { rows } = matches(days, all, rules, event, zone, "Chennai");
        expect(rows.length).toBeGreaterThan(0);
        expect(
          rows
            .filter(
              (r) =>
                blocked.includes(new Date(r.day.date).getUTCDay()) ||
                r.times.some((t) =>
                  t.parts.some((s) => blocked.includes(s[11])),
                ),
            )
            .map((r) => r.day.date),
        ).toEqual([]);
      }
      const explicit = { ...all, selected: { day: blocked } };
      expect(
        matches(feb, explicit, rules, 0, zone, "Chennai").rows,
      ).toHaveLength(0);
      expect(
        matches(feb, { ...explicit, subha: false }, rules, 0, zone, "Chennai")
          .rows,
      ).toHaveLength(8);
      if (method === "drik") {
        // Chennai published local times, rounded to a minute.
        for (const [date, flag, start, end] of [
          [9, 8, 1388, 1437],
          [13, 8, 488, 534],
          [2, 16, 1102, 1210],
        ]) {
          const spans = feb[date].spans.filter((s) => s[10] & flag);
          const minute = (t: number) => Math.floor(((t + 19800) % 86400) / 60);
          expect(
            spans.some((s) => Math.abs(minute(s[0]) - start) <= 1),
          ).toBeTruthy();
          expect(
            spans.some((s) => Math.abs(minute(s[1]) - end) <= 1),
          ).toBeTruthy();
        }
      }
    },
  );
}
