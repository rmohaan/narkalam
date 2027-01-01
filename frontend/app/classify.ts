import { defaults, type Day, type Filters } from "./engine";

// Sunday first. Stars are one-based, starting with Ashwini.
export const yogamNames = [
  ["Sarvartha Siddhi", "சர்வார்த்த சித்தி"],
  ["Amrita Siddhi", "அமிர்த சித்தி"],
  ["Guru Pushya", "குரு பூசம்"],
  ["Ravi Pushya", "ரவி பூசம்"],
  ["Ravi Yoga", "ரவி யோகம்"],
];
export function special(day: Day, r: any) {
  const periods: { start: number; end: number; kind: number }[] = [];
  for (let kind = 0; kind < 5; kind++) {
    for (const s of day.spans)
      if (
        r.lookup.special[(s[11] * 27 + s[2] - 1) * 27 + s[16] - 1] &
        (1 << kind)
      ) {
        const prev = periods.at(-1);
        if (prev?.kind === kind && prev.end === s[0]) prev.end = s[1];
        else periods.push({ start: s[0], end: s[1], kind });
      }
  }
  return periods;
}
export function eventSelection(r: any, event: number, f: Filters) {
  return r.selections[event + "-" + f.custom + "-" + f.subha] as Record<
    string,
    number[]
  >;
}
export function profile(f: Filters, r: any, event: number): Filters {
  const base = {
    ...defaults,
    reference: f.reference,
    birth: f.birth,
    pada: f.pada,
    secondPada: f.secondPada,
    second: f.second,
    secondBird: f.secondBird,
    secondHalf: f.secondHalf,
    secondRasi: f.secondRasi,
    lagna: f.lagna,
    secondLagna: f.secondLagna,
    requireSupport: f.requireSupport,
    supportPak: f.supportPak,
    classicalYoga: !!f.classicalYoga,
    balamExceptions: f.balamExceptions,
    bird: f.bird,
    half: f.half,
    rasi: f.rasi,
    ashtama: f.ashtama,
    relaxed: f.relaxed,
    method: f.method,
    custom: f.custom,
    from: f.from,
    to: f.to,
    min: f.min,
    block: f.block,
    karinal: f.karinal !== false,
    thaniya: f.thaniya !== false,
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
