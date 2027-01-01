import { defaults, type Filters } from "./engine";
const limits = {
  birth: 27,
  pada: 4,
  rasi: 12,
  half: 2,
  bird: 4,
  lagna: 12,
  second: 27,
  secondPada: 4,
  secondRasi: 12,
  secondHalf: 2,
  secondBird: 4,
  secondLagna: 12,
};
export type Birth = Required<Pick<Filters, keyof typeof limits>>;
const fields = Object.keys(limits) as (keyof Birth)[];
export const birthKey = "muhurtham.birth.v1";
export function birthInputs(source: Partial<Birth>): Birth {
  return Object.fromEntries(
    fields.map((k) => [k, source[k] ?? defaults[k]]),
  ) as Birth;
}
export function storedBirth(): Birth | null {
  const data = JSON.parse(localStorage.getItem(birthKey) || "null");
  if (!data || typeof data !== "object" || !Number.isInteger(data.birth))
    return null;
  const b = birthInputs(data);
  if (
    !fields.every(
      (k) =>
        Number.isInteger(b[k]) &&
        b[k] >= (defaults[k] ?? 0) &&
        b[k] <= limits[k],
    )
  )
    return null;
  return b;
}
export function hasSupport(b: Partial<Birth>) {
  return !!(
    b.second ||
    b.secondRasi ||
    b.secondHalf ||
    b.secondLagna ||
    (b.secondBird ?? -1) >= 0
  );
}
export function switchRoles(b: Birth): Birth {
  return {
    birth: b.second,
    pada: b.secondPada,
    half: b.secondHalf,
    rasi: b.secondRasi,
    lagna: b.secondLagna,
    bird: b.secondBird,
    second: b.birth,
    secondPada: b.pada,
    secondHalf: b.half,
    secondRasi: b.rasi,
    secondLagna: b.lagna,
    secondBird: b.bird,
  };
}
