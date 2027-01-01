// Frozen pre-migration oracle. Never imported by the application.
import { compareDay } from "../app/reference";
export type Day = {
  date: string;
  previous: number;
  rise: number;
  set: number;
  next: number;
  spans: number[][];
};
export type WindowTime = {
  start: number;
  end: number;
  parts: number[][];
  mismatches?: string[];
  checks?: number;
};
export type Match = {
  ruleVersion?: number;
  day: Day;
  times: WindowTime[];
  zone: string;
  city: string;
  event: number;
  settings: Filters;
};
export type Filters = {
  reference?: boolean;
  subha: boolean;
  block: number;
  min: number;
  from: string;
  to: string;
  birth: number;
  half: number;
  bird: number;
  relaxed?: boolean;
  second: number;
  quarter: boolean;
  custom: boolean;
  method: string;
  rasi: number;

  ashtama: boolean;
  selected: Record<string, number[]>;
  prefer?: Record<string, boolean>;
  omit: Record<string, boolean>;
};
export const defaults: Filters = {
  reference: true,
  subha: true,
  block: 31,
  min: 30,
  from: "06:00",
  to: "18:00",
  birth: 0,
  half: 0,
  bird: -1,
  relaxed: false,
  second: 0,
  quarter: false,
  custom: false,
  method: "drik",
  rasi: 0,

  ashtama: false,
  selected: {},
  omit: {},
};
export const goodYoga = [
  2, 3, 4, 5, 7, 8, 11, 12, 14, 16, 18, 20, 21, 22, 23, 24, 25, 26,
];
// Vehicle weekday eligibility is mandatory even for a custom, non-Subha search.
// Keep the original reference preferences separate from the planner policy.
export const VEHICLE = 5;
export const ruleVersion = (_event: number) => 9;
export function checksWeekday(event: number, f: Filters) {
  return f.subha || (event > 0 && event < 13);
}
// The inspector and matcher share a single list of automatic checks.
export function automaticChecks(r: any, event: number, f: Filters) {
  const e = r.events[event];
  const specific = event > 0 && event < 13;
  const tamil = f.subha || event === VEHICLE;
  return [
    ...(checksWeekday(event, f) ? ["civil", "vara"] : []),
    ...(tamil ? ["hora", "gow"] : []),
    ...(specific && e.star.length ? ["star"] : []),
    ...(specific && e.avoidMonth?.length ? ["month"] : []),
    ...(event === VEHICLE ? ["pitru"] : []),
    ...(!tamil &&
    f.selected.hora?.includes(1) &&
    !f.omit.hora &&
    !f.prefer?.hora
      ? ["moonHora"]
      : []),
    ...(f.subha || specific ? ["tithi"] : []),
    ...(f.subha ? ["yoga", "kar", "tamil"] : []),
    ...(e.beforeNoon ? ["daylight"] : []),
    ...(e.avoidLagna?.length ? ["avoidLagna"] : []),
    ...(event === 1 ? ["quarter"] : []),
  ];
}
export function suggestions(
  r: any,
  event: number,
  f: Filters,
): Record<string, number[]> {
  const e = r.events[event];
  return {
    star:
      f.custom && r.supplied[event].length
        ? r.supplied[event].filter(
            (x: number) => !e.star.length || e.star.includes(x),
          )
        : e.star,
    // Keep the source event lists intact. Apply the app's stricter Subha policy
    // consistently to both suggestions and the actual interval checks.
    day:
      event === VEHICLE
        ? [1, 3, 4, 5]
        : checksWeekday(event, f)
          ? (e.day.length
              ? e.day
              : event === 11
                ? [0, 1, 3, 4, 5]
                : [1, 3, 4, 5]
            ).filter((d: number) => d !== 2 && d !== 6)
          : e.day,
    month: e.month.length ? e.month : r.generalMonths,
    tithi: e.tithi,
    hora: r.goodHora,
    rasi: e.lagna,
    kar: f.custom
      ? [1, 2, 3, 4, 5, 6]
      : e.kar.length
        ? e.kar
        : [1, 2, 3, 4, 5, 6],
    yoga: f.custom ? goodYoga.slice(0, -1) : goodYoga,
    tamil: [1, 2],
    gow: r.goodGowri,
    pak: [0, 1],
    phase: [1],
  };
}
export function birdFor(f: Filters) {
  if (f.bird >= 0) return f.bird;
  if (!f.birth || !f.half) return -1;
  const n =
    f.birth <= 5
      ? 0
      : f.birth <= 11
        ? 1
        : f.birth <= 16
          ? 2
          : f.birth <= 21
            ? 3
            : 4;
  return f.half === 1 ? n : 4 - n;
}
export function values(
  s: number[],
  f: Filters,
  r: any,
): Record<string, number> {
  const bird = birdFor(f),
    phase = s[3] > 15 ? 2 : 1;
  return {
    rasi: s[15],
    star: s[2],
    tithi: ((s[3] - 1) % 15) + 1,
    kar: s[4],
    yoga: s[5],
    month: s[6],
    tamil: s[7],
    hora: s[8],
    gow: s[9],
    day: s[11],
    phase,
    pak:
      bird < 0
        ? -1
        : Number(
            r.pakshi[bird + (phase - 1) * 5][Math.floor(s[13] / 10)][
              s[13] % 10
            ],
          ),
  };
}
export function personalValues(s: number[], f: Filters) {
  const moon = Math.floor(((s[2] - 1) * 4 + s[12] - 1) / 9) + 1;
  const house = f.rasi ? ((moon - f.rasi + 12) % 12) + 1 : null;
  function tara(birth: number) {
    if (!birth) return null;
    const position = ((s[2] - birth + 27) % 9) + 1;
    return { position, good: [2, 4, 6, 8, 9].includes(position) };
  }
  return {
    moon,
    house,
    tara: tara(f.birth),
    partner: tara(f.second),
    chandra: house === null ? null : [1, 3, 6, 7, 10, 11].includes(house),
  };
}
export type Trace = {
  start: number;
  end: number;
  span: number[];
  failed: string[];
  tolerated?: string[];
};
export function personalChecks(f: Filters) {
  return [
    ...(f.birth ? ["personal"] : []),
    ...(f.second ? ["second"] : []),
    ...(f.rasi ? ["chandra"] : []),
    ...(f.rasi && f.ashtama ? ["ashtama"] : []),
  ];
}
export const mismatchLimit = (checks: number) =>
  Math.min(4, Math.floor(checks / 5));
