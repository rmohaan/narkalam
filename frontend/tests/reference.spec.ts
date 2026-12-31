import { test, expect } from "@playwright/test";
import { matches, defaults, type Day, type Trace } from "../app/engine";
import { compareDay } from "../app/reference";
import calendars from "../app/drik-2027.json";

const places: Record<string, number[]> = {
  Chennai: [13.0827, 80.2707],
};
const counts: Record<string, number> = {
  Chennai1: 96,
  Chennai3: 45,
  Chennai5: 111,
};
const zone = "Asia/Kolkata";
test("Compare every day of all verified Drik calendars before and after intersection", async ({
  request,
}) => {
  test.setTimeout(120000);
  const { rules } = await (await request.get("/api/config")).json();
  expect(Object.keys(calendars).sort()).toEqual(Object.keys(counts).sort());
  for (const [key, book] of Object.entries(calendars)) {
    const city = key.slice(0, -1);
    const [lat, lon] = places[city];
    const days: Day[] = await (
      await request.get("/api/calendar", {
        params: {
          lat,
          lon,
          zone,
          method: "drik",
          from: "2027-01-01",
          to: "2027-12-31",
        },
      })
    ).json();
    expect(days).toHaveLength(366);
    expect(book.rows).toHaveLength(365);
    expect(book.rows.filter(Array.isArray)).toHaveLength(counts[key]);
    for (const event of [Number(key.slice(-1))]) {
      const local = matches(
        days,
        { ...defaults, reference: false },
        rules,
        event,
        zone,
        city,
      ).rows;
      const checked = matches(days, defaults, rules, event, zone, city).rows;
      let different = 0;
      for (let i = 0; i < 365; i++) {
        const day = days[i + 1],
          raw = book.rows[i];
        if (
          Array.isArray(raw) &&
          (raw.length % 2 || raw.some((n, j) => j && n <= raw[j - 1]))
        )
          throw Error(key + day.date);
        const localRow = local.find((r) => r.day.date === day.date);
        const settled = checked.find((r) => r.day.date === day.date);
        const evidence = compareDay(city, event, day.date, localRow)!;
        if (evidence.entry !== raw) throw Error(key + day.date);
        const expected: number[][] = [];
        for (const [a, b] of evidence.overlap) {
          const last = expected.at(-1);
          if (last && last[1] === a) last[1] = b;
          else expected.push([a, b]);
        }
        const base = Date.parse(day.date + "T00:00:00+05:30") / 60000;
        const minutes = (row: typeof settled) =>
          row?.times.map((w) => [
            Math.ceil(w.start / 60) - base,
            Math.floor(w.end / 60) - base,
          ]) ?? [];
        const final = minutes(settled);
        if (
          JSON.stringify(final) !==
          JSON.stringify(expected.filter(([a, b]) => b - a >= defaults.min))
        )
          throw Error(key + " invalid intersection " + day.date);
        if (JSON.stringify(minutes(localRow)) !== JSON.stringify(final))
          different++;
      }
      console.log(
        "YEAR",
        key,
        event,
        counts[key],
        local.length,
        checked.length,
        different,
      );
    }
  }
});
test("Coimbatore local rules stay independent of Chennai", async ({
  request,
}) => {
  const { rules } = await (await request.get("/api/config")).json();
  const days: Day[] = await (
    await request.get("/api/calendar", {
      params: {
        lat: 11.00555,
        lon: 76.96612,
        zone,
        method: "drik",
        from: "2027-01-01",
        to: "2027-12-31",
      },
    })
  ).json();
  expect(compareDay("Coimbatore", 5, "2027-02-03")).toBeNull();
  for (const event of rules.events.keys()) {
    const trace: Trace[] = [];
    const { rows } = matches(
      days,
      defaults,
      rules,
      event,
      zone,
      "Coimbatore",
      trace,
    );
    expect(
      new Set(
        trace.map((x) =>
          new Date((x.start + 19800) * 1000).toISOString().slice(0, 10),
        ),
      ).size,
    ).toBe(365);
    expect(trace.some((x) => x.failed.includes("reference"))).toBeFalsy();
    if (event === 5) {
      const feb = rows.filter((r) => r.day.date.startsWith("2027-02"));
      expect(feb.map((r) => r.day.date.slice(-2))).toEqual(["11", "18", "25"]);
      expect(
        feb[1].times.every((w) => w.parts.every((s) => s[3] === 13)),
      ).toBeTruthy();
      for (const time of [
        "2027-02-03T06:55",
        "2027-02-03T10:00",
        "2027-02-18T12:00",
      ]) {
        const instant = Date.parse(time + ":00+05:30") / 1000;
        expect(
          trace.find((x) => x.start <= instant && x.end > instant)?.failed,
        ).toContain(time.includes("-03T") ? "star" : "tithi");
      }
      console.log(
        "COIMBATORE",
        feb.map((x) =>
          x.times.map((w) =>
            [Math.ceil(w.start / 60), Math.floor(w.end / 60)]
              .map((m) =>
                new Date((m + 330) * 60000).toISOString().slice(11, 16),
              )
              .join("-"),
          ),
        ),
      );
    }
  }
});

