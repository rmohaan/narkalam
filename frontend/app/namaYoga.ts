import type { Filters } from "./engine";

export function yogaMode(f: Pick<Filters, "classicalYoga">, ta: boolean) {
  return f.classicalYoga
    ? ta
      ? "சாஸ்திர விதிவிலக்குகள்"
      : "Classical exceptions"
    : ta
      ? "தமிழ் முறை (முழு விலக்கு)"
      : "Strict Tamil";
}
export function opening(id: number, r: any, ta: boolean) {
  const p = r.policy.namaYoga;
  if (id === p.half) return ta ? "முதல் பாதி" : "first half";
  const minutes = (p.openingGhatis[id] * p.secondsPerGhati) / 60;
  return minutes
    ? ta
      ? "முதல் " + minutes + " நிமிடங்கள்"
      : "first " + minutes + " min"
    : "";
}
// The API supplies the boundary from the full yoga, even for a one-day search.
export function yogaLabel(s: number[], r: any, ta: boolean, name: string) {
  if (!s[17]) return name;
  const cutoff = new Date(s[17] * 1000).toLocaleString(ta ? "ta-IN" : "en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const status =
    s[0] >= s[17]
      ? ta
        ? "நிபந்தனையுடன் அனுமதி"
        : "Conditional"
      : ta
        ? "விலக்கு"
        : "Excluded";
  return (
    name +
    " · " +
    status +
    " · " +
    opening(s[5], r, ta) +
    (ta ? " முடிவு " : " ends ") +
    cutoff
  );
}
export function yogaRule(f: Filters, ta: boolean) {
  return (
    yogaMode(f, ta) +
    " · " +
    (f.classicalYoga
      ? ta
        ? "ஏழு யோகங்களில் தொடக்கப் பகுதி மட்டும் விலக்கு. பரிகத்தின் முதல் பாதி விலக்கு. வியதீபாதம், வைதிருதி முழுவதும் விலக்கு."
        : "Seven yogas exclude only their opening period, including the first half of Parigha. Vyatipata and Vaidhriti remain excluded throughout."
      : ta
        ? "தடை செய்யப்பட்ட ஒன்பது யோகங்களும் முழுவதும் விலக்கு."
        : "All nine prohibited yogas are excluded for their full duration.")
  );
}
