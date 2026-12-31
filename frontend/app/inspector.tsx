import { ReferencePanel } from "./referencePanel";
import { compareDay, place } from "./reference";
import { useEffect, useState } from "react";
import {
  matches,
  festival,
  names,
  values,
  zero,
  automaticChecks,
  suggestions,
  type Day,
  type Trace,
  type Filters,
} from "./engine";
import { profile, special, yogamNames, mergePeriods } from "./classify";

type Props = {
  ta: boolean;
  initial: string;
  days: Day[];
  city: [string, number, number, string];
  event: number;
  f: Filters;
  r: any;
  labels: Record<string, string>;
  method: string;
  startMode: number;
};
export function Inspector({
  ta,
  initial,
  days,
  city,
  event,
  f,
  r,
  labels,
  method,
  startMode,
}: Props) {
  const [date, setDate] = useState(initial),
    [extra, setExtra] = useState<Day[]>([]),
    [error, setError] = useState(false);
  const [mode, setMode] = useState(startMode === 3 ? 0 : startMode);
  const t = (a: string, b: string) => (ta ? b : a),
    n = names(ta),
    zone = city[3];
  const i = days.findIndex((d) => d.date === date),
    valid = /^2027-\d\d-\d\d$/.test(date);
  const pair =
    i > 0 ? days.slice(i - 1, i + 1) : extra[1]?.date === date ? extra : [];
  useEffect(() => {
    setError(false);
    if (i > 0 || !valid) return;
    const controller = new AbortController();
    fetch(
      "/api/calendar?" +
        new URLSearchParams({
          lat: String(city[1]),
          lon: String(city[2]),
          zone,
          from: date,
          to: date,
          method: f.method,
        }),
      { signal: controller.signal },
    )
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setExtra(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [date, i, city, zone, f.method, valid]);
  const picker = (
    <>
      <label className="inspectDate">
        {t("Check any date in 2027", "2027 தேதியைத் தேர்ந்தெடுக்கவும்")}
        <input
          type="date"
          min="2027-01-01"
          max="2027-12-31"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <p>
        {city[0]} · {zone} · {method} · {r.events[event][ta ? "ta" : "en"]}
      </p>
    </>
  );
  if (!valid || !pair.length || !pair[1].spans.length)
    return (
      <div className="audit">
        {picker}
        <p>
          {!valid
            ? t("Select a date in 2027", "2027 தேதியைத் தேர்ந்தெடுக்கவும்")
            : error || pair.length
              ? t("Solar data unavailable", "சூரியத் தகவல் இல்லை")
              : t("Calculating…", "கணக்கிடுகிறது…")}
        </p>
      </div>
    );
  const day = pair[1],
    clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  const time = (x: number) =>
    clock.format(x * 1000) +
    (x >= day.rise &&
    new Date((x + day.spans.at(-1)![14]) * 1000).toISOString().slice(0, 10) >
      date
      ? " +1"
      : "");
  const range = (x: { start: number; end: number }) =>
    time(x.start) + "–" + time(x.end);
  const option = (k: string, v: number) =>
    n[k]?.[v - (zero.includes(k) ? 0 : 1)] || "—";
  const types = [
    t("My search", "என் தேடல்"),
    t("General Subha Muhurtham", "பொது சுப முகூர்த்தம்"),
    t("Event-specific Muhurtham", "நிகழ்வு முகூர்த்தம்"),
  ];
  const traces: Trace[][] = [[], [], []],
    configs = [f, profile(f, r, 0), profile(f, r, event)];
  const results = configs.map(
    (settings, j) =>
      matches(pair, settings, r, j === 1 ? 0 : event, zone, city[0], traces[j])
        .rows[0],
  );
  const trace = traces[mode],
    settings = configs[mode],
    yogams = special(day, r);
  const keys = automaticChecks(r, mode === 1 ? 0 : event, settings);
  const verified = mode !== 1 && compareDay(city[0], event, day.date);
  if (verified && settings.reference !== false) keys.push("reference");
  if (zone !== "Asia/Kolkata" && keys.includes("pitru"))
    keys.splice(keys.indexOf("pitru"), 1);
  const desc: Record<string, string> = {
    reference: t("Within Drik window", "திருக் பஞ்சாங்க நேரத்திற்குள்"),
    pitru: t("Vehicle · Pitru Paksha (India)", "வாகனம் · பித்ரு பட்சம் (இந்தியா)"),
    daylight: t("Sunrise to midday", "சூரிய உதயம் முதல் நண்பகல் வரை"),
    avoidLagna: t("Exclude Aquarius Lagna", "கும்ப லக்னம் விலக்கு"),
    moonHora: t("Moon Horai only while waxing", "வளர்பிறையில் மட்டும் சந்திர ஓரை"),
    civil: t("Calendar weekday", "நாள்காட்டிக் கிழமை"),
    vara: t("Sunrise weekday", "உதயக் கிழமை"),
    quarter: t("Pada restriction", "பாத விலக்கு"),
    ashtama: t("Chandrashtamam", "சந்திராஷ்டமம்"),
    second: t("Second Tara Balam", "இரண்டாம் தாராபலம்"),
  };
  n.block.forEach((name, j) => {
    desc["block" + j] = name;
    if (settings.block & (1 << j)) keys.push("block" + j);
  });
  for (const k of ["personal", "chandra", "ashtama"] as const)
    if (settings[k] && (!["chandra", "ashtama"].includes(k) || settings.rasi))
      keys.push(k);
  if (settings.personal && settings.second) keys.push("second");
  for (const [key, set] of Object.entries(settings.selected))
    if (set.length) {
      desc["filter-" + key] =
        labels[key] +
        " · " +
        (settings.prefer?.[key]
          ? t("Prefer", "விருப்பம்")
          : settings.omit[key]
            ? t("Exclude", "விலக்கு")
            : t("Include", "சேர்"));
      if (!settings.prefer?.[key]) keys.push("filter-" + key);
    }
  const name = (k: string) => desc[k] || labels[k] || k;
  const rules = mode === 1 ? r.events[0] : r.events[event];
  function expected(k: string) {
    if (k.startsWith("filter-")) {
      const key = k.slice(7);
      return settings.selected[key].map((x) => option(key, x)).join(", ");
    }
    if (k === "month")
      return (
        t("Avoid ", "தவிர் ") +
        rules.avoidMonth.map((i: number) => option(k, i)).join(", ")
      );
    if (k === "civil" || k === "vara")
      return suggestions(r, mode === 1 ? 0 : event, settings)
        .day.map((i) => n.day[i])
        .join(", ");
    if (["star", "hora", "gow", "tamil", "yoga"].includes(k))
      return suggestions(r, mode === 1 ? 0 : event, settings)
        [k].map(
          (i) =>
            option(k, i) +
            (k === "hora" && i === 1 ? " (" + n.phase[0] + ")" : ""),
        )
        .join(", ");

    if (k === "kar")
      return [
        1,
        2,
        3,
        4,
        5,
        6,
        ...(event === 1 && mode !== 1 && !settings.custom ? [11] : []),
      ]
        .map((i) => option(k, i))
        .join(", ");
    if (k === "tithi" && rules.id === 5)
      return t(
        "1, 2, 3, 5, 6, 8, 10, 11, 13 and Full Moon only",
        "1, 2, 3, 5, 6, 8, 10, 11, 13 மற்றும் பௌர்ணமி மட்டும்",
      );
    if (k === "tithi" && rules.tithi.length)
      return rules.tithi.map((v: number) => option(k, v)).join(", ");
    if (k === "tithi")
      return t("Avoid 4, 9, 14 and new moon", "4, 9, 14 மற்றும் அமாவாசை விலக்கு");
    return "";
  }
  const fullBlocks = keys.filter(
    (k) => trace.length && trace.every((x) => x.failed.includes(k)),
  );
  const segments = mergePeriods(
    trace.map((x) => ({
      start: x.start,
      end: x.end,
      value: x.failed.map(name).join(" · "),
    })),
  );
  const [year, month, dd] = date.split("-"),
    monthName = new Date(date)
      .toLocaleString("en-US", { month: "long", timeZone: "UTC" })
      .toLowerCase();
  const celebration = festival({ day, city: city[0], zone, event });
  const passed = t("Pass", "பொருந்தும்"),
    none = t("No qualifying time", "நேரம் இல்லை");
  return (
    <div className="audit">
      {picker}
      {celebration && (
        <p>
          <a href={r.sources[celebration]} target="_blank" rel="noreferrer">
            {celebration === "vijaya"
              ? t("Vijayadashami", "விஜயதசமி")
              : t("Akshaya Tritiya", "அட்சய திருதியை")}{" "}
            ↗
          </a>{" "}
          ·{" "}
          {t(
            "A traditional favourite for this occasion in Chennai. Weekday, time and selected filters still apply.",
            "சென்னையில் இந்நிகழ்வுக்குச் சிறப்பான நாள். கிழமை, நேரம் மற்றும் தேர்ந்தெடுத்த வடிகட்டிகள் தொடர்ந்து பொருந்தும்.",
          )}
        </p>
      )}
      <div className="compareChoices">
        {types.map((label, j) =>
          j === 2 && !event ? null : (
            <button
              key={j}
              aria-pressed={mode === j}
              onClick={() => setMode(j)}
            >
              <strong>{label}</strong>
              <span>
                {results[j]?.times
                  .map((w) =>
                    range({
                      start: Math.ceil(w.start / 60) * 60,
                      end: Math.floor(w.end / 60) * 60,
                    }),
                  )
                  .join(", ") || none}
              </span>
            </button>
          ),
        )}
      </div>
      {verified && settings.reference !== false && (
        <p>
          {t(
            "Tamil rules and selected filters before the Drik check",
            "திருக் ஒப்பீட்டுக்கு முன் தமிழ் விதிகள் மற்றும் வடிகட்டிகள்",
          )}{" "}
          ·{" "}
          {matches(
            pair,
            { ...settings, reference: false },
            r,
            event,
            zone,
            city[0],
          )
            .rows[0]?.times.map((w) =>
              range({
                start: Math.ceil(w.start / 60) * 60,
                end: Math.floor(w.end / 60) * 60,
              }),
            )
            .join(", ") || none}
        </p>
      )}
      <ReferencePanel
        ta={ta}
        city={city[0]}
        event={mode === 1 ? 0 : event}
        date={date}
        row={results[mode]}
      />
      {!event && (
        <p>
          {t(
            "Choose an occasion to compare event rules.",
            "நிகழ்வு விதிகளைக் காண நிகழ்வைத் தேர்ந்தெடுக்கவும்.",
          )}
        </p>
      )}
      <h3>{t("Special auspicious Yogams", "சிறப்பு சுப யோகங்கள்")}</h3>
      {yogams.map((x) => (
        <div key={x.kind + "-" + x.start} className="auditLine">
          <span>{yogamNames[x.kind][+ta]}</span>
          <b>{range(x)}</b>
        </div>
      ))}
      <p>
        {!yogams.length
          ? t("No tracked combinations. ", "சிறப்பு யோகங்கள் இல்லை. ")
          : ""}
        {t(
          "Sunrise to next sunrise (+1). Yogams never override exclusions.",
          "உதயம் முதல் அடுத்த உதயம் வரை (+1). யோகங்களால் விலக்குகள் மாறாது.",
        )}
      </p>
      <h3>
        {types[mode]} ·{" "}
        {results[mode]
          ? t("Matches", "பொருந்துகிறது")
          : t("Excluded", "விலக்கப்பட்டது")}
      </h3>
      <p>
        {settings.from}–{settings.to} · {settings.min}{" "}
        {t("min minimum", "நிமிடம் குறைந்தபட்சம்")} ·{" "}
        {t(
          "Checks use local calendar time. Expand a rule for blocked times.",
          "உள்ளூர் நேரம். விலக்கப்பட்ட நேரங்களைக் காண விதியைத் திறக்கவும்.",
        )}
      </p>
      {!results[mode] && (
        <div className="reasonBox">
          {fullBlocks.length ? (
            <>
              {t(
                "Blocked throughout the search window",
                "தேடல் நேரம் முழுவதும் விலக்கு",
              )}{" "}
              · <strong>{fullBlocks.map(name).join(", ")}</strong>
            </>
          ) : trace.some((x) => x.failed.includes("min")) ? (
            t(
              "The remaining windows are shorter than your minimum.",
              "கிடைக்கும் நேரம் குறைந்தபட்சத்தை விடக் குறைவு.",
            )
          ) : (
            t(
              "No time passes every rule together. See the overlapping exclusions below.",
              "அனைத்து விதிகளும் ஒரே நேரத்தில் பொருந்தவில்லை. நேர விலக்குகளைக் கீழே காணவும்.",
            )
          )}
        </div>
      )}
      {keys.map((k) => {
        const failed = trace.filter((x) => x.failed.includes(k));
        const key = k.startsWith("filter-")
          ? k.slice(7)
          : k === "moonHora"
            ? "hora"
            : k === "avoidLagna"
              ? "rasi"
              : k === "vara"
                ? "day"
                : k;
        const periods = mergePeriods(
          trace.map((x) => ({
            start: x.start,
            end: x.end,
            value:
              (x.failed.includes(k) ? "✕ " : "✓ ") +
              (k === "civil" || k === "filter-day"
                ? n.day[new Date(date).getUTCDay()]
                : n[key]
                  ? option(key, values(x.span, settings, r)[key]) +
                    (key === "hora" && x.span[8] === 1
                      ? " · " + n.phase[+(x.span[3] > 15)]
                      : "")
                  : x.failed.includes(k)
                    ? t("Blocked", "விலக்கு")
                    : passed),
          })),
        );
        return (
          <details key={k}>
            <summary>
              <span>{name(k)}</span>
              <b className={failed.length ? "warn" : "ok"}>
                {!failed.length
                  ? passed
                  : failed.length === trace.length
                    ? t("Blocked", "விலக்கு")
                    : t("Partial", "பகுதி")}
              </b>
            </summary>
            {expected(k) && <p>{expected(k)}</p>}
            {periods.map((x) => (
              <div className="auditLine" key={x.start}>
                <span>{x.value}</span>
                <b>{range(x)}</b>
              </div>
            ))}
          </details>
        );
      })}
      {Object.keys(settings.selected)
        .filter((k) => settings.prefer?.[k] && settings.selected[k].length)
        .map((k) => (
          <p key={k}>
            {name("filter-" + k)} · {expected("filter-" + k)} ·{" "}
            {t("Ranking only", "தரவரிசை மட்டும்")}
          </p>
        ))}
      <div className="auditLine">
        <span>
          {labels.min} · {settings.min} min
        </span>
        <b>
          {results[mode]
            ? passed
            : trace.some((x) => x.failed.includes("min"))
              ? t("Too short", "நேரம் குறைவு")
              : t("No overlap", "பொது நேரம் இல்லை")}
        </b>
      </div>
      <details>
        <summary>
          {t("All overlapping exclusions", "அனைத்து நேர விலக்குகள்")}
        </summary>
        {segments.map((x) => (
          <div key={x.start} className="auditLine">
            <span>{x.value || passed}</span>
            <b>{range(x)}</b>
          </div>
        ))}
      </details>
      <h3>{t("Daily Panchangam", "தினப் பஞ்சாங்கம்")}</h3>
      <p>
        {t("Sunrise", "உதயம்")} {time(day.rise)} · {t("Sunset", "அஸ்தமனம்")}{" "}
        {time(day.set)} · {t("Next sunrise", "அடுத்த உதயம்")} {time(day.next)}
      </p>
      {[
        "day",
        "phase",
        "tithi",
        "star",
        "kar",
        "yoga",
        "tamil",
        "month",
        "hora",
        "gow",
        "rasi",
        ...n.block.map((_, j) => "block" + j),
      ].map((k) => {
        const periods = mergePeriods(
          day.spans
            .map((s) => ({
              start: s[0],
              end: s[1],
              value: k.startsWith("block")
                ? s[10] & (1 << Number(k.slice(5)))
                  ? name(k)
                  : ""
                : option(k, values(s, settings, r)[k]),
            }))
            .filter((x) => x.value),
        );
        return (
          <details key={k}>
            <summary>
              {name(k)}
              <b>
                {periods[0]?.value === name(k)
                  ? range(periods[0])
                  : periods[0]?.value || "—"}
              </b>
            </summary>
            {periods.map((x) => (
              <div className="auditLine" key={x.start}>
                <span>{x.value}</span>
                <b>{range(x)}</b>
              </div>
            ))}
          </details>
        );
      })}
      <p>
        {t(
          "Confirm the city shown on each site. Drik Panchang can remember a different city. Compare the same sunrise convention. Daily times truncate seconds. Search windows round inward.",
          "ஒரே நகரம், உதய முறையைத் தேர்ந்தெடுக்கவும். இணைப்பைத் திறந்ததும் தேர்ந்தெடுத்த நகரத்தைச் சரிபார்க்கவும். தேடல் நேரங்கள் முழு நிமிடங்களுக்குள் காட்டப்படும்.",
        )}
      </p>
      <div className="links">
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.drikpanchang.com/panchang/day-panchang.html?date=" +
            dd +
            "/" +
            month +
            "/" +
            year +
            place(city[0])
          }
        >
          Drik Panchang · {t("Check", "சரிபார்க்கவும்")} {city[0]} ↗
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.prokerala.com/astrology/tamil-panchangam/" +
            year +
            "-" +
            monthName +
            "-" +
            dd +
            ".html"
          }
        >
          Prokerala ↗
        </a>
      </div>
    </div>
  );
}
