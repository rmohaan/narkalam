import { test, expect } from "@playwright/test";
import {
  defaults,
  matches,
  birdFor,
  type Day,
  type Trace,
} from "../app/engine";
import { profile } from "../app/classify";
const tamil = [
  "SMMSSMSSMMSAASMMMMASAMAMMAS",
  "MMASSMMSSMSSMMSAASMMMASAMMA",
  "AMMAMMASSMMSSMSSMMSAAMMMMAS",
  "MMASAMMAMMASSMMSSMSSMSAASMM",
  "ASMMMMASAMMAMMASSMMSSSSMMSA",
  "MMSAASMMMMASAMMAMMASMMSSMSS",
  "SMSSMMSAASMMMMASAMMAMASSMMS",
];
for (const method of ["drik", "vakya"])
  test(
    method + " · all events, every day, both profiles and both rule lists",
    async ({ request }) => {
      const { rules } = await (await request.get("/api/config")).json(),
        zone = "Asia/Kolkata";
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
      const pairs = new Set<string>();
      for (const day of days)
        for (const s of day.spans) {
          pairs.add(s[11] + "." + s[2]);
          if (tamil[s[11]][s[2] - 1] !== " ASM"[s[7]])
            throw Error("Tamil Yoga " + day.date);
        }
      expect(pairs.size).toBe(189);
      for (const e of rules.events)
        for (const custom of [false, true]) {
          const base = {
            ...defaults,
            method,
            custom,
            from: "00:00",
            to: "00:00",
            min: 5,
          };
          for (const strict of [false, true]) {
            const f = strict ? profile(base, rules, e.id) : base;
            const { rows } = matches(days, f, rules, e.id, zone, "Chennai");
            if (!strict) expect(rows.length, e.en).toBeGreaterThan(0);
            for (const row of rows)
              for (const w of row.times)
                for (const s of w.parts) {
                  const t = ((s[3] - 1) % 15) + 1;
                  if (
                    (e.star.length && !e.star.includes(s[2])) ||
                    e.avoidMonth?.includes(s[6]) ||
                    (e.id === 5 && s[3] === 30) ||
                    (e.id === 1 &&
                      (([10, 19].includes(s[2]) && s[12] === 1) ||
                        (s[2] === 27 && s[12] === 4))) ||
                    s[10] ||
                    [2, 6].includes(s[11]) ||
                    ![1, 3, 4, 5].includes(s[8]) ||
                    (s[8] === 1 && s[3] > 15) ||
                    s[9] > 4 ||
                    s[7] === 3 ||
                    [
                      1,
                      6,
                      9,
                      10,
                      13,
                      15,
                      17,
                      19,
                      27,
                      ...(custom ? [26] : []),
                    ].includes(s[5]) ||
                    (s[4] > 6 && !(e.id === 1 && !custom && s[4] === 11)) ||
                    (e.tithi.length
                      ? !e.tithi.includes(t)
                      : [4, 9, 14].includes(t) || s[3] === 30) ||
                    (e.id === 4 && s[15] === 11) ||
                    (e.id === 9 &&
                      (s[0] < row.day.rise ||
                        s[0] >=
                          Math.round((row.day.rise + row.day.set) / 2))) ||
                    (strict &&
                      (((custom ? rules.supplied[e.id] : e.star).length &&
                        !(custom ? rules.supplied[e.id] : e.star).includes(
                          s[2],
                        )) ||
                        (e.month.length && !e.month.includes(s[6])) ||
                        (e.id === 1 &&
                          (([10, 19].includes(s[2]) && s[12] === 1) ||
                            (s[2] === 27 && s[12] === 4)))))
                  )
                    throw Error(
                      [method, e.en, custom, strict, row.day.date, s].join(" "),
                    );
                }
          }
        }
    },
  );
