import { yogaRule } from "./namaYoga";
import { useState, useId } from "react";
import { festival, suggestions, type Tone, type Match } from "./engine";

type Props = {
  criterion: string;
  label: string;
  value: string;
  tone: Tone;
  rating: string;
  sign: string;
  ta: boolean;
  row: Match;
  r: any;
  option: (k: string, i: number) => string;
};
export function ColourValue(props: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { value, tone, rating, sign, ta, label } = props;
  const why = ta ? "இந்த நிறம் ஏன்?" : "Why this colour?";
  return (
    <>
      <button
        type="button"
        className={"score " + tone}
        title={why}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={[label, value, rating, why].join(" · ")}
        onClick={() => setOpen(!open)}
      >
        <i aria-hidden="true">{sign}</i>
        {value}
      </button>
      {open && (
        <span id={id} className="colourReason">
          <strong>
            {why} · {rating}
          </strong>
          <Reason {...props} />
        </span>
      )}
    </>
  );
}

function Reason({ criterion: k, ta, row, r, option, tone }: Props) {
  const t = (a: string, b: string) => (ta ? b : a);
  const e = r.events[row.event],
    f = row.settings;
  const rec = suggestions(r, row.event, { ...f, subha: true });
  const list = (key: string, items: number[] = rec[key]) =>
    items.map((i) => option(key, i)).join(", ");
  const refs = new Set<string>(["audit"]);
  const explain = (en: string, taText: string, ...sources: string[]) => {
    sources.forEach((x) => refs.add(x));
    return t(en, taText);
  };
  const monthSources: Record<number, string> = {
    1: "weddingMonths",
    3: "H",
    4: "shopMonths",
    6: "propertyMonths",
    7: "propertyMonths",
    9: "E",
  };
  function rule() {
    switch (k) {
      case "karinal":
      case "thaniya": {
        if (k === "karinal") refs.add("karinal");
        const months = [
          ...new Set([row.day.solar?.month, row.day.priorSolar?.month]),
        ].filter((m): m is number => !!m);
        return (
          explain(
            "The Tamil date runs from sunrise to sunrise. The solar sign just before sunset sets the month. Listed dates are unfavourable even when the filter is off.",
            "தமிழ்த் தேதி சூரிய உதயம் முதல் அடுத்த உதயம் வரை. அஸ்தமனத்திற்கு முன் சூரியன் இருக்கும் ராசி மாதத்தை நிர்ணயிக்கும். வடிகட்டியை அணைத்தாலும் பட்டியலில் உள்ள தேதிகள் சாதகமில்லை.",
            "solarDays",
            "solarMonth",
          ) +
          " " +
          months
            .map(
              (m) =>
                option("month", m) +
                " " +
                r.policy.solarDays[k][m - 1].join(", "),
            )
            .join(" · ")
        );
      }
      case "vainasikha":
        return explain(
          "Count the birth star as one. The entire 22nd star is excluded even when Tara Balam is favourable or mismatches are allowed.",
          "ஜென்ம நட்சத்திரத்தை ஒன்று என எண்ணி 22வது நட்சத்திரம் முழுவதும் கட்டாயமாக விலக்கப்படும்.",
          "vainasikha",
          "pada88",
        );
      case "pada88":
        return explain(
          "Count the birth quarter as one across 108 quarters. The 88th is always excluded. Unknown birth Pada excludes all four possible targets.",
          "ஜென்ம பாதத்தை ஒன்று என எண்ணி 108 பாதங்களில் 88வது பாதம் கட்டாய விலக்கு. பிறந்த பாதம் தெரியாவிட்டால் சாத்தியமான நான்கும் விலக்கப்படும்.",
          "vainasikha",
          "pada88",
        );
      case "month": {
        refs.add("months");
        const fest = festival(row, r);
        if (fest)
          return fest === "vijaya"
            ? explain(
                "Vijayadashami in Chennai favours this activity on this date only. Weekday and time checks still apply.",
                "சென்னையில் விஜயதசமி அன்று மட்டும் இந்த நிகழ்வுக்குச் சிறப்பு. கிழமை, நேர விதிகளும் பொருந்தும்.",
                fest,
                row.event === 5 ? "vehicleFestival" : "educationFestival",
              )
            : explain(
                "Akshaya Tritiya in Chennai is a property preference in the supplied tradition. Other checks still apply.",
                "சென்னையில் அட்சய திருதியை அன்று சொத்து வாங்கச் சிறப்பு என்பது வழங்கப்பட்ட மரபு. மற்ற விதிகளும் பொருந்தும்.",
                fest,
              );
        if (monthSources[row.event]) refs.add(monthSources[row.event]);
        const eligible = e.month.length ? e.month : r.generalMonths;
        const origin =
          row.event === 9
            ? t("Drik’s solar month rule.", "திருக்கணித சூரிய மாத விதி.")
            : row.event === 3
              ? t(
                  "Guru Muni’s six housewarming months.",
                  "குரு முனி குறிப்பிடும் ஆறு கிரகப்பிரவேச மாதங்கள்.",
                )
              : e.month.length
                ? t(
                    "This planner follows the supplied Tamil custom. Traditions vary.",
                    "வழங்கப்பட்ட தமிழ் மரபு பயன்படுத்தப்படுகிறது. மரபுகள் மாறுபடும்.",
                  )
                : t(
                    "No separate month list was verified for this occasion. The supplied general convention applies.",
                    "இந்த நிகழ்வுக்குத் தனி மாதப் பட்டியல் உறுதியாகவில்லை. வழங்கப்பட்ட பொது மரபு பொருந்தும்.",
                  );
        return [
          origin,
          t("Favourable", "சாதகம்") + " · " + list("month", eligible),
          e.peakMonth &&
            t("Especially favoured", "மிகவும் சாதகம்") +
              " · " +
              list("month", e.peakMonth),
          e.avoidMonth &&
            t("Avoid", "தவிர்க்கவும்") + " · " + list("month", e.avoidMonth),
        ]
          .filter(Boolean)
          .join(". ");
      }
      case "kar": {
        const preferred = !f.custom && e.kar.length > 0 && e.kar.length < 6;
        return (
          explain(
            "The six movable Karanas from Bava to Vanija are generally favourable. Vishti is excluded.",
            "பவம் முதல் வணிசை வரை ஆறு கரணங்கள் பொதுவாகச் சாதகம். விஷ்டி விலக்கப்படும்.",
            "B",
          ) +
          (row.event === 1 && !f.custom
            ? explain(
                " Marriage also permits Kimstughna.",
                " திருமணத்திற்கு கிம்ஸ்துக்னமும் அனுமதிக்கப்படும்.",
                "M",
              )
            : "") +
          (preferred
            ? t(" Event preference · ", " நிகழ்வுக்குச் சிறப்பு · ") +
              list("kar", e.kar)
            : "")
        );
      }
      case "hora":
        if (row.event === 5) {
          refs.add("vehicleHora");
          refs.add("mercury");
        }
        return (
          explain(
            "Mercury, Jupiter, Venus and waxing Moon are favourable. Waning Moon, Sun, Mars and Saturn are excluded.",
            "புதன், குரு, சுக்கிரன், வளர்பிறை சந்திரன் சாதகம். தேய்பிறை சந்திரன், சூரியன், செவ்வாய், சனி விலக்கப்படும்.",
            "horaTamil",
            "O",
          ) +
          (e.preferredHora.length
            ? t(" Event preference · ", " நிகழ்வுக்குச் சிறப்பு · ") +
              list("hora", e.preferredHora)
            : "")
        );
      case "civil":
      case "vara":
        return (
          explain(
            k === "civil"
              ? "Local calendar day. Permitted weekdays"
              : "The Panchangam weekday changes at local sunrise. Permitted weekdays",
            k === "civil"
              ? "உள்ளூர் நாட்காட்டிக் கிழமை. ஏற்ற நாட்கள்"
              : "உள்ளூர் சூரிய உதயத்தில் கிழமை மாறும். ஏற்ற நாட்கள்",
            row.event === 5 ? "L" : e.source,
          ) +
          " · " +
          list("day")
        );
      case "star":
        if (row.event === 5) refs.add("drikVehicle");
        return (
          (f.custom
            ? t("Supplied star list.", "வழங்கப்பட்ட நட்சத்திரப் பட்டியல்.")
            : explain(
                "Event star guidance.",
                "நிகழ்வுக்கான நட்சத்திர வழிகாட்டி.",
                row.event === 1 ? "N" : e.source,
              )) +
          (row.event === 1
            ? t(
                " Avoid Pada 1 of Magha and Moola, and Pada 4 of Revati.",
                " மகம், மூலம் முதல் பாதமும் ரேவதி நான்காம் பாதமும் தவிர்க்கப்படும்.",
              )
            : "") +
          (rec.star.length
            ? " " + list("star")
            : t(" No specific list.", " தனிப் பட்டியல் இல்லை."))
        );
      case "rasi":
        return (
          explain(
            "Lagna is the rising sign. Event preferences",
            "லக்னம் என்பது உதய ராசி. நிகழ்வுக்கு ஏற்றவை",
            row.event === 3 ? "H" : e.source,
          ) +
          " · " +
          (list("rasi") || t("None specified", "குறிப்பிடப்படவில்லை")) +
          (e.avoidLagna
            ? t(". Avoid ", ". தவிர்க்கவும் ") + list("rasi", e.avoidLagna)
            : "")
        );
      case "daylight":
        return row.event === 9
          ? explain(
              "Ear piercing requires sunrise to solar noon.",
              "காது குத்தச் சூரிய உதயம் முதல் சூரிய நண்பகல் வரை ஏற்றது.",
              "E",
            )
          : row.event === 10
            ? explain(
                "Morning is preferred for education.",
                "கல்வி தொடங்கக் காலை சிறப்பு.",
                "child",
              )
            : t(
                "No morning or evening preference applies.",
                "காலை அல்லது மாலைக்குத் தனி முன்னுரிமை இல்லை.",
              );
      case "phase":
        return t(
          "Waxing is generally preferred. Waning alone is neutral. Moon Horai has its own restriction.",
          "வளர்பிறைக்குப் பொது முன்னுரிமை. தேய்பிறை மட்டும் நடுநிலை. சந்திர ஓரைக்குத் தனி விதி உண்டு.",
        );
      case "tithi":
        if (row.event === 5)
          return explain(
            "Exclude 4, 7, 9, 14 and new moon. Dwadashi is conditional in either fortnight. It requires an eligible vehicle star and every active check to pass, including Drik overlap when required. No mismatches are allowed.",
            "4, 7, 9, 14 மற்றும் அமாவாசை விலக்கு. இரு பிறைகளிலும் துவாதசிக்கு ஏற்ற நட்சத்திரமும் அனைத்து செயலில் உள்ள விதிகளும் பொருந்த வேண்டும். தேர்வு செய்திருந்தால் திரிக் நேரமும் பொருந்த வேண்டும். எந்த விலக்கும் இல்லை.",
            "drikVehicle",
            "drishtiFeb",
            "panchangPath",
            "jyotishVanii",
          );
        return rec.tithi.length
          ? explain(
              "Eligible Tithis in either fortnight",
              "இரு பிறைகளிலும் ஏற்ற திதிகள்",
              e.source,
            ) +
              " · " +
              list("tithi")
          : t(
              "The general rule excludes 4, 9, 14 and new moon.",
              "பொது விதியின்படி 4, 9, 14 மற்றும் அமாவாசை விலக்கப்படும்.",
            );
      case "yoga":
        return (
          yogaRule(f, ta) +
          " " +
          explain(
            "Light green includes permitted portions. Always eligible under this check",
            "அனுமதிக்கப்பட்ட பகுதிகளும் வெளிர் பச்சை. இவ்விதியில் முழு நேரமும் ஏற்றவை",
            ...(f.classicalYoga ? ["classicalYoga", "ghati"] : ["Y"]),
          ) +
          " · " +
          list("yoga")
        );
      case "tamil":
        return explain(
          "The sunrise weekday and current star determine Tamil Yogam. Amirtha and Siddha are favourable, Marana is avoided.",
          "உதயக் கிழமையும் நட்சத்திரமும் தமிழ் யோகத்தைத் தீர்மானிக்கின்றன. அமிர்தம், சித்தம் சாதகம். மரணம் தவிர்க்கப்படும்.",
          "yogamTable",
        );
      case "gow":
        return (
          explain(
            "Gowri uses eight daytime and eight night periods. Favourable",
            "கௌரியில் பகல், இரவு தலா எட்டு பகுதிகள். ஏற்றவை",
            "gowri",
          ) +
          " · " +
          list("gow")
        );
      case "pak":
        return explain(
          "Nithra uses local clock boundaries at 6:00, 8:25, 10:49, 1:13 and 3:37, repeated every 12 hours. The weekday and lunar phase select the table. Ruling and eating are favourable, walking neutral, sleeping and death unfavourable.",
          "நித்ரா அட்டவணையில் காலை 6:00, 8:25, 10:49, மதியம் 1:13, 3:37 என 12 மணி நேரத்திற்கு ஒருமுறை நேரங்கள் மீண்டும் வரும். கிழமையும் பிறையும் பட்சியின் தொழிலைத் தீர்மானிக்கும். அரசு, ஊண் சாதகம். நடை நடுநிலை. துயில், சாவு சாதகமில்லை.",
          "pakshi",
        );
      case "tara":
        return explain(
          "Count inclusively from the birth star in cycles of nine. Positions 2, 4, 6, 8 and 9 are favourable." +
            (f.balamExceptions === false
              ? " Exceptions are off."
              : " For 3, 5 and 7, round one fails. Round two excludes only transit Padas 1, 4 and 3 respectively. Round three passes. The 22nd star and 88th Pada still apply."),
          "ஜென்ம நட்சத்திரம் முதல் ஒன்பது வீதம் எண்ணுக. 2, 4, 6, 8, 9 சாதகம்." +
            (f.balamExceptions === false
              ? " விதிவிலக்குகள் இல்லை."
              : " 3, 5, 7 முதல் சுற்றில் விலக்கு. இரண்டாம் சுற்றில் முறையே அன்றைய 1, 4, 3 ஆம் பாதங்கள் மட்டும் விலக்கு. மூன்றாம் சுற்றில் அனுமதி. 22ஆம் நட்சத்திரம், 88ஆம் பாதம் எப்போதும் விலக்கு."),
          "taraReference",
          "bala",
        );
      case "moon":
        return explain(
          "Count from the birth Rasi to the Moon’s current sign. Houses 1, 3, 6, 7, 10 and 11 are favourable." +
            (f.balamExceptions === false
              ? " Exceptions are off."
              : " Our waxing Moon exception adds 2, 5 and 9 only. House 8 never qualifies."),
          "ஜென்ம ராசி முதல் சந்திர ராசி வரை எண்ணுக. 1, 3, 6, 7, 10, 11 சாதகம்." +
            (f.balamExceptions === false
              ? " விதிவிலக்குகள் இல்லை."
              : " வளர்பிறையில் மட்டும் 2, 5, 9 கூடுதலாக அனுமதி. 8க்கு விதிவிலக்கு இல்லை."),
          "moonReference",
          "bala",
        );
      case "eighth":
        return explain(
          "Chandrashtamam occurs when the Moon is eighth from the birth Rasi. Its absence passes this check.",
          "ஜென்ம ராசிக்கு எட்டில் சந்திரன் இருந்தால் சந்திராஷ்டமம். இல்லையெனில் இவ்விதி நிறைவேறும்.",
          "bala",
        );
      case "special":
        return explain(
          "A special Yogam is additional support. Its absence is neutral and it cannot override exclusions.",
          "சிறப்பு யோகம் கூடுதல் பலன். இல்லாதது நடுநிலை. மற்ற விலக்குகளை மாற்றாது.",
          "sarvartha",
          "amrita",
          "ravi",
        );
      default: {
        const i = Number(k.slice(5));
        return (
          explain(
            i < 3
              ? "The weekday selects an eighth of local daylight."
              : i === 3
                ? "Dur Muhurtham uses weekday portions of the day or night."
                : "Varjyam follows the star’s duration and offset.",
            i < 3
              ? "பகலின் எட்டு பகுதிகளில் கிழமைக்குரிய பகுதி."
              : i === 3
                ? "துர்முகூர்த்தம் கிழமைக்கேற்ப பகல் அல்லது இரவில் அமையும்."
                : "வர்ஜ்யம் நட்சத்திரத்தின் கால அளவைச் சார்ந்தது.",
            i === 4 ? "varjyam" : "A",
          ) +
          t(
            " Active is unfavourable. Inactive passes this check.",
            " இந்த நேரம் இருந்தால் சாதகமில்லை. இல்லையெனில் சாதகம்.",
          )
        );
      }
    }
  }
  const reason = rule();
  return (
    <>
      <span>
        {ta ? e.ta : e.en} · {reason}
      </span>
      {tone === "neutral" && ["moon", "eighth", "tara"].includes(k) && (
        <span>
          {t(
            "Enter the missing birth detail above to calculate this.",
            "மேலே பிறப்பு விவரத்தைத் தேர்ந்தெடுக்கவும்.",
          )}
        </span>
      )}
      <span className="reasonSources">
        {t("References", "ஆதாரங்கள்")} ·{" "}
        {[...refs].map((key) => {
          const url = r.sources[key];
          if (!url) return null;
          if (!url.startsWith("https://")) return <span key={key}>{url}</span>;
          const name =
            key === "audit"
              ? t("Planner rules", "விதிகள்")
              : key === "months"
                ? t("Month matrix", "மாதப் பட்டியல்")
                : key === "yogamTable"
                  ? t("Yogam table", "யோக அட்டவணை")
                  : new URL(url).hostname.replace(/^www\./, "");
          return (
            <a key={key} href={url} target="_blank" rel="noreferrer">
              {name} ↗
            </a>
          );
        })}
      </span>
    </>
  );
}
