import {
  checksWeekday,
  defaults,
  suggestions,
  type Day,
  type Filters,
} from "./engine";

// Sunday first. Stars are one-based, starting with Ashwini.
export const yogamNames = [
  ["Sarvartha Siddhi", "சர்வார்த்த சித்தி"],
  ["Amrita Siddhi", "அமிர்த சித்தி"],
  ["Guru Pushya", "குரு பூசம்"],
  ["Ravi Pushya", "ரவி பூசம்"],
  ["Ravi Yoga", "ரவி யோகம்"],
];
export function special(day: Day, r: any) {
  const { sarvartha, amrita } = r.special;
  const periods: { start: number; end: number; kind: number }[] = [];
  for (const [kind, check] of [
    (v: number, n: number) => sarvartha[v].includes(n),
    (v: number, n: number) => amrita[v] === n,
    (v: number, n: number) => v === 4 && n === 8,
    (v: number, n: number) => v === 0 && n === 8,
    (_v: number, n: number, sun: number) =>
      r.special.ravi.includes(((n - sun + 27) % 27) + 1),
  ].entries()) {
    for (const s of day.spans)
      if (check(s[11], s[2], s[16])) {
        const prev = periods.at(-1);
        if (prev?.kind === kind && prev.end === s[0]) prev.end = s[1];
        else periods.push({ start: s[0], end: s[1], kind });
      }
  }
  return periods;
}
export function eventSelection(r: any, event: number, f: Filters) {
  const pref = suggestions(r, event, f);
  return Object.fromEntries(
    ["star", "month", "hora", "gow", "yoga", "tamil", "kar"]
      .filter(
        (k) =>
          pref[k].length &&
          (k !== "month" || r.events[event].month.length > 0) &&
          !(
            (checksWeekday(event, f) && ["hora", "gow"].includes(k)) ||
            (f.subha && ["yoga", "tamil", "kar"].includes(k))
          ),
      )
      .map((k) => [k, pref[k]]),
  );
}
export function profile(f: Filters, r: any, event: number): Filters {
  const base = {
    ...defaults,
    method: f.method,
    custom: f.custom,
    from: f.from,
    to: f.to,
    min: f.min,
    block: f.block,
  };
  return event
    ? {
        ...base,
        selected: eventSelection(r, event, base),
        quarter: event === 1,
      }
    : base;
}

export function mergePeriods(
  items: { start: number; end: number; value: string }[],
) {
  const result: typeof items = [];
  for (const x of items) {
    const prev = result.at(-1);
    if (prev && prev.end === x.start && prev.value === x.value)
      prev.end = x.end;
    else result.push({ ...x });
  }
  return result;
}
