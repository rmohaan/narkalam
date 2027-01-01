import type { Filters, Match, Trace, Day, WindowTime } from "./engine";

export type Decisions = {
  rows: Match[];
  keys: string[];
  trace: Trace[];
  failures: Record<string, number>;
  checks: number;
  limit: number;
};
export async function evaluate(
  days: Day[],
  filters: Filters,
  event: number,
  city: string,
  signal: AbortSignal,
  explain = false,
  ratingEvent = event,
): Promise<Decisions> {
  const response = await fetch(explain ? "/api/explain" : "/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    cache: "no-store",
    body: JSON.stringify({
      city,
      event,
      ratingEvent,
      filters,
      from: days.length === 1 ? days[0].date : days[1].date,
      to: days[days.length - 1].date,
    }),
  });
  if (!response.ok) throw Error("Evaluation failed");
  return hydrate(
    await response.json(),
    days,
    filters,
    event,
    city,
    ratingEvent,
  );
}
export async function compare(
  days: Day[],
  profiles: Filters[],
  event: number,
  city: string,
  signal: AbortSignal,
): Promise<Decisions[]> {
  const queries = profiles.map((filters, i) => ({
    city,
    event: i === 1 ? 0 : event,
    filters,
    from: days[1].date,
    to: days[1].date,
  }));
  const res = await fetch("/api/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    cache: "no-store",
    body: JSON.stringify(queries),
  });
  if (!res.ok) throw Error("Comparison unavailable");
  return (await res.json()).map((item: WireResult, i: number) => {
    const q = queries[i % 3];
    return hydrate(
      item,
      days,
      i < 3 ? q.filters : { ...q.filters, reference: false },
      q.event,
      city,
    );
  });
}
type WireResult = Omit<Decisions, "rows"> & {
  version: number;
  rows: { date: string; times: WindowTime[] }[];
};
function hydrate(
  data: WireResult,
  days: Day[],
  filters: Filters,
  event: number,
  city: string,
  ratingEvent = event,
): Decisions {
  const byDate = new Map(days.map((day) => [day.date, day]));
  return {
    ...data,
    rows: data.rows.map(
      ({ date, times }: { date: string; times: WindowTime[] }) => ({
        day: byDate.get(date)!,
        times,
        event,
        ratingEvent,
        city,
        zone: "Asia/Kolkata",
        settings: filters,
        ruleVersion: data.version,
      }),
    ),
  };
}

// These targets come directly from the backend. A popup-only change stays in the browser.
export function targets(r: any, star: number, pada: number | undefined) {
  return r.targets[star + "-" + (pada || 0)] as {
    star: number;
    quarters: number[];
  };
}
export function quarterList(a: number[], names: string[]) {
  return a
    .map((q) => names[Math.floor(q / 4)] + " (" + ((q % 4) + 1) + ")")
    .join(", ");
}
