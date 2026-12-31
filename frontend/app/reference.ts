import calendars from "./drik-2027.json";
import type { Match } from "./engine";

const records: Record<string, { url: string; rows: (string | number[])[] }> =
  calendars;
const cities: Record<string, string> = {
  Chennai: "1264527",
  Coimbatore: "1273865",
  Madurai: "1264521",
  Tiruchirappalli: "1254388",
  Salem: "1257629",
  Thanjavur: "1254649",
};
export function place(city: string) {
  return cities[city] ? "&geoname-id=" + cities[city] : "";
}
export function drikLink(city: string, event: number) {
  const paths: Record<number, string> = {
    1: "shubh-marriage-dates-with-muhurat",
    3: "griha-pravesh-dates-with-muhurat",
    5: "vehicle-buying-auspicious-dates-with-muhurat",
    6: "property-registration-auspicious-dates",
    7: "property-registration-auspicious-dates",
  };
  return paths[event]
    ? "https://www.drikpanchang.com/shubh-dates/" +
        paths[event] +
        ".html?year=2027" +
        place(city)
    : "";
}
export function compareDay(
  city: string,
  event: number,
  date: string,
  row?: Match,
) {
  const book = records[city + event];
  if (!book || !date.startsWith("2027-")) return null;
  const index = (Date.parse(date) - Date.UTC(2027, 0, 1)) / 86400000;
  const entry = book.rows[index];
  if (!entry) return null;
  // Drik lists windows against the sunrise date. Compare the actual civil minutes,
  // including a previous sunrise day's post-midnight tail.
  const base = Date.parse(date + "T00:00:00+05:30") / 60000;
  const windows: number[][] = [];
  for (const offset of [-1, 0]) {
    const spans = book.rows[index + offset];
    if (!Array.isArray(spans)) continue;
    for (let i = 0; i < spans.length; i += 2) {
      const start = Math.max(0, spans[i] + 1440 * offset),
        end = Math.min(1440, spans[i + 1] + 1440 * offset);
      if (start < end) windows.push([start, end]);
    }
  }
  const overlap: number[][] = [];
  for (const w of row?.times ?? [])
    for (const [a, b] of windows) {
      const start = Math.max(a, Math.ceil(w.start / 60) - base),
        end = Math.min(b, Math.floor(w.end / 60) - base);
      if (start < end) overlap.push([start, end]);
    }
  return { entry, windows, overlap, url: book.url };
}
export const ranges = (items: number[][]) =>
  items
    .map((w) =>
      w
        .map(
          (x) =>
            String(Math.floor(x / 60)).padStart(2, "0") +
            ":" +
            String(x % 60).padStart(2, "0"),
        )
        .join("–"),
    )
    .join(", ");
