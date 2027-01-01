// Keep the canonical names for requests, reference identifiers and saved dates.
const tamilNames: Record<string, string> = {
  Chennai: "சென்னை",
  Coimbatore: "கோயம்புத்தூர்",
  Madurai: "மதுரை",
  Tiruchirappalli: "திருச்சிராப்பள்ளி",
  Salem: "சேலம்",
  Thanjavur: "தஞ்சாவூர்",
};

const aliases: Record<string, string[]> = {
  Coimbatore: ["கோவை", "கோயமுத்தூர்", "Kovai"],
  Tiruchirappalli: ["திருச்சி", "Trichy", "Tiruchi", "Trichirappalli"],
  Thanjavur: ["தஞ்சை", "Tanjore"],
};

export function cityName(city: string, ta: boolean) {
  return ta ? (tamilNames[city] ?? city) : city;
}

export function matchesCity(city: string, input: string) {
  const term = input.trim().normalize().toLowerCase();
  return [city, cityName(city, true), ...(aliases[city] ?? [])].some((name) =>
    name.normalize().toLowerCase().includes(term),
  );
}

export function zoneName(zone: string, ta: boolean) {
  return ta && zone === "Asia/Kolkata" ? "இந்திய நேரம்" : zone;
}