function eventChecker(
  r: any,
  event: number,
  f: Filters,
  recommended: Record<string, number[]>,
  zone: string,
  city: string,
) {
  const checks = new Set(automaticChecks(r, event, f));
  return (
    s: number[],
    weekday: number,
    day: Day,
    v: Record<string, number>,
    fail: (key: string, detail?: string) => void,
  ) => {
    if (checks.has("civil")) {
      if (!recommended.day.includes(weekday)) fail("day", "civil");
      if (!recommended.day.includes(v.day)) fail("day", "vara");
    }
    if (checks.has("star") && !recommended.star.includes(v.star)) fail("star");
    if (
      checks.has("month") &&
      r.events[event].avoidMonth.includes(v.month) &&
      !festival({ city, event, day, zone })
    )
      fail("month");
    if (checks.has("pitru") && zone === "Asia/Kolkata") {
      const solarDate =
        s[0] < day.rise
          ? new Date(Date.parse(day.date) - 86400000).toISOString().slice(0, 10)
          : day.date;
      if (solarDate >= "2027-09-16" && solarDate <= "2027-09-30") fail("pitru");
    }
    // Evaluate each solar hour before merging and applying minimum duration.
    if (
      checks.has("hora") &&
      (!recommended.hora.includes(v.hora) || (v.hora === 1 && v.phase !== 1))
    )
      fail("hora");
    if (checks.has("moonHora") && v.hora === 1 && v.phase === 2)
      fail("hora", "moonHora");
    if (checks.has("gow") && !recommended.gow.includes(v.gow)) fail("gow");
    if (checks.has("tamil") && !recommended.tamil.includes(v.tamil))
      fail("tamil");
    if (
      checks.has("avoidLagna") &&
      (!v.rasi || r.events[event].avoidLagna.includes(v.rasi))
    )
      fail("rasi", "avoidLagna");
    // The first six daytime Horai end at the local daylight midpoint.
    if (
      checks.has("daylight") &&
      (s[0] < day.rise || s[0] >= Math.round((day.rise + day.set) / 2))
    )
      fail("daylight");
    if (checks.has("tithi")) {
      if (
        recommended.tithi.length
          ? !recommended.tithi.includes(v.tithi) ||
            (event === VEHICLE && s[3] === 30)
          : [4, 9, 14].includes(v.tithi) || s[3] === 30
      )
        fail("tithi");
    }
    if (f.subha) {
      if (!recommended.yoga.includes(v.yoga)) fail("yoga");
      if (v.kar > 6 && !(event === 1 && v.kar === 11 && !f.custom)) fail("kar");
    }
    if (
      checks.has("quarter") &&
      (([10, 19].includes(v.star) && s[12] === 1) ||
        (v.star === 27 && s[12] === 4))
    )
      fail("star", "quarter");
  };
}

