import { defaults, type Filters } from "./engine";

export type Birth = Pick<
  Filters,
  "birth" | "half" | "bird" | "rasi" | "second"
>;
const limits = { birth: 27, half: 2, bird: 4, rasi: 12, second: 27 };
export const birthKey = "muhurtham.birth.v1";
export function birthInputs(source: Birth): Birth {
  const { birth, half, bird, rasi, second } = source;
  return { birth, half, bird, rasi, second };
}
export function storedBirth(): Birth | null {
  const data = JSON.parse(localStorage.getItem(birthKey) || "null");
  if (
    !data ||
    !(Object.keys(limits) as (keyof Birth)[]).every(
      (k) =>
        Number.isInteger(data[k]) &&
        data[k] >= defaults[k] &&
        data[k] <= limits[k],
    )
  )
    return null;
  return birthInputs(data);
}
