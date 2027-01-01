export const solarKeys = ["karinal", "thaniya"] as const;
type SolarDate = { month: number; number: number };
export function solarAt(day: Day, start: number) {
  return start < day.rise ? day.priorSolar : day.solar;
}
export function solarLabel(day: Day, start: number, months: string[]) {
  const d = solarAt(day, start);
  return d ? months[d.month - 1] + " " + d.number : "—";
}
export type Day = {
  solar?: SolarDate;
  priorSolar?: SolarDate;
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
  ratings?: Record<number, Record<string, Tone>>;
};
export type Match = {
  ruleVersion?: number;
  ratingEvent?: number;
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
  karinal?: boolean;
  thaniya?: boolean;
  block: number;
  min: number;
  from: string;
  to: string;
  birth: number;
  pada?: number;
  secondPada?: number;
  half: number;
  bird: number;
  relaxed?: boolean;
  second: number;
  secondHalf?: number;
  secondBird?: number;
  secondRasi?: number;
  lagna?: number;
  secondLagna?: number;
  requireSupport?: boolean;
  supportPak?: boolean;
  classicalYoga?: boolean;
  balamExceptions?: boolean;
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
  karinal: true,
  thaniya: true,
  block: 31,
  min: 30,
  from: "06:00",
  to: "18:00",
  birth: 0,
  pada: 0,
  secondPada: 0,
  half: 0,
  bird: -1,
  relaxed: false,
  second: 0,
  secondHalf: 0,
  secondBird: -1,
  secondRasi: 0,
  lagna: 0,
  secondLagna: 0,
  requireSupport: true,
  supportPak: false,
  classicalYoga: false,
  balamExceptions: true,
  quarter: false,
  custom: false,
  method: "drik",
  rasi: 0,

  ashtama: false,
  selected: {},
  omit: {},
};
export const VEHICLE = 5;

export function suggestions(
  r: any,
  event: number,
  f: Filters,
): Record<string, number[]> {
  return r.recommendations[event + "-" + f.custom + "-" + f.subha];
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
export function supporting(f: Filters): Filters {
  return {
    ...f,
    birth: f.second,
    pada: f.secondPada || 0,
    rasi: f.secondRasi || 0,
    half: f.secondHalf || 0,
    bird: f.secondBird ?? -1,
    lagna: f.secondLagna || 0,
  };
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
export function personalValues(s: number[], f: Filters, r: any) {
  const {
    lookup,
    policy: { personal: policy },
  } = r;
  const moon: number = lookup.moon[(s[2] - 1) * 4 + s[12] - 1];
  const house: number | null = f.rasi
    ? lookup.house[(moon - 1) * 12 + f.rasi - 1]
    : null;
  function tara(birth: number) {
    if (!birth) return null;
    const position: number = lookup.tara[(s[2] - 1) * 27 + birth - 1];
    const count = ((s[2] - birth + 27) % 27) + 1;
    const exception =
      f.balamExceptions !== false &&
      lookup.taraException[(count - 1) * 4 + s[12] - 1];
    return {
      position,
      count,
      exception,
      good: policy.tara.includes(position) || exception,
    };
  }
  const exception =
    house !== null &&
    f.balamExceptions !== false &&
    lookup.moonException[(s[3] > 15 ? 12 : 0) + house - 1];
  return {
    exception,
    moon,
    house,
    tara: tara(f.birth),
    partner: tara(f.second),
    chandra:
      house === null ? null : policy.chandra.includes(house) || exception,
  };
}
export type Trace = {
  start: number;
  end: number;
  span: number[];
  failed: string[];
  tolerated?: string[];
};
export function festival(
  row: Pick<Match, "day" | "city" | "zone" | "event">,
  r: any,
) {
  if (r.policy.festival[row.city]?.[row.day.date]?.includes(row.event))
    return [5, 10].includes(row.event) ? "vijaya" : "akshaya";
}
export type Tone = "preferred" | "good" | "bad" | "neutral";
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