export function festival(row: Pick<Match, "day" | "city" | "zone" | "event">) {
  if (row.city !== "Chennai" || row.zone !== "Asia/Kolkata") return;
  if (row.day.date === "2027-10-09" && [5, 10].includes(row.event))
    return "vijaya";
  if (row.day.date === "2027-05-09" && [6, 7].includes(row.event))
    return "akshaya";
}
export type Tone = "preferred" | "good" | "bad" | "neutral";
export function eventRatings(r: any, row: Match) {
  // Compare even relaxed searches against the occasion's usual Subha criteria.
  const { event, day } = row;
  const f = { ...row.settings, subha: true, quarter: event === 1 };
  const rec = suggestions(r, event, f);
  const check = eventChecker(r, event, f, rec, row.zone, row.city);
  const weekday = new Date(day.date + "T12:00:00Z").getUTCDay();
  return (s: number[], v: Record<string, number>) => {
    const tones: Record<string, Tone> = {
      civil: "good",
      vara: "good",
      hora: "good",
      gow: "good",
      tamil: "good",
      yoga: "good",
      tithi: "good",
    };
    const e = r.events[event];
    const specific = event !== 0 && event !== 13;
    for (const key of ["star", "rasi"])
      tones[key] = rec[key].includes(v[key])
        ? specific
          ? "preferred"
          : "good"
        : "neutral";
    tones.phase = v.phase === 1 ? "good" : "neutral";
    tones.kar =
      !f.custom && e.kar.length && e.kar.length < 6 && e.kar.includes(v.kar)
        ? "preferred"
        : "good";
    if (e.preferredHora.includes(v.hora)) tones.hora = "preferred";
    tones.month =
      festival(row) || e.peakMonth?.includes(v.month)
        ? "preferred"
        : e.avoidMonth?.includes(v.month)
          ? "bad"
          : (e.month.length ? e.month : r.generalMonths).includes(v.month)
            ? "good"
            : "neutral";
    if (
      specific &&
      e.day.length &&
      (event === VEHICLE || rec.day.join() !== r.events[0].day.join())
    )
      tones.civil = tones.vara = "preferred";
    if (
      specific &&
      e.tithi.length &&
      e.tithi.join() !== r.events[0].tithi.join()
    )
      tones.tithi = "preferred";
    if (
      r.events[event].beforeNoon ||
      (event === 10 &&
        s[0] >= day.rise &&
        s[0] < Math.round((day.rise + day.set) / 2))
    )
      tones.daylight = "preferred";
    check(s, weekday, day, v, (key, detail) => {
      tones[detail === "civil" || detail === "vara" ? detail : key] = "bad";
    });
    if (!v.rasi) tones.rasi = "neutral";
    return tones;
  };
}