test("The toggle never bypasses event eligibility or borrows a different city", async ({
  request,
}) => {
  const { rules } = await (await request.get("/api/config")).json();
  const days: Day[] = await (
    await request.get("/api/calendar", {
      params: {
        lat: 11.00555,
        lon: 76.96612,
        zone,
        method: "drik",
        from: "2027-01-01",
        to: "2027-12-31",
      },
    })
  ).json();
  for (const e of rules.events.slice(1, 13)) {
    const { rows } = matches(
      days,
      {
        ...defaults,
        subha: false,
        reference: false,
        block: 0,
        min: 5,
        from: "00:00",
        to: "00:00",
      },
      rules,
      e.id,
      zone,
      "Coimbatore",
    );
    for (const row of rows)
      for (const w of row.times)
        for (const s of w.parts) {
          if (
            [2, 6].includes(s[11]) ||
            (e.star.length && !e.star.includes(s[2])) ||
            (e.tithi.length && !e.tithi.includes(1 + ((s[3] - 1) % 15))) ||
            e.avoidMonth?.includes(s[6]) ||
            e.avoidLagna?.includes(s[15])
          )
            throw Error(e.en + " " + row.day.date);
        }
  }
  expect(compareDay("Chennai", 1, "2027-02-10")?.windows).toEqual([
    [220, 393],
    [393, 885],
  ]);
  expect(compareDay("Chennai", 1, "2027-02-11")?.windows[0]).toEqual([
    184, 393,
  ]);
  expect(compareDay("Chennai", 5, "2027-02-03")?.entry).toBe("star");
  expect(compareDay("Chennai", 5, "2027-02-18")?.windows).toEqual([
    [867, 1440],
  ]);
  expect(compareDay("Chennai", 6, "2027-02-18")).toBeNull();
});

import locations from "../app/tamil-nadu.json";
test("Only the six Tamil Nadu locations can be selected or queried", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.getByText("Location", { exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Tamil Nadu");
  await expect(page.locator(".locList button")).toHaveText([
    "Chennai",
    "Coimbatore",
    "Madurai",
    "Tiruchirappalli",
    "Salem",
    "Thanjavur",
  ]);
  await expect(
    page.getByRole("dialog").locator("select,input[type=number]"),
  ).toHaveCount(0);
  for (const [lat, lon, tz] of [
    [12.9716, 77.5946, zone],
    [13.0827, 80.2707, "UTC"],
  ]) {
    const res = await request.get("/api/calendar", {
      params: { lat, lon, zone: tz, from: "2027-01-01", to: "2027-12-31" },
    });
    expect(res.status()).toBe(400);
  }
});
for (const [name, lat, lon, tz] of locations)
  test("Annual local coverage for " + name, async ({ request }) => {
    test.setTimeout(120000);
    const { rules } = await (await request.get("/api/config")).json();
    for (const method of ["drik", "vakya"]) {
      const response = await request.get("/api/calendar", {
        params: {
          lat,
          lon,
          zone: tz,
          from: "2027-01-01",
          to: "2027-12-31",
          method,
        },
      });
      expect(response.ok()).toBeTruthy();
      const days: Day[] = await response.json();
      expect(days).toHaveLength(366);
      const dates = days.slice(1).map((d) => d.date);
      expect(dates).toEqual(
        Array.from({ length: 365 }, (_, i) =>
          new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10),
        ),
      );
      for (const event of rules.events.keys()) {
        const trace: Trace[] = [];
        matches(days, defaults, rules, event, String(tz), String(name), trace);
        expect([
          ...new Set(
            trace.map((x) =>
              new Date((x.start + 19800) * 1000).toISOString().slice(0, 10),
            ),
          ),
        ]).toEqual(dates);
        if (name !== "Chennai")
          expect(trace.some((x) => x.failed.includes("reference"))).toBeFalsy();
      }
    }
  });