test("Moon phase is local to each interval and only constrains Moon Horai", async ({
  request,
}) => {
  const { rules } = await (await request.get("/api/config")).json();
  const base = Date.parse("2027-02-18T00:00:00Z") / 1000;
  const day = {
    date: "2027-02-18",
    previous: 0,
    rise: base,
    set: base + 43200,
    next: base + 86400,
    spans: [] as number[][],
  };
  const prev = { ...day, date: "2027-02-17" };
  for (const e of rules.events) {
    const trace: Trace[] = [];
    const spans = [1, 1, 3, 4, 5, 0, 2, 6].map((hora, i) => [
      base + i * 3600,
      base + (i + 1) * 3600,
      7,
      i ? 16 : 15,
      1,
      2,
      11,
      1,
      hora,
      0,
      0,
      4,
      2,
      0,
      0,
      2,
      1,
    ]);
    matches(
      [prev, { ...day, spans }],
      { ...defaults, from: "00:00", to: "08:00" },
      rules,
      e.id,
      "UTC",
      "Test",
      trace,
    );
    expect(trace.map((x) => x.failed.includes("hora"))).toEqual([
      false,
      true,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
  }
  for (let birth = 1; birth <= 27; birth++) {
    const index = [5, 11, 16, 21, 27].findIndex((x) => birth <= x);
    for (const half of [1, 2])
      expect(birdFor({ ...defaults, birth, half })).toBe(
        half === 1 ? index : 4 - index,
      );
  }
});

test("Custom filters, Tara and Chandra Balam, Pakshi, and trace agree at interval boundaries", async ({
  request,
}) => {
  const { rules } = await (await request.get("/api/config")).json();
  const start = Date.parse("2027-02-18T00:00:00Z") / 1000;
  const slot = [
    start,
    start + 3600,
    7,
    13,
    3,
    3,
    11,
    1,
    1,
    4,
    0,
    4,
    2,
    0,
    0,
    2,
    23,
  ];
  const prev: Day = {
    date: "2027-02-17",
    previous: 0,
    rise: start - 86400,
    set: start - 43200,
    next: start,
    spans: [],
  };
  const day: Day = {
    date: "2027-02-18",
    previous: prev.rise,
    rise: start,
    set: start + 43200,
    next: start + 86400,
    spans: [slot],
  };
  const base = { ...defaults, from: "00:00", to: "01:00", bird: 0 };
  const run = (overrides: Partial<typeof base>, spans = [slot]) => {
    const trace: Trace[] = [];
    const rows = matches(
      [prev, { ...day, spans }],
      { ...base, ...overrides },
      rules,
      0,
      "UTC",
      "Test",
      trace,
    ).rows;
    expect(rows.length > 0).toBe(trace.some((x) => x.failed.length === 0));
    return rows;
  };
  for (const [key, value] of Object.entries({
    star: 7,
    tithi: 13,
    phase: 1,
    month: 11,
    hora: 1,
    gow: 4,
    kar: 3,
    yoga: 3,
    tamil: 1,
    rasi: 2,
    day: 4,
    pak: 1,
  })) {
    const selected = { [key]: [value] };
    expect(run({ selected }), key).toHaveLength(1);
    expect(run({ selected, omit: { [key]: true } }), key).toHaveLength(0);
    expect(
      run({ selected: { [key]: [value + 1] }, prefer: { [key]: true } }),
      key,
    ).toHaveLength(1);
  }
  for (let birth = 1; birth <= 27; birth++) {
    const tara = ((7 - birth + 27) % 9) + 1;
    expect(run({ personal: true, birth })).toHaveLength(
      [2, 4, 6, 8, 9].includes(tara) ? 1 : 0,
    );
  }
  for (let rasi = 1; rasi <= 12; rasi++) {
    const house = ((3 - rasi + 12) % 12) + 1;
    expect(run({ rasi, chandra: true })).toHaveLength(
      [1, 3, 6, 7, 10, 11].includes(house) ? 1 : 0,
    );
    expect(run({ rasi, ashtama: true })).toHaveLength(house === 8 ? 0 : 1);
  }
  const waxing = slot.slice(),
    waning = slot.slice();
  waxing[3] = 15;
  waxing[1] = waning[0] = start + 1800;
  waning[3] = 16;
  const result = run({ subha: false, selected: { hora: [1] } }, [
    waxing,
    waning,
  ]);
  expect(result[0].times[0].end).toBe(start + 1800);
  for (const mask of [1, 2, 4, 8, 16]) {
    const excluded = slot.slice();
    excluded[10] = mask;
    expect(run({}, [excluded])).toHaveLength(0);
    expect(run({ block: 31 ^ mask }, [excluded])).toHaveLength(1);
  }
});
