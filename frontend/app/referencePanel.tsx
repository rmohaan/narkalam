import { cityName } from "./locations";
import { compareDay, drikLink, ranges, place } from "./reference";
import type { Match } from "./engine";
export function ReferencePanel({
  city,
  event,
  date,
  row,
  ta,
}: {
  city: string;
  event: number;
  date: string;
  row?: Match;
  ta: boolean;
}) {
  const t = (a: string, b: string) => (ta ? b : a);
  const comparison = compareDay(city, event, date, row);
  const reasons: Record<string, string> = {
    star: t("No eligible Nakshatra", "ஏற்ற நட்சத்திரம் இல்லை"),
    weekday: t("Weekday excluded", "கிழமை விலக்கு"),
    tithi: t("Tithi restriction", "திதி விலக்கு"),
    late: t("Starts too late", "தாமதமான தொடக்கம்"),
    short: t("Too short", "போதிய நேரமில்லை"),
    ancestors: t("Pitru Paksha", "பித்ரு பட்சம்"),
    solar: t("Solar month", "சூரிய மாதம்"),
    lunar: t("Lunar month", "சந்திர மாதம்"),
    venus: t("Venus restriction", "சுக்கிர விலக்கு"),
    jupiter: t("Jupiter restriction", "குரு விலக்கு"),
    chaturmas: t("Chaturmas", "சாதுர்மாசம்"),
    yoga: t("Yoga restriction", "யோக விலக்கு"),
    kar: t("Karana restriction", "கரண விலக்கு"),
  };
  const daily =
    "https://www.drikpanchang.com/panchang/day-panchang.html?date=" +
    date.split("-").reverse().join("/") +
    place(city);
  const annual = drikLink(city, event);
  const ceremony: Record<number, string> = {
    8: "namakarana/namakarana",
    9: "karnavedha/karnavedha",
    10: "education/vidyarambha/vidyarambha",
  };
  const dailyEvent =
    ceremony[event] &&
    "https://www.drikpanchang.com/shubh-dates/sanskara/" +
      ceremony[event] +
      "-dates-with-muhurat.html?date=" +
      date.split("-").reverse().join("/") +
      place(city);

  return (
    <section className="referencePanel">
      <strong>
        {t("Drik Panchang", "திருக் பஞ்சாங்கம்")} · {cityName(city, ta)}
      </strong>
      {comparison ? (
        <>
          <p>
            {typeof comparison.entry === "string"
              ? t("Not listed", "பட்டியலில் இல்லை") +
                " · " +
                reasons[comparison.entry]
              : t(
                  "Listed for this sunrise date",
                  "உதய நாளுக்குப் பட்டியலில் உள்ளது",
                )}
          </p>
          <p>
            {t(
              "On this civil date, including overnight carryover",
              "நள்ளிரவுக்குப் பின் தொடரும் நேரம் உட்பட",
            )}{" "}
            · {ranges(comparison.windows) || "—"}
          </p>
          <p>
            {t("Shared minutes", "இரண்டிலும் பொருந்தும் நேரம்")} ·{" "}
            <b>{ranges(comparison.overlap) || t("None", "இல்லை")}</b>
          </p>
          {comparison.windows.length > 0 && !comparison.overlap.length && (
            <p>
              {t(
                "Check the search hours, minimum duration and rule breakdown below.",
                "தேடல் நேரம், குறைந்தபட்ச நேரம் மற்றும் விதிகளைச் சரிபார்க்கவும்.",
              )}
            </p>
          )}
        </>
      ) : (
        <p>
          {t(
            "No verified annual comparison for this city and occasion. Check the source directly.",
            "இந்த இடம் மற்றும் நிகழ்வுக்கு உறுதிசெய்த ஆண்டு ஒப்பீடு இல்லை. ஆதாரத்தை நேரடியாகப் பார்க்கவும்.",
          )}
        </p>
      )}
      <div className="links">
        <a href={daily} target="_blank" rel="noreferrer">
          {t("Daily Panchang", "தினப் பஞ்சாங்கம்")} ↗
        </a>
        {dailyEvent && (
          <a href={dailyEvent} target="_blank" rel="noreferrer">
            {t("Ceremony on this date", "அன்றைய நிகழ்வு நேரம்")} ↗
          </a>
        )}
        {annual && (
          <a href={annual} target="_blank" rel="noreferrer">
            {t("2027 event calendar", "2027 நிகழ்வு நாட்காட்டி")} ↗
          </a>
        )}
      </div>
      {city === "Coimbatore" && event === 5 && (
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://drishtiapp.in/muhurta/results?ceremony=vehicle_purchase&place=Coimbatore%2C+Tamil+Nadu&lat=11.00555&lon=76.96612&tz=5.5&month=" +
            date.slice(0, 7)
          }
        >
          {t("Drishti", "திருஷ்டி")} · {cityName(city, ta)} ↗
        </a>
      )}
    </section>
  );
}