export function matches(
  days: Day[],
  f: Filters,
  r: any,
  event: number,
  zone: string,
  city: string,
  trace?: Trace[],
) {
  const recommended = suggestions(r, event, f);
  const failures: Record<string, number> = {};
  const checkEvent = eventChecker(r, event, f, recommended, zone, city);
  const rows: Match[] = [];
  const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const left = mins(f.from),
    right = mins(f.to);
  const selected = Object.entries(f.selected).filter(([, a]) => a.length);
  const checkCount =
    automaticChecks(r, event, f).length +
    personalChecks(f).length +
    [1, 2, 4, 8, 16].filter((bit) => f.block & bit).length +
    selected.filter(([k]) => !f.prefer?.[k]).length;
  function why(
    s: number[],
    weekday: number,
    day: Day,
    soft: string[],
    failed?: string[],
  ) {
    const v = values(s, f, r);
    let first = "";
    function fail(key: string, detail = key) {
      if (!first) first = key;
      failed?.push(detail);
    }
    if (s[10] & f.block) {
      if (!failed) return "block";
      for (let i = 0; i < 5; i++)
        if (s[10] & f.block & (1 << i)) fail("block", "block" + i);
    }
    checkEvent(s, weekday, day, v, fail);
    const personal = personalValues(s, f);
    if (f.ashtama && personal.house === 8) fail("chandra", "ashtama");
    if (personal.chandra === false) soft.push("chandra");
    if (personal.tara?.good === false) soft.push("personal");
    if (personal.partner?.good === false) soft.push("second");
    for (const [key, set] of selected) {
      const actual = key === "day" ? weekday : v[key];
      if ((key === "rasi" && !actual) || (key === "pak" && actual < 0)) {
        fail(key, "filter-" + key);
      } else if (!f.prefer?.[key] && set.includes(actual) === !!f.omit[key]) {
        if (f.omit[key] || key === "day") fail(key, "filter-" + key);
        else soft.push("filter-" + key);
      }
    }
    return first;
  }
  for (let i = 1; i < days.length; i++) {
    const day = days[i],
      mid = Date.parse(day.date + "T00:00:00Z") / 1000;
    const weekday = new Date(mid * 1000).getUTCDay();
    const times: WindowTime[] = [];
    const book =
      f.reference !== false && zone === "Asia/Kolkata"
        ? compareDay(city, event, day.date)
        : null;
    const checks = checkCount + Number(!!book);
    const limit = f.relaxed ? mismatchLimit(checks) : 0;
    const cuts = book?.windows.flat().map((m) => mid - 19800 + m * 60) ?? [];
    for (const s of [...days[i - 1].spans, ...day.spans]) {
      const base = mid - s[14];
      for (const [lo, hi] of left < right
        ? [[left, right]]
        : [
            [0, right],
            [left, 1440],
          ]) {
        const start = Math.max(s[0], base + lo * 60),
          end = Math.min(s[1], base + hi * 60);
        if (end <= start) continue;
        const boundaries = [
          start,
          ...cuts.filter((x) => x > start && x < end),
          end,
        ];
        for (let j = 1; j < boundaries.length; j++) {
          const a = boundaries[j - 1],
            b = boundaries[j];
          if (b <= a) continue;
          const failed = trace ? ([] as string[]) : undefined;
          const soft: string[] = [];
          let reason = why(s, weekday, day, soft, failed);
          const minute = (a - mid + 19800) / 60;
          if (
            book &&
            !book.windows.some(([l, h]) => minute >= l && minute < h)
          ) {
            failed?.push("reference");
            reason ||= "reference";
          }
          if (reason || soft.length > limit) {
            failed?.push(...soft);
            if (!reason) reason = soft[0].replace(/^filter-/, "");
          }
          if (trace && failed)
            trace.push({
              start: a,
              end: b,
              span: s,
              failed,
              ...(!reason && soft.length ? { tolerated: soft } : {}),
            });
          if (reason) {
            failures[reason] = (failures[reason] || 0) + b - a;
            continue;
          }
          const prev = times.at(-1);
          if (
            prev &&
            prev.end === a &&
            (prev.mismatches || []).join() === soft.join()
          ) {
            prev.end = b;
            if (prev.parts.at(-1) !== s) prev.parts.push(s);
          } else
            times.push({
              start: a,
              end: b,
              parts: [s],
              ...(soft.length ? { mismatches: soft, checks } : {}),
            });
        }
      }
    }
    const valid = times.filter(
      (t) => Math.floor(t.end / 60) - Math.ceil(t.start / 60) >= f.min,
    );
    if (trace)
      for (const w of times)
        if (!valid.includes(w))
          for (const x of trace)
            if (x.start >= w.start && x.end <= w.end) x.failed.push("min");
    if (valid.length !== times.length) failures.min = (failures.min || 0) + 1;
    if (valid.length)
      rows.push({
        ruleVersion: ruleVersion(event),
        day,
        times: valid,
        city,
        zone,
        event,
        settings: f,
      });
  }
  const preferences = selected.filter(([k]) => f.prefer?.[k]);
  if (preferences.length) {
    const scores = new Map<Match, number>();
    for (const row of rows) {
      let score = 0;
      const weekday = new Date(row.day.date + "T12:00:00").getDay();
      for (const w of row.times)
        for (const s of w.parts) {
          const v = values(s, f, r);
          const hits = preferences.filter(([k, list]) =>
            list.includes(k === "day" ? weekday : v[k]),
          ).length;
          score += hits * (Math.min(w.end, s[1]) - Math.max(w.start, s[0]));
        }
      scores.set(row, score);
    }
    rows.sort((a, b) => scores.get(b)! - scores.get(a)!);
  }
  return {
    rows,
    failures,
    missing: days.slice(1).filter((d) => !d.spans.length).length,
  };
}
export const names = (ta: boolean) =>
  Object.fromEntries(
    Object.entries({
      rasi: [
        "Mesha|Vrishabha|Mithuna|Karka|Simha|Kanya|Tula|Vrischika|Dhanu|Makara|Kumbha|Meena",
        "மேஷம்|ரிஷபம்|மிதுனம்|கடகம்|சிம்மம்|கன்னி|துலாம்|விருச்சிகம்|தனுசு|மகரம்|கும்பம்|மீனம்",
      ],
      star: [
        "Ashwini|Bharani|Krittika|Rohini|Mrigashirsha|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Moola|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishta|Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati",
        "அசுவினி|பரணி|கார்த்திகை|ரோகிணி|மிருகசீரிடம்|திருவாதிரை|புனர்பூசம்|பூசம்|ஆயில்யம்|மகம்|பூரம்|உத்திரம்|அஸ்தம்|சித்திரை|சுவாதி|விசாகம்|அனுஷம்|கேட்டை|மூலம்|பூராடம்|உத்திராடம்|திருவோணம்|அவிட்டம்|சதயம்|பூரட்டாதி|உத்திரட்டாதி|ரேவதி",
      ],
      month: [
        "Chithirai|Vaikasi|Aani|Aadi|Avani|Purattasi|Aippasi|Karthigai|Margazhi|Thai|Maasi|Panguni",
        "சித்திரை|வைகாசி|ஆனி|ஆடி|ஆவணி|புரட்டாசி|ஐப்பசி|கார்த்திகை|மார்கழி|தை|மாசி|பங்குனி",
      ],
      tithi: [
        "Pratipada|Dwitiya|Tritiya|Chaturthi|Panchami|Shashti|Saptami|Ashtami|Navami|Dashami|Ekadashi|Dwadashi|Trayodashi|Chaturdashi|Full / new moon",
        "பிரதமை|துவிதியை|திருதியை|சதுர்த்தி|பஞ்சமி|சஷ்டி|சப்தமி|அஷ்டமி|நவமி|தசமி|ஏகாதசி|துவாதசி|திரயோதசி|சதுர்த்தசி|பௌர்ணமி / அமாவாசை",
      ],
      hora: [
        "Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn",
        "சூரியன்|சந்திரன்|செவ்வாய்|புதன்|குரு|சுக்கிரன்|சனி",
      ],
      kar: [
        "Bava|Balava|Kaulava|Taitila|Gara|Vanija|Vishti|Shakuni|Chatushpada|Naga|Kimstughna",
        "பவம்|பாலவம்|கௌலவம்|தைதுலம்|கரசை|வணிசை|விஷ்டி|சகுனி|சதுஷ்பாதம்|நாகம்|கிம்ஸ்துக்னம்",
      ],
      yoga: [
        "Vishkambha|Preeti|Ayushman|Saubhagya|Shobhana|Atiganda|Sukarma|Dhriti|Shula|Ganda|Vriddhi|Dhruva|Vyaghata|Harshana|Vajra|Siddhi|Vyatipata|Variyan|Parigha|Shiva|Siddha|Sadhya|Shubha|Shukla|Brahma|Indra|Vaidhriti",
        "விஷ்கம்பம்|பிரீதி|ஆயுஷ்மான்|சௌபாக்கியம்|சோபனம்|அதிகண்டம்|சுகர்மம்|திருதி|சூலம்|கண்டம்|விருத்தி|துருவம்|வியாகாதம்|ஹர்ஷணம்|வஜ்ரம்|சித்தி|வியதீபாதம்|வரீயான்|பரிகம்|சிவம்|சித்தம்|சாத்தியம்|சுபம்|சுக்கிலம்|பிரம்மம்|இந்திரம்|வைதிருதி",
      ],
      tamil: ["Amirtha|Siddha|Marana", "அமிர்தம்|சித்தம்|மரணம்"],
      gow: [
        "Amirdha|Dhanam|Uthi|Laabam|Sugam|Rogam|Soram|Visham",
        "அமிர்தம்|தனம்|உத்தி|லாபம்|சுகம்|ரோகம்|சோரம்|விஷம்",
      ],
      pak: ["Ruling|Eating|Walking|Sleeping|Death", "அரசு|ஊண்|நடை|துயில்|சாவு"],
      bird: ["Vulture|Owl|Crow|Cock|Peacock", "வல்லூறு|ஆந்தை|காகம்|கோழி|மயில்"],
      phase: ["Waxing|Waning", "வளர்பிறை|தேய்பிறை"],
      day: [
        "Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday",
        "ஞாயிறு|திங்கள்|செவ்வாய்|புதன்|வியாழன்|வெள்ளி|சனி",
      ],
      block: [
        "Rahu Kalam|Yamagandam|Kuligai|Dur Muhurtham|Varjyam",
        "ராகு காலம்|எமகண்டம்|குளிகை|துர்முகூர்த்தம்|வர்ஜ்யம்",
      ],
    }).map(([k, v]) => [k, v[+ta].split("|")]),
  );
export const zero = ["day", "hora", "gow", "pak", "bird"];
