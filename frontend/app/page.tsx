"use client";
import { useState, useMemo, useEffect, useRef, ReactNode } from "react";
import {
  CalendarDays,
  MapPin,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Search,
  Bookmark,
  SlidersHorizontal,
  Sunrise,
  Sunset,
  Star,
  Clock3,
  Check,
  X,
  Languages,
  Flower2,
  Sparkles,
  Info,
  ArrowUpDown,
  Settings2,
  CalendarRange,
  Globe2,
  Plus,
  Minus,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "../components/ui/button";
import { birthInputs, birthKey, storedBirth, type Birth } from "./birth";
import { ColourValue } from "./colour";
import { Inspector } from "./inspector";
import { eventSelection, profile, special, yogamNames } from "./classify";
import { branding } from "./branding";
import { Mark, Scene } from "./scene";
import {
  eventRatings,
  type Tone,
  VEHICLE,
  checksWeekday,
  ruleVersion,
  type Filters,
  type Match,
  type Day,
  type WindowTime,
  defaults,
  names,
  zero,
  birdFor,
  matches,
  suggestions,
  personalValues,
  values,
} from "./engine";

const cities: [string, number, number, string][] = [
  ["Chennai", 13.0827, 80.2707, "Asia/Kolkata"],
  ["Bengaluru", 12.9716, 77.5946, "Asia/Kolkata"],
  ["Coimbatore", 11.0168, 76.9558, "Asia/Kolkata"],
  ["Madurai", 9.9252, 78.1198, "Asia/Kolkata"],
  ["Tiruchirappalli", 10.7905, 78.7047, "Asia/Kolkata"],
  ["Salem", 11.6643, 78.146, "Asia/Kolkata"],
  ["Thanjavur", 10.787, 79.1378, "Asia/Kolkata"],
  ["Kochi", 9.9312, 76.2673, "Asia/Kolkata"],
  ["Mumbai", 19.076, 72.8777, "Asia/Kolkata"],
  ["Hyderabad", 17.385, 78.4867, "Asia/Kolkata"],
  ["New Delhi", 28.6139, 77.209, "Asia/Kolkata"],
  ["Kolkata", 22.5726, 88.3639, "Asia/Kolkata"],
  ["Colombo", 6.9271, 79.8612, "Asia/Colombo"],
  ["Singapore", 1.3521, 103.8198, "Asia/Singapore"],
  ["Kuala Lumpur", 3.139, 101.6869, "Asia/Kuala_Lumpur"],
  ["Dubai", 25.2048, 55.2708, "Asia/Dubai"],
  ["London", 51.5072, -0.1276, "Europe/London"],
  ["New York", 40.7128, -74.006, "America/New_York"],
  ["Sydney", -33.8688, 151.2093, "Australia/Sydney"],
  ["Toronto", 43.6532, -79.3832, "America/Toronto"],
  ["San Francisco", 37.7749, -122.4194, "America/Los_Angeles"],
];
const start = {
  from: "2027-01-01",
  to: "2027-01-31",
  city: cities[0],
  event: 0,
  reason: "",
};
const id = (r: Match) =>
  [
    r.ruleVersion ?? 1,
    r.day.date,
    r.city,
    r.zone,
    r.event,
    r.settings.method,
    r.times.map((t) => [t.start, t.end].join("-")).join("/"),
  ].join(":");
function Popup({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <Dialog.Root open onOpenChange={() => close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content aria-describedby={undefined} className="popup">
          <div className="modalHead">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label="Close">
              <X size={22} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Toggle({
  label,
  on,
  change,
}: {
  label: string;
  on: boolean;
  change: () => void;
}) {
  return (
    <button className="toggle" role="switch" aria-checked={on} onClick={change}>
      <span>{label}</span>
      <i />
    </button>
  );
}
const fmt = (time: number, zone: string) =>
  time
    ? new Date(time * 1000).toLocaleTimeString("en-US", {
        timeZone: zone,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
    : "—";
const spanText = (w: WindowTime, z: string) =>
  fmt(Math.ceil(w.start / 60) * 60, z) +
  " – " +
  fmt(Math.floor(w.end / 60) * 60, z);
const date = (d: string) => new Date(d + "T12:00:00");
export default function Page() {
  const [ta, lang] = useState(false),
    [config, setConfig] = useState<any>(),
    [query, Q] = useState(start),
    [draft, D] = useState(start),
    [f, F] = useState<Filters>(defaults);
  const [preview, setPreview] = useState<Birth>(birthInputs(defaults));
  const [choice, setChoice] = useState<
    "idle" | "ask" | "local" | "saved" | "error"
  >("idle");
  const [remembered, remember] = useState<Birth | null>(null);
  const [modal, M] = useState(""),
    [detail, show] = useState<Match>(),
    [saved, S] = useState<Match[]>([]),
    [days, A] = useState<Day[]>([]),
    [busy, B] = useState(true),
    [error, E] = useState(false),
    [retry, R] = useState(0);
  const [prefer, preferSet] = useState(false);
  const [applyEvent, auto] = useState(false),
    [pendingEvent, setPending] = useState(false);
  const [search, U] = useState(""),
    [count, C] = useState(8),
    [sort, sortBy] = useState(false),
    [custom, K] = useState(false),
    [temp, T] = useState(start),
    [key, select] = useState(""),
    [picked, P] = useState<number[]>([]),
    [omit, O] = useState(false),
    [mobile, mob] = useState(false),
    [section, sectionSet] = useState("avoid"),
    [month, monthSet] = useState(0),
    [anchor, anchorSet] = useState("");
  const results = useRef<HTMLDivElement>(null);
  const t = (a: string, b: string) => (ta ? b : a),
    n = useMemo(() => names(ta), [ta]),
    r = config?.rules;
  const methodName = (m: string) =>
    m === "vakya"
      ? t("Vakya · preview", "வாக்கியம் · சோதனை")
      : t("Thirukanitham", "திருக்கணிதம்");
  const labels: Record<string, string> = {
    rasi: t("Lagna", "லக்னம்"),
    chandra: t("Chandra Balam", "சந்திர பலம்"),
    star: t("Nakshatra", "நட்சத்திரம்"),
    month: t("Tamil months", "தமிழ் மாதங்கள்"),
    day: t("Weekdays", "கிழமைகள்"),
    hora: t("Horai", "ஓரை"),
    kar: t("Karanam", "கரணம்"),
    yoga: t("Nama Yogam", "நாமயோகம்"),
    tamil: t("Amirtha Yogam", "அமிர்த யோகம்"),
    gow: t("Gowri Panchangam", "கௌரி பஞ்சாங்கம்"),
    pak: t("Pancha Pakshi", "பஞ்சபட்சி"),
    tithi: t("Tithi", "திதி"),
    phase: t("Moon phase", "பிறை"),
    block: t("Excluded periods", "விலக்கிய நேரங்கள்"),
    daylight: t("Before local midday", "நண்பகலுக்கு முன்"),
    min: t("Minimum duration", "குறைந்தபட்ச நேரம்"),
    personal: t("Tara Balam", "தாராபலம்"),
  };
  const locale = ta ? "ta-IN" : "en-GB";
  const when = (s: string, opts: Intl.DateTimeFormatOptions) =>
    date(s).toLocaleDateString(locale, opts);
  const title = (i: number) =>
    r?.events[i][ta ? "ta" : "en"] || t("Any occasion", "அனைத்தும்");
  const short = (a: string, b: string) =>
    a === b
      ? when(a, { dateStyle: "medium" })
      : when(a, { day: "numeric", month: "short" }) +
        " – " +
        when(b, { day: "numeric", month: "short", year: "numeric" });
  useEffect(() => {
    try {
      S(JSON.parse(localStorage.getItem("saved-v1") || "[]"));
      lang(localStorage.getItem("lang") === "ta");
      const stored = storedBirth();
      if (stored) {
        remember(stored);
        F((current) => ({ ...current, ...stored, second: 0 }));
      }
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = ta ? "ta" : "en";
  }, [ta]);
  useEffect(() => {
    const ac = new AbortController();
    const get = async (url: string) => {
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) throw Error();
      return res.json();
    };
    B(true);
    E(false);
    C(8);
    const [, lat, lon, zone] = query.city;
    Promise.all([
      config || get("/api/config"),
      get(
        "/api/calendar?" +
          new URLSearchParams({
            from: query.from,
            to: query.to,
            lat: String(lat),
            lon: String(lon),
            zone,
            method: f.method,
          }),
      ),
    ])
      .then(([cfg, data]) => {
        if (!ac.signal.aborted) {
          setConfig(cfg);
          A(data);
          B(false);
        }
      })
      .catch(() => {
        if (!ac.signal.aborted) {
          E(true);
          B(false);
        }
      });
    return () => ac.abort();
  }, [query, retry, f.method]);
  const [mode, setMode] = useState(0),
    [checkDate, setCheckDate] = useState("");
  const modes = [
    t("My search", "என் தேடல்"),
    t("General", "பொது"),
    t("Event-specific", "நிகழ்வு"),
    t("Special Yogams", "சிறப்பு யோகங்கள்"),
  ];
  function inspect(d: string) {
    setCheckDate(d);
    M("inspect");
  }
  const yogamDays = useMemo(
    () =>
      mode === 3 && r
        ? days
            .slice(1)
            .map((day) => ({ day, periods: special(day, r) }))
            .filter((x) => x.periods.length)
        : [],
    [days, r, mode],
  );
  const { rows, failures, missing } = useMemo(
    () =>
      r
        ? matches(
            days,
            mode === 1 || mode === 2
              ? profile(f, r, mode === 1 ? 0 : query.event)
              : f,
            r,
            mode === 1 ? 0 : query.event,
            query.city[3],
            query.city[0],
          )
        : { rows: [], failures: {}, missing: 0 },
    [days, f, r, query, mode],
  );
  const list = sort
    ? [...rows].sort(
        (a, b) =>
          Math.max(...b.times.map((x) => x.end - x.start)) -
          Math.max(...a.times.map((x) => x.end - x.start)),
      )
    : rows;
  const rec = r ? suggestions(r, query.event, f) : {};
  function patch(x: Partial<Filters>) {
    setMode(0);
    F({ ...f, ...x });
    C(8);
  }
  function save(row: Match) {
    const safe = {
      ...row,
      settings: {
        ...row.settings,
        birth: 0,
        half: 0,
        second: 0,
        rasi: 0,
        bird: row.settings.selected.pak?.length ? birdFor(row.settings) : -1,
      },
    };
    const a = saved.some((x) => id(x) === id(row))
      ? saved.filter((x) => id(x) !== id(row))
      : [safe, ...saved];
    localStorage.setItem("saved-v1", JSON.stringify(a));
    S(a);
  }
  function open(k: string) {
    T(draft);
    if (k === "event") auto(pendingEvent);
    K(false);
    U("");
    monthSet(date(draft.from).getMonth());
    anchorSet("");
    M(k);
  }
  function view(row: Match) {
    setPreview({
      ...birthInputs(f),
      bird:
        birdFor(f) < 0 && row.settings.bird >= 0 ? row.settings.bird : f.bird,
      second:
        row.event === 2
          ? query.event === 2
            ? f.second
            : remembered?.second || 0
          : 0,
    });
    setChoice("idle");
    show(row);
    M("details");
  }
  const option = (k: string, i: number) =>
    n[k][i - (zero.includes(k) ? 0 : 1)] || "—";
  function choose(k: string) {
    select(k);
    P(f.selected[k] || []);
    O(!!f.omit[k]);
    preferSet(!!f.prefer?.[k]);
    M("options");
  }
  const close = () => M("");
  const filterCount =
    Object.values(f.selected).filter((a) => a.length).length +
    Number(f.subha) +
    Number(f.personal) +
    Number(f.chandra) +
    Number(f.ashtama) +
    Number(f.quarter) +
    n.block.filter((_, i) => f.block & (1 << i)).length;
  const menu = (k: string, txt: string, children: ReactNode) => (
    <div className="groupBox">
      <button
        className="groupBtn"
        aria-expanded={section === k}
        onClick={() => sectionSet(section === k ? "" : k)}
      >
        {txt}
        {section === k ? <Minus /> : <Plus />}
      </button>
      {section === k && <div className="section">{children}</div>}
    </div>
  );
  function field(k: string) {
    const a = f.selected[k];
    return (
      <button key={k} className="pick" onClick={() => choose(k)}>
        <span>
          {labels[k]}
          {a?.length > 0 && (
            <small>
              {f.prefer?.[k] ? "★" : f.omit[k] ? "−" : "+"}
              {a.length}
            </small>
          )}
        </span>
        <ChevronRight size={16} />
      </button>
    );
  }
  function stars(which: "birth" | "second", label: string) {
    return (
      <label>
        {label}
        <select
          value={f[which]}
          onChange={(e) =>
            patch({
              [which]: +e.target.value,
              personal:
                which === "birth" && !+e.target.value ? false : f.personal,
            })
          }
        >
          <option value="0">{t("Choose star", "தேர்ந்தெடுக்கவும்")}</option>
          {n.star.map((a, i) => (
            <option key={a} value={i + 1}>
              {a}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const birth = (
    <>
      {stars("birth", t("Birth Nakshatra", "ஜென்ம நட்சத்திரம்"))}
      <label>
        {t("Birth Paksha", "பிறந்த பிறை")}
        <select
          value={f.half}
          onChange={(e) => patch({ half: +e.target.value })}
        >
          <option value="0">—</option>
          <option value="1">{n.phase[0]}</option>
          <option value="2">{n.phase[1]}</option>
        </select>
      </label>
    </>
  );
  function filters() {
    return (
      <div className="filterPanel">
        <div className="filterTitle">
          <strong>
            <SlidersHorizontal size={18} />
            {t("Filters", "வடிகட்டிகள்")}
          </strong>
          <button
            onClick={() => {
              setMode(0);
              F({ ...defaults, method: f.method });
              C(8);
            }}
          >
            {t("Reset", "மீட்டமை")}
          </button>
        </div>
        <div className="special">
          <Toggle
            label={t("Subha Muhurtham only", "சுப முகூர்த்தம் மட்டும்")}
            on={f.subha}
            change={() => patch({ subha: !f.subha })}
          />
          <button className="help" onClick={() => M("info")}>
            {query.event === VEHICLE
              ? t("Sun, Tue & Sat excluded", "ஞாயிறு, செவ்வாய், சனி விலக்கு")
              : f.subha
                ? t("Tue & Sat excluded", "செவ்வாய், சனி விலக்கு")
                : t("How this works", "விளக்கம்")}{" "}
            <Info size={13} />
          </button>
        </div>
        {menu(
          "avoid",
          t("Times to avoid", "தவிர்க்கும் நேரங்கள்"),
          n.block.map((a, i) => (
            <label className="tick" key={a}>
              <input
                type="checkbox"
                checked={!!(f.block & (1 << i))}
                onChange={() => patch({ block: f.block ^ (1 << i) })}
              />
              {a}
            </label>
          )),
        )}
        {menu(
          "timing",
          t("Time preferences", "நேர விருப்பங்கள்"),
          <>
            <div className="two">
              {(["from", "to"] as const).map((k) => (
                <label key={k}>
                  {k === "from" ? t("From", "தொடக்கம்") : t("Until", "முடிவு")}
                  <input
                    type="time"
                    value={f[k]}
                    onChange={(e) =>
                      e.target.value && patch({ [k]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <label>
              {labels.min}
              <select
                value={f.min}
                onChange={(e) => patch({ min: +e.target.value })}
              >
                {[5, 10, 15, 30, 45, 60, 90, 120, 180].map((x) => (
                  <option key={x} value={x}>
                    {x} {t("minutes", "நிமிடங்கள்")}
                  </option>
                ))}
              </select>
            </label>
            {field("day")}
          </>,
        )}
        {menu(
          "rules",
          t("Panchangam", "பஞ்சாங்கம்"),
          <>
            {[
              "star",
              "tithi",
              "phase",
              "month",
              "hora",
              "kar",
              "yoga",
              "tamil",
              "gow",
              "rasi",
              "pak",
            ].map(field)}
            <Toggle
              label={t("Use supplied suggestions", "வழங்கிய பரிந்துரைகள்")}
              on={f.custom}
              change={() => patch({ custom: !f.custom })}
            />
            {query.event === 1 && (
              <Toggle
                label={t("Avoid restricted Padas", "பாத விலக்கு")}
                on={f.quarter}
                change={() => patch({ quarter: !f.quarter })}
              />
            )}
          </>,
        )}
        {menu(
          "you",
          t("Personal details", "தனிப்பட்ட விவரம்"),
          <>
            {birth}
            {query.event === 2 &&
              stars("second", t("Partner’s star", "துணை நட்சத்திரம்"))}
            {f.birth > 0 && (
              <Toggle
                label={labels.personal}
                on={f.personal}
                change={() => patch({ personal: !f.personal })}
              />
            )}
            {f.birth > 0 && query.event === 2 && !f.second && (
              <p>{t("Only your star is checked.", "உங்கள் நட்சத்திரம் மட்டும்.")}</p>
            )}
            <label>
              {t("Birth Rasi", "ஜென்ம ராசி")}
              <select
                value={f.rasi}
                onChange={(e) =>
                  patch({
                    rasi: +e.target.value,
                    chandra: false,
                    ashtama: false,
                  })
                }
              >
                <option value="0">—</option>
                {n.rasi.map((a, i) => (
                  <option key={i} value={i + 1}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            {f.rasi > 0 && (
              <>
                <Toggle
                  label={labels.chandra}
                  on={f.chandra}
                  change={() => patch({ chandra: !f.chandra })}
                />
                <Toggle
                  label={t("Avoid Chandrashtamam", "சந்திராஷ்டமம் தவிர்")}
                  on={f.ashtama}
                  change={() => patch({ ashtama: !f.ashtama })}
                />
              </>
            )}
            {field("pak")}
          </>,
        )}
        <button className="method" onClick={() => M("info")}>
          <Settings2 size={16} />
          {methodName(f.method)}
          <ChevronRight size={15} />
        </button>
      </div>
    );
  }
  function storePreview(clear = false) {
    const data = clear
      ? birthInputs(defaults)
      : {
          ...preview,
          second:
            detail?.event === 2 ? preview.second : remembered?.second || 0,
        };
    try {
      if (clear) localStorage.removeItem(birthKey);
      else localStorage.setItem(birthKey, JSON.stringify(data));
    } catch {
      setChoice("error");
      return;
    }
    remember(clear ? null : data);
    const next = { ...f, ...data, second: query.event === 2 ? data.second : 0 };
    if (!next.birth) next.personal = false;
    if (!next.rasi) next.ashtama = next.chandra = false;
    if (birdFor(next) < 0 && next.selected.pak?.length)
      next.selected = { ...next.selected, pak: [] };
    patch(next);
    setPreview(clear ? data : preview);
    setChoice(clear ? "idle" : "saved");
  }
  function windowDetails(row: Match, w: WindowTime) {
    const settings = { ...row.settings, ...preview };
    const rate = eventRatings(r, row);
    const toneText = {
      preferred: t("Event favourite", "நிகழ்வுக்குச் சிறப்பு"),
      good: t("Generally favourable", "பொதுவாகச் சாதகம்"),
      bad: t("Unfavourable", "சாதகமில்லை"),
      neutral: t("Neutral", "நடுநிலை"),
    };
    const sign = { preferred: "★", good: "✓", bad: "×", neutral: "–" };
    const assess = (value?: boolean | null): Tone =>
      value == null ? "neutral" : value ? "good" : "bad";
    function field(
      key: keyof Birth,
      label: string,
      list: string[],
      placeholder = "—",
    ) {
      const offset = key === "bird" ? -1 : 0;
      return (
        <label className="birthField">
          {label}
          <select
            value={preview[key]}
            onChange={(e) => {
              setPreview({ ...preview, [key]: Number(e.target.value) });
              setChoice("ask");
            }}
          >
            <option value={offset}>{placeholder}</option>
            {list.map((x, i) => (
              <option key={i} value={i + offset + 1}>
                {x}
              </option>
            ))}
          </select>
        </label>
      );
    }
    const bird = birdFor(settings);
    const yes = t("Yes", "ஆம்"),
      no = t("No", "இல்லை");
    const rating = (good: boolean) =>
      good ? t("Favourable", "சாதகம்") : t("Unfavourable", "சாதகமில்லை");
    const needRasi = t("Enter birth Rasi", "ஜென்ம ராசியை உள்ளிடவும்");
    const taraNames = t(
      "Janma|Sampat|Vipat|Kshema|Pratyak|Sadhana|Naidhana|Mitra|Parama Mitra",
      "ஜென்மம்|சம்பத்து|விபத்து|க்ஷேமம்|பிரத்யக்|சாதனம்|நைதனம்|மித்ரம்|பரம மித்ரம்",
    ).split("|");
    function taraText(result: ReturnType<typeof personalValues>["tara"]) {
      return result
        ? taraNames[result.position - 1] +
            " (" +
            result.position +
            ") · " +
            rating(result.good)
        : t("Enter birth Nakshatra", "ஜென்ம நட்சத்திரத்தை உள்ளிடவும்");
    }
    // Only include states overlapping the whole-minute interval printed in the summary.
    const start = Math.ceil(w.start / 60) * 60,
      end = Math.floor(w.end / 60) * 60;
    const spans = w.parts
      .filter((s) => s[1] > start && s[0] < end)
      .map((s) => {
        const v = values(s, settings, r);
        return {
          s,
          v,
          p: personalValues(s, settings),
          tones: rate(s, v),
          yogams: special({ ...row.day, spans: [s] }, r),
        };
      });
    type Part = (typeof spans)[number];
    function line(
      label: string,
      read: (part: Part) => string,
      grade: string | ((part: Part) => Tone),
      criterion = typeof grade === "string" ? grade : "",
    ) {
      const changes: ReactNode[] = [];
      let last: string | undefined;
      for (const part of spans) {
        const value = read(part);
        const tone =
          typeof grade === "string"
            ? part.tones[grade] || "neutral"
            : grade(part);
        if (value + tone === last) continue;
        const time = part.s[0];
        const at =
          last === undefined
            ? ""
            : new Date(time * 1000).toLocaleTimeString("en-US", {
                timeZone: row.zone,
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
              }) + " · ";
        changes.push(
          <span className="valueChange" key={time}>
            {at && <small>→ {at}</small>}
            <ColourValue
              criterion={criterion}
              label={label}
              value={value}
              tone={tone}
              rating={toneText[tone]}
              sign={sign[tone]}
              ta={ta}
              row={row}
              r={r}
              option={option}
            />
          </span>,
        );
        last = value + tone;
      }
      return (
        <div key={label} className="line criterion">
          <span>{label}</span>
          <b>{changes}</b>
        </div>
      );
    }
    return (
      <>
        <div className="scoreLegend">
          {(["preferred", "good", "neutral", "bad"] as const).map((k) => (
            <strong key={k} className={"score " + k}>
              {sign[k]} {toneText[k]}
            </strong>
          ))}
        </div>
        <p>
          {t(
            "Why this colour? Tap any value for its rule and references. Colours include optional checks.",
            "இந்த நிறம் ஏன்? விதியையும் ஆதாரங்களையும் காண மதிப்பைத் தொடவும். விருப்ப விதிகளும் இதில் அடங்கும்.",
          )}
        </p>
        <h4>{t("Personal checks", "தனிப்பட்ட பலன்கள்")}</h4>
        <div className="birthGrid">
          {field(
            "bird",
            t("Birth bird", "பிறப்பு பட்சி"),
            n.bird,
            t("From star and phase", "நட்சத்திரம், பிறை மூலம்"),
          )}
          {field("half", t("Birth Paksha", "பிறந்த பிறை"), n.phase)}
        </div>
        {bird < 0 && (
          <p>
            {t(
              "All five birds shown. Select a bird or enter your birth star and phase.",
              "ஐந்து பட்சிகளும் காட்டப்பட்டுள்ளன. உங்கள் பட்சியை அல்லது ஜென்ம நட்சத்திரத்தையும் பிறையையும் தேர்ந்தெடுக்கவும்.",
            )}
          </p>
        )}
        {(bird < 0 ? [0, 1, 2, 3, 4] : [bird]).map((i) => {
          const activity = ({ s, v }: Part) =>
            bird < 0 ? values(s, { ...settings, bird: i }, r).pak : v.pak;
          return line(
            labels.pak + " · " + n.bird[i],
            (part) => option("pak", activity(part)),
            (part) =>
              activity(part) < 2
                ? "good"
                : activity(part) === 2
                  ? "neutral"
                  : "bad",
            "pak",
          );
        })}
        {field("birth", t("Birth Nakshatra", "ஜென்ம நட்சத்திரம்"), n.star)}
        {line(
          labels.personal,
          ({ p }) => taraText(p.tara),
          ({ p }) => assess(p.tara?.good),
          "tara",
        )}
        {row.event === 2 && (
          <>
            {field("second", t("Partner’s star", "துணை நட்சத்திரம்"), n.star)}
            {line(
              t("Partner’s Tara Balam", "துணையின் தாராபலம்"),
              ({ p }) => taraText(p.partner),
              ({ p }) => assess(p.partner?.good),
              "tara",
            )}
          </>
        )}
        {field("rasi", t("Birth Rasi", "ஜென்ம ராசி"), n.rasi)}
        {line(
          t("Moon Rasi", "சந்திர ராசி"),
          ({ p }) => option("rasi", p.moon),
          ({ p }) => assess(p.chandra),
          "moon",
        )}
        {line(
          labels.chandra,
          ({ p }) =>
            p.chandra === null
              ? needRasi
              : t("House ", "இடம் ") + p.house + " · " + rating(p.chandra),
          ({ p }) => assess(p.chandra),
          "moon",
        )}
        {line(
          t("Chandrashtamam", "சந்திராஷ்டமம்"),
          ({ p }) => (p.house === null ? needRasi : p.house === 8 ? yes : no),
          ({ p }) => assess(p.house === null ? null : p.house !== 8),
          "eighth",
        )}
        <div className="birthChoice" aria-live="polite">
          {choice === "ask" && (
            <>
              <p>
                {t(
                  "Save these birth details in this browser for future searches? Your current filters stay optional.",
                  "இந்த உலாவியில் பிறப்பு விவரங்களைச் சேமித்து தேடலிலும் பயன்படுத்தவா? வடிகட்டிகள் விருப்பத்திற்குரியவை.",
                )}
              </p>
              <Button onClick={() => storePreview()}>
                {t("Save and use in search", "சேமித்து தேடலில் பயன்படுத்து")}
              </Button>
              <button onClick={() => setChoice("local")}>
                {t("This popup only", "இந்தச் சாளரத்தில் மட்டும்")}
              </button>
            </>
          )}
          {choice === "saved" && (
            <p>
              {t(
                "Saved in this browser and applied to search. Reopen a result to see updated times.",
                "சேமித்து தேடலில் பயன்படுத்தப்பட்டது. புதிய நேரங்களுக்கு தேடல் முடிவை மீண்டும் திறக்கவும்.",
              )}
            </p>
          )}
          {choice === "local" && (
            <p>
              {t(
                "These changes will be discarded on close.",
                "மூடும்போது இந்த மாற்றங்கள் நீக்கப்படும்.",
              )}
            </p>
          )}
          {choice === "error" && (
            <p>
              {t(
                "Browser storage unavailable. Search unchanged.",
                "சேமிக்க இயலவில்லை. தேடல் மாறவில்லை.",
              )}
            </p>
          )}
          {remembered && (
            <button onClick={() => storePreview(true)}>
              {t("Forget saved birth details", "சேமித்த பிறப்பு விவரங்களை நீக்கு")}
            </button>
          )}
        </div>
        <h4>{t("Panchangam", "பஞ்சாங்கம்")}</h4>
        {line(
          t("Civil weekday", "நாட்காட்டிக் கிழமை"),
          () => n.day[date(row.day.date).getDay()],
          "civil",
        )}
        {line(
          t("Vara", "பஞ்சாங்கக் கிழமை"),
          ({ v }) => option("day", v.day),
          "vara",
        )}
        {line(
          t("Day / night", "பகல் / இரவு"),
          ({ s }) =>
            s[0] < row.day.rise || s[0] >= row.day.set
              ? t("Night", "இரவு")
              : s[0] < Math.round((row.day.rise + row.day.set) / 2)
                ? t("Before solar noon", "நண்பகலுக்கு முன்")
                : t("After solar noon", "நண்பகலுக்குப் பின்"),
          "daylight",
        )}
        {[
          "rasi",
          "star",
          "month",
          "phase",
          "tithi",
          "hora",
          "kar",
          "yoga",
          "tamil",
          "gow",
        ].map((k) =>
          line(
            labels[k],
            ({ s, v }) => {
              if (k === "tithi" && v.tithi === 15)
                return v.phase === 1
                  ? t("Full moon", "பௌர்ணமி")
                  : t("New moon", "அமாவாசை");
              return option(k, v[k]) + (k === "star" ? " (" + s[12] + ")" : "");
            },
            k,
          ),
        )}
        {line(
          t("Special Yogams", "சிறப்பு யோகங்கள்"),
          ({ yogams }) =>
            yogams.map((x) => yogamNames[x.kind][+ta]).join(", ") ||
            t("None", "இல்லை"),
          ({ yogams }) => (yogams.length ? "good" : "neutral"),
          "special",
        )}
        <h4>
          {t("Periods active during this time", "இந்த நேரத்தில் உள்ள தோஷ காலங்கள்")}
        </h4>
        {n.block.map((label, i) =>
          line(
            label,
            ({ s }) => (s[10] & (1 << i) ? yes : no),
            ({ s }) => assess(!(s[10] & (1 << i))),
            "block" + i,
          ),
        )}
      </>
    );
  }
  function card(row: Match) {
    const d = row.day,
      star = row.times[0].parts[0][2],
      mo = row.times[0].parts[0][6],
      is = saved.some((x) => id(x) === id(row));
    return (
      <article key={id(row)} className="dayCard">
        <button className="cardMain" onClick={() => view(row)}>
          <span className="tile">
            <b>{d.date.slice(-2)}</b>
            {when(d.date, { month: "short" })}
          </span>
          <span className="summary">
            <strong>{when(d.date, { weekday: "long" })}</strong>
            <span>
              <Star size={15} />
              {option("star", star)}
              <i />
              {option("month", mo)}
            </span>
            {modal === "saved" &&
              row.ruleVersion !== ruleVersion(row.event) && (
                <small>
                  {t(
                    "Earlier rules · search again to verify",
                    "பழைய விதிகள் · மீண்டும் தேடவும்",
                  )}
                </small>
              )}
            {modal === "saved" && (
              <small>
                {row.city} · {title(row.event)}
              </small>
            )}
          </span>
          <span className="solar">
            <span>
              <Sunrise />
              {fmt(d.rise, row.zone)}
            </span>
            <span>
              <Sunset />
              {fmt(d.set, row.zone)}
            </span>
          </span>
        </button>
        <button
          className={"save " + (is ? "on" : "")}
          aria-label={
            is ? t("Remove saved date", "நீக்கு") : t("Save date", "சேமி")
          }
          aria-pressed={is}
          onClick={() => save(row)}
        >
          <Bookmark size={21} fill={is ? "currentColor" : "none"} />
        </button>
        <button className="timeRow" onClick={() => view(row)}>
          <span className="times">
            {row.times.slice(0, 3).map((w) => (
              <span key={w.start}>
                <Clock3 size={15} />
                {spanText(w, row.zone)}
              </span>
            ))}
            {row.times.length > 3 && <em>+{row.times.length - 3}</em>}
          </span>
          <ChevronRight size={19} />
        </button>
      </article>
    );
  }
  const rangeValid = temp.from <= temp.to;
  const bird = birdFor(f);
  const all = () => {
    mob(false);
    close();
  };
  return (
    <>
      <title>{ta ? branding.ta.title : branding.en.title}</title>
      <header>
        <div className="wrap nav">
          <div className="brand">
            <Mark />
            {ta ? branding.ta.name : branding.en.name}
          </div>
          <blockquote className="kural" lang="ta">
            <div>
              <span>பருவத்தோ டொட்ட ஒழுகல் திருவினைத்</span>
              <span>
                தீராமை ஆர்க்குங் கயிறு <cite>— வள்ளுவம் 482</cite>
              </span>
            </div>
          </blockquote>
          <div className="tools">
            <button
              onClick={() => {
                lang(!ta);
                localStorage.setItem("lang", ta ? "en" : "ta");
              }}
            >
              <Languages size={19} />
              {ta ? "English" : "தமிழ்"}
            </button>
            <i />
            <button onClick={() => M("saved")}>
              <Bookmark size={19} />
              {t("Saved", "சேமிப்பு")}
              {saved.length > 0 && <b>{saved.length}</b>}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <Scene />
          <div className="copy">
            <div className="eyebrow">
              <Sparkles size={16} />
              {t("Tamil Panchangam", "தமிழ் பஞ்சாங்கம்")} <i />
              2027
            </div>
            <h1>{t("Find auspicious times", "நல்ல நேரம் தேடுங்கள்")}</h1>
            <p>
              {t(
                "Plan your special occasions with the Tamil Panchangam.",
                "உங்கள் சுப நிகழ்வுகளுக்கான நல்ல நேரத்தை அறியுங்கள்.",
              )}
            </p>
          </div>
        </section>
        <div className="finder">
          {[
            [
              CalendarDays,
              "range",
              t("Date range", "தேதிகள்"),
              short(draft.from, draft.to),
            ],
            [MapPin, "place", t("Location", "இடம்"), draft.city[0]],
            [
              Flower2,
              "event",
              t("Occasion", "நிகழ்வு"),
              draft.reason || title(draft.event),
            ],
          ].map(([Icon, k, label, v]: any) => (
            <button className="field" key={k} onClick={() => open(k)}>
              <Icon />
              <span>
                <small>{label}</small>
                <b>{v}</b>
              </span>
              <ChevronDown size={16} />
            </button>
          ))}
          <Button
            className="searchBtn"
            disabled={busy}
            onClick={() => {
              if (draft.event !== query.event || pendingEvent) {
                const selected = pendingEvent
                  ? eventSelection(r, draft.event, f)
                  : {};
                patch({
                  selected,
                  omit: {},
                  prefer: {},
                  quarter: pendingEvent && draft.event === 1,
                  second: draft.event === 2 ? remembered?.second || 0 : 0,
                });
                auto(false);
                setPending(false);
              }
              setMode(0);
              Q({ ...draft });
              setTimeout(
                () =>
                  results.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  }),
                90,
              );
            }}
          >
            <Search size={19} />
            {t("Find times", "தேடுங்கள்")}
          </Button>
        </div>
        <div className="bodyGrid" ref={results}>
          <aside>{filters()}</aside>
          <div className="results">
            <div className="resHead">
              <div>
                <h2>
                  {mode === 3
                    ? modes[3]
                    : mode === 1
                      ? t("General Subha Muhurtham", "பொது சுப முகூர்த்தம்")
                      : mode === 2
                        ? t("Event-specific Muhurtham", "நிகழ்வு முகூர்த்தம்")
                        : f.subha
                          ? t("Auspicious dates", "சுப தினங்கள்")
                          : t("Matching dates", "பொருந்தும் நாட்கள்")}{" "}
                  {!busy && !error && (
                    <span>{mode === 3 ? yogamDays.length : list.length}</span>
                  )}
                </h2>
                <p>
                  {query.city[0]} · {short(query.from, query.to)} ·{" "}
                  {mode === 1 || mode === 3
                    ? title(0)
                    : query.reason || title(query.event)}
                </p>
                <button className="calcChoice" onClick={() => M("info")}>
                  {methodName(f.method)} <ChevronDown size={14} />
                </button>
              </div>
              <div className="acts">
                <button
                  className="mobileBtn"
                  onClick={() => {
                    mob(true);
                    M("filters");
                  }}
                >
                  <SlidersHorizontal size={17} />
                  {t("Filters", "வடிகட்டி")} ({filterCount})
                </button>
                <button
                  hidden={mode === 3}
                  className="sort"
                  onClick={() => sortBy(!sort)}
                >
                  <ArrowUpDown size={16} />
                  {sort
                    ? t("Longest first", "நீண்ட நேரம்")
                    : Object.keys(f.selected).some(
                          (k) => f.prefer?.[k] && f.selected[k].length,
                        )
                      ? t("Best match", "சிறந்த பொருத்தம்")
                      : t("Earliest first", "தேதி வரிசை")}
                </button>
              </div>
            </div>
            {r && !busy && !error && (
              <div className="classBar">
                <div className="views">
                  {modes.map((label, j) => (
                    <button
                      key={j}
                      aria-pressed={mode === j}
                      onClick={() => {
                        if (j === 2 && !query.event) {
                          open("compareEvent");
                          return;
                        }
                        setMode(j);
                        C(8);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {mode !== 0 && (
                  <p>
                    {mode === 1
                      ? t(
                          "General rules use your hours, minimum duration and excluded periods. Personal filters stay in My search.",
                          "பொது விதிகள், நேர வரம்பு, குறைந்தபட்ச நேரம் மற்றும் விலக்குகள் மட்டும்.",
                        )
                      : mode === 2
                        ? t(
                            "Adds event stars, months and marriage Pada checks where applicable. Personal filters stay in My search.",
                            "நிகழ்வின் நட்சத்திரம், மாதம் மற்றும் திருமணப் பாத விதிகள் பொருந்தும்.",
                          )
                        : t(
                            "Sunrise to next sunrise (+1). These combinations are independent of search filters and do not guarantee a suitable event time.",
                            "உதயம் முதல் அடுத்த உதயம் வரை (+1). சிறப்பு யோகங்கள் மட்டும் நிகழ்வுக்கு உகந்த நேரத்தை உறுதி செய்யாது.",
                          )}
                  </p>
                )}
                <button
                  className="whyDate"
                  onClick={() =>
                    inspect(
                      days
                        .slice(1)
                        .find((d) => !rows.some((x) => x.day.date === d.date))
                        ?.date || query.from,
                    )
                  }
                >
                  <Search size={15} />
                  {t(
                    "Why was this date excluded?",
                    "இந்தத் தேதி ஏன் விலக்கப்பட்டது?",
                  )}
                </button>
              </div>
            )}
            {query.event === VEHICLE &&
              (mode === 0 || mode === 2) &&
              !busy &&
              !error && (
                <p className="vehiclePolicy">
                  {t(
                    "Vehicle purchases always use Monday, Wednesday, Thursday or Friday, favourable Gowri and Mercury, Jupiter, Venus or waxing Moon Horai.",
                    "வாகனம் வாங்குதல் · திங்கள், புதன், வியாழன், வெள்ளி மட்டும். நல்ல கௌரியும் புதன், குரு, சுக்கிரன் அல்லது வளர்பிறை சந்திர ஓரையும் அவசியம்.",
                  )}
                </p>
              )}
            {missing > 0 && !busy && (
              <p className="note">
                {missing}{" "}
                {t(
                  "dates lack a complete solar cycle.",
                  "நாட்களில் சூரிய தகவல் இல்லை.",
                )}
              </p>
            )}
            {mode === 3 && !busy && !error ? (
              <>
                {!yogamDays.length && (
                  <p>
                    {t(
                      "No special Yogams in this range.",
                      "இந்தக் காலத்தில் சிறப்பு யோகங்கள் இல்லை.",
                    )}
                  </p>
                )}
                {yogamDays.slice(0, count).map(({ day, periods }) => (
                  <button
                    key={day.date}
                    className="yogamCard"
                    onClick={() => inspect(day.date)}
                  >
                    <strong>{when(day.date, { dateStyle: "full" })} ›</strong>
                    {periods.map((x) => (
                      <span key={x.kind + "-" + x.start}>
                        {yogamNames[x.kind][+ta]}
                        <b>
                          {[x.start, x.end]
                            .map(
                              (u) =>
                                fmt(u, query.city[3]) +
                                (new Date((u + day.spans.at(-1)![14]) * 1000)
                                  .toISOString()
                                  .slice(0, 10) > day.date
                                  ? " +1"
                                  : ""),
                            )
                            .join(" – ")}
                        </b>
                      </span>
                    ))}
                  </button>
                ))}
                {count < yogamDays.length && (
                  <Button
                    className="more"
                    variant="outline"
                    onClick={() => C(count + 12)}
                  >
                    {t("Show more dates", "மேலும் நாட்கள்")}
                  </Button>
                )}
              </>
            ) : mode === 0 && f.selected.pak?.length > 0 && bird < 0 ? (
              <div className="empty">
                <Button onClick={() => choose("pak")}>
                  {t("Choose your Pakshi", "பட்சி தேர்வு")}
                </Button>
              </div>
            ) : busy ? (
              <div className="empty">
                {t("Calculating local times…", "கணக்கிடுகிறது…")}
              </div>
            ) : error ? (
              <div className="empty">
                <p>
                  {t(
                    "Calendar unavailable. Check the local Java server.",
                    "சேவையகம் கிடைக்கவில்லை.",
                  )}
                </p>
                <Button onClick={() => R(retry + 1)}>
                  {t("Retry", "மீண்டும்")}
                </Button>
              </div>
            ) : !list.length ? (
              <div className="empty">
                <CalendarRange />
                <h3>{t("No matching times", "பொருத்தம் இல்லை")}</h3>
                <p>
                  {t("Review these filters", "வடிகட்டிகளை மாற்றவும்")} ·{" "}
                  {Object.keys(failures)
                    .map((k) => labels[k])
                    .join(", ")}
                </p>
                <Button
                  onClick={() => {
                    setMode(0);
                    F({ ...defaults, method: f.method });
                  }}
                >
                  {t("Reset filters", "மீட்டமை")}
                </Button>
              </div>
            ) : (
              <>
                {list.slice(0, count).map(card)}
                {count < list.length && (
                  <Button
                    variant="outline"
                    className="more"
                    onClick={() => C(count + 12)}
                  >
                    {t("Show more dates", "மேலும் நாட்கள்")}
                    <ChevronDown size={16} />
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
        <footer>
          <button onClick={() => M("info")}>
            {t("Calculation notes & sources", "கணக்கீட்டு விவரங்கள்")}
          </button>
          <span>
            {t("Local times", "உள்ளூர் நேரம்")} · {query.city[3]}
          </span>
        </footer>
      </main>
      {modal === "inspect" && (
        <Popup title={t("Check a date", "தேதி விவரம்")} close={close}>
          <Inspector
            ta={ta}
            initial={checkDate}
            days={days}
            city={query.city}
            event={query.event}
            f={f}
            r={r}
            labels={labels}
            method={methodName(f.method)}
            startMode={mode}
          />
        </Popup>
      )}
      {modal === "filters" && (
        <Popup title={t("Refine dates", "வடிகட்டிகள்")} close={all}>
          {filters()}
          <Button className="wide" onClick={all}>
            {t("Show dates", "நாட்கள்")} ({rows.length})
          </Button>
        </Popup>
      )}
      {modal === "range" && (
        <Popup
          title={t("Select date range", "தேதிகளைத் தேர்ந்தெடுக்கவும்")}
          close={close}
        >
          <div className="chips">
            {[1, 3, 12].map((m) => (
              <button
                key={m}
                onClick={() => {
                  anchorSet("");
                  const first = m === 12 ? 0 : month;
                  monthSet(first);
                  T({
                    ...temp,
                    from: iso(first, 1),
                    to: iso(Math.min(12, first + m), 0),
                  });
                }}
              >
                {m === 1
                  ? t("This month", "இந்த மாதம்")
                  : m === 3
                    ? t("3 months", "3 மாதங்கள்")
                    : t("Full year", "முழு ஆண்டு")}
              </button>
            ))}
          </div>
          <div className="calTitle">
            <button
              aria-label="Previous month"
              disabled={!month}
              onClick={() => monthSet(month - 1)}
            >
              <ChevronLeft />
            </button>
            <select
              aria-label="Month"
              value={month}
              onChange={(e) => monthSet(+e.target.value)}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {when(iso(i, 1), { month: "long", year: "numeric" })}
                </option>
              ))}
            </select>
            <button
              aria-label="Next month"
              disabled={month === 11}
              onClick={() => monthSet(month + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="cal">
            {n.day.map((a) => (
              <small key={a}>{a.slice(0, ta ? 3 : 2)}</small>
            ))}
            {Array.from({ length: date(iso(month, 1)).getDay() }, (_, i) => (
              <i key={i} />
            ))}
            {Array.from(
              { length: new Date(2027, month + 1, 0).getDate() },
              (_, i) => {
                const d = iso(month, i + 1);
                return (
                  <button
                    key={d}
                    className={
                      d === temp.from || d === temp.to
                        ? "chosen"
                        : d > temp.from && d < temp.to
                          ? "within"
                          : ""
                    }
                    onClick={() => {
                      if (!anchor) {
                        T({ ...temp, from: d, to: d });
                        anchorSet(d);
                      } else {
                        const [from, to] = [d, anchor].sort();
                        T({ ...temp, from, to });
                        anchorSet("");
                      }
                    }}
                  >
                    {i + 1}
                  </button>
                );
              },
            )}
          </div>
          <p>
            {anchor
              ? t(
                  "Apply for one day or choose an end date.",
                  "ஒரு நாள் அல்லது முடிவு தேதியை தேர்வு செய்யவும்.",
                )
              : short(temp.from, temp.to)}
          </p>
          <Button
            className="wide"
            disabled={!rangeValid}
            onClick={() => {
              D(temp);
              close();
            }}
          >
            {t("Apply dates", "உறுதி செய்")}
          </Button>
        </Popup>
      )}
      {modal === "place" && (
        <Popup title={t("Event location", "நிகழ்விடம்")} close={close}>
          {!custom ? (
            <>
              <input
                type="search"
                placeholder={t("Search cities", "நகரம் தேடு")}
                value={search}
                onChange={(e) => U(e.target.value)}
              />
              <button
                className="locLink"
                onClick={() => {
                  K(true);
                  T({
                    ...temp,
                    city: [
                      "",
                      0,
                      0,
                      Intl.DateTimeFormat().resolvedOptions().timeZone,
                    ],
                  });
                }}
              >
                <Globe2 size={17} />
                {t("Enter coordinates & time zone", "அட்சரேகை மற்றும் நேர மண்டலம்")}
              </button>
              <div className="locList">
                {cities
                  .filter((a) =>
                    a[0].toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((city) => (
                    <button
                      className="pick"
                      key={city[0]}
                      onClick={() => {
                        D({ ...draft, city });
                        close();
                      }}
                    >
                      {city[0]}
                      {city[0] === draft.city[0] && <Check size={17} />}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                D(temp);
                close();
              }}
            >
              {[
                t("Place name", "பெயர்"),
                t("Latitude", "அட்சரேகை"),
                t("Longitude", "தீர்க்கரேகை"),
              ].map((a, i) => (
                <label key={i}>
                  {a}
                  <input
                    type={i ? "number" : "text"}
                    min={i === 1 ? -90 : -180}
                    max={i === 1 ? 90 : 180}
                    step="any"
                    required
                    defaultValue={i ? "" : ""}
                    onChange={(e) => {
                      const city = structuredClone(temp.city);
                      city[i] = i ? +e.target.value : e.target.value;
                      T({ ...temp, city });
                    }}
                  />
                </label>
              ))}
              <label>
                {t("Time zone", "நேர மண்டலம்")}
                <select
                  value={temp.city[3]}
                  onChange={(e) =>
                    T({
                      ...temp,
                      city: [
                        temp.city[0],
                        temp.city[1],
                        temp.city[2],
                        e.target.value,
                      ],
                    })
                  }
                >
                  {config?.zones.map((z: string) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
              <Button className="wide">{t("Use location", "தேர்வு")}</Button>
            </form>
          )}
        </Popup>
      )}
      {(modal === "event" || modal === "compareEvent") && (
        <Popup title={t("Choose an occasion", "நிகழ்வு தேர்வு")} close={close}>
          <div className="occasions">
            {r?.events
              .filter((e: any) => modal !== "compareEvent" || e.id !== 0)
              .map((e: any) => (
                <button
                  key={e.id}
                  className={temp.event === e.id ? "active" : ""}
                  onClick={() => T({ ...temp, event: e.id, reason: "" })}
                >
                  {title(e.id)}
                </button>
              ))}
          </div>
          {temp.event === 13 && (
            <input
              maxLength={60}
              placeholder={t("Describe your occasion", "நிகழ்வு விவரம்")}
              value={temp.reason}
              onChange={(e) => T({ ...temp, reason: e.target.value })}
            />
          )}
          <div
            className="eventApply"
            style={modal === "compareEvent" ? { display: "none" } : undefined}
          >
            <Toggle
              label={t("Include suggested filters", "பரிந்துரைகளைச் சேர்")}
              on={applyEvent}
              change={() => auto(!applyEvent)}
            />
          </div>
          {applyEvent && modal !== "compareEvent" && (
            <p>
              {Object.entries(eventSelection(r, temp.event, f))
                .map(([k, v]) => labels[k] + " (" + v.length + ")")
                .join(" · ") ||
                t(
                  "Shared checks already apply.",
                  "பொது விதிகள் ஏற்கனவே பொருந்தும்.",
                )}
            </p>
          )}
          <p>
            {t(
              "Changing occasion resets event filters. Review suggested stars, Horai and more under Panchangam.",
              "நிகழ்வு மாறினால் பரிந்துரைகள் மாறும். பஞ்சாங்கத்தில் தேர்வு செய்யவும்.",
            )}
          </p>
          <Button
            className="wide"
            disabled={modal === "compareEvent" && !temp.event}
            onClick={() => {
              D(temp);
              if (modal === "compareEvent") {
                patch({
                  selected: {},
                  omit: {},
                  prefer: {},
                  quarter: false,
                  second: temp.event === 2 ? remembered?.second || 0 : 0,
                });
                setPending(false);
                auto(false);
                Q({ ...temp });
                setMode(2);
                close();
                return;
              }
              setPending(applyEvent);
              close();
            }}
          >
            {t("Apply occasion", "தேர்வு")}
          </Button>
        </Popup>
      )}
      {modal === "options" && (
        <Popup title={labels[key]} close={() => M(mobile ? "filters" : "")}>
          {key === "rasi" && (
            <p>
              {t(
                "Approximate Lahiri ascendant in both modes. Unavailable beyond 66° latitude.",
                "இரு முறைகளிலும் தோராயமான லாஹிரி லக்னம். 66°க்கு மேல் கிடைக்காது.",
              )}
            </p>
          )}
          {key === "pak" && (
            <>
              <p>
                {t(
                  "Nithra’s fixed 6 AM schedule, in local clock time. Choose your bird or enter your birth star and phase.",
                  "நித்ரா காலை 6 மணி அட்டவணை. பட்சி அல்லது நட்சத்திரம் மற்றும் பிறை தேர்வு செய்யவும்.",
                )}
              </p>
              <label>
                {t("Birth bird", "பிறப்பு பட்சி")}
                <select
                  value={f.bird}
                  onChange={(e) => patch({ bird: +e.target.value })}
                >
                  <option value={-1}>
                    {t("From birth details", "பிறப்பு விவரம்")}
                  </option>
                  {n.bird.map((b, i) => (
                    <option value={i} key={i}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              {f.bird === -1 && birth}
              <p>
                {bird >= 0
                  ? n.bird[bird]
                  : t("Birth information required", "விவரம் தேவை")}
              </p>
            </>
          )}
          <div className="segments">
            <button
              className={!omit && !prefer ? "active" : ""}
              onClick={() => {
                O(false);
                preferSet(false);
              }}
            >
              {t("Include only", "சேர்க்க")}
            </button>
            <button
              className={omit ? "active" : ""}
              onClick={() => {
                O(true);
                preferSet(false);
              }}
            >
              {t("Exclude", "விலக்கு")}
            </button>
            <button
              className={prefer ? "active" : ""}
              onClick={() => {
                O(false);
                preferSet(true);
              }}
            >
              {t("Prefer", "முன்னுரிமை")}
            </button>
          </div>
          {prefer && (
            <p>
              {t(
                "Ranks dates by matching minutes without removing other times.",
                "பொருந்தும் நிமிடங்களின் அடிப்படையில் வரிசைப்படுத்தும்.",
              )}
            </p>
          )}
          {rec[key]?.length > 0 ? (
            <>
              <p>
                <Sparkles size={16} />
                {title(query.event)} · {t("Suggested", "பரிந்துரை")}
              </p>
              <div className="chips">
                <button
                  onClick={() => {
                    P(rec[key]);
                    O(false);
                  }}
                >
                  {t("Use suggestions", "பரிந்துரை பயன்படுத்து")}
                </button>
                <button onClick={() => P([])}>{t("Clear", "அழி")}</button>
              </div>
            </>
          ) : (
            <p>
              {t(
                "No specific recommendation. Select any values.",
                "தனிப்பட்ட பரிந்துரை இல்லை.",
              )}
            </p>
          )}
          {key === "hora" && (
            <>
              <p>
                {t(
                  "Subha Horai include Mercury, Jupiter, Venus and the waxing Moon. The waning Moon restriction applies only to Moon Horai.",
                  "புதன், குரு, சுக்கிரன், வளர்பிறை சந்திரன் சுப ஓரைகள். தேய்பிறையில் சந்திர ஓரை மட்டுமே இந்தப் பிறை விதியால் விலக்கப்படும்.",
                )}
              </p>
              {!!r.events[query.event].preferredHora.length && (
                <p>
                  {t(
                    "Event preferences, not exclusions",
                    "நிகழ்வு விருப்பங்கள் மட்டும்",
                  )}{" "}
                  ·{" "}
                  {r.events[query.event].preferredHora
                    .map(
                      (id: number) =>
                        option("hora", id) +
                        (id === 1 ? " (" + n.phase[0] + ")" : ""),
                    )
                    .join(", ")}
                </p>
              )}
              {query.event === VEHICLE && (
                <div className="links">
                  <a
                    href={r.sources.vehicleHora}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Jupiter & Venus", "குரு, சுக்கிரன்")}
                  </a>
                  <a href={r.sources.mercury} target="_blank" rel="noreferrer">
                    {t("Mercury for vehicles", "வாகனத்துக்கு புதன்")}
                  </a>
                </div>
              )}
            </>
          )}
          {key === "tamil" && (
            <p>
              {t(
                "Subha requires Amirtha or Siddha, using the weekday and star. The published star and yoga transition times may differ.",
                "சுப நேரத்திற்கு கிழமை, நட்சத்திரத்தின் அடிப்படையில் அமிர்தம் அல்லது சித்தம் தேவை.",
              )}
            </p>
          )}
          {key === "gow" && (
            <p>
              {t(
                "Subha excludes Rogam, Soram and Visham. Eight daylight and eight night periods follow the local sun.",
                "சுப நேரத்தில் ரோகம், சோரம், விஷம் விலக்கப்படும். உள்ளூர் உதயம், அஸ்தமனம் அடிப்படையில் பகல் மற்றும் இரவு தலா எட்டு பகுதிகள்.",
              )}
            </p>
          )}
          <div className="chips opts">
            {n[key].map((a, i) => {
              const value = i + (zero.includes(key) ? 0 : 1);
              return (
                <button
                  key={a}
                  disabled={
                    checksWeekday(query.event, f) &&
                    ["hora", "gow"].includes(key) &&
                    !rec[key].includes(value) &&
                    !picked.includes(value)
                  }
                  aria-pressed={picked.includes(value)}
                  className={picked.includes(value) ? "active" : ""}
                  onClick={() =>
                    P(
                      picked.includes(value)
                        ? picked.filter((x) => x !== value)
                        : [...picked, value],
                    )
                  }
                >
                  {rec[key]?.includes(value) && (
                    <Star size={13} fill="#f4bb62" color="#aa6916" />
                  )}
                  {a}
                </button>
              );
            })}
          </div>
          <p>
            {t(
              "Gold stars mark suggestions. Selections intersect with enabled filters.",
              "தங்க நட்சத்திரம் பரிந்துரையைக் குறிக்கிறது.",
            )}{" "}
            <a
              href={
                r.sources[
                  (
                    {
                      month: "months",
                      kar: "B",
                      hora: "horaTamil",
                      yoga: "D",
                      tamil: "A",
                      gow: "gowri",
                    } as Record<string, string>
                  )[key] || r.events[query.event].source
                ]
              }
              target="_blank"
              rel="noreferrer"
            >
              {t("Reference", "ஆதாரம்")}
            </a>
          </p>
          <Button
            className="wide"
            disabled={key === "pak" && picked.length > 0 && bird < 0}
            onClick={() => {
              patch({
                selected: { ...f.selected, [key]: picked },
                prefer: { ...f.prefer, [key]: prefer },
                omit: { ...f.omit, [key]: omit },
              });
              M(mobile ? "filters" : "");
            }}
          >
            {t("Apply filter", "உறுதி செய்")}
          </Button>
        </Popup>
      )}
      {modal === "saved" && (
        <Popup title={t("Saved dates", "சேமித்த நாட்கள்")} close={close}>
          <p>{t("Saved on this device.", "இந்த சாதனத்தில் சேமிக்கப்பட்டது.")}</p>
          {!saved.length ? (
            <div className="empty">
              <Bookmark />
              {t(
                "Tap the bookmark on a date to save it here.",
                "நாட்களை இங்கே சேமிக்கலாம்.",
              )}
            </div>
          ) : (
            saved.map(card)
          )}
        </Popup>
      )}
      {modal === "info" && (
        <Popup
          title={t("Calculation method", "கணித முறை")}
          close={() => M(mobile ? "filters" : "")}
        >
          <div className="segments">
            {["drik", "vakya"].map((m) => (
              <button
                key={m}
                className={m === f.method ? "active" : ""}
                onClick={() => {
                  patch({ method: m });
                  M(mobile ? "filters" : "");
                }}
              >
                {methodName(m)}
                {m === f.method ? " ✓" : ""}
              </button>
            ))}
          </div>
          <p>
            {t(
              "Thirukanitham uses Astronomy Engine and an approximate Lahiri offset. Vakya uses reconstructed Vākyakaraṇa tables and lunar corrections, awaiting comparison with a printed 2027 edition. Both use the local geometric solar centre for sunrise and sunset.",
              "திருக்கணிதம் லாஹிரி அயனாம்சத்தைப் பயன்படுத்துகிறது. வாக்கியக் கணக்கை 2027 அச்சுப் பதிப்புடன் ஒப்பிட வேண்டும். இரண்டிலும் சூரிய மைய உதயம்.",
            )}
          </p>
          <p>
            {t(
              "Subha and vehicle searches require favourable Gowri and Mercury, Jupiter, Venus or waxing Moon Horai. Vehicle purchases always exclude Sunday, Tuesday and Saturday. Subha Muhurtham excludes Tuesdays and Saturdays for every occasion. Both the civil date and the sunrise-based weekday must be eligible. It also checks Tithi, Nama Yoga, Tamil Yoga and Karana. Add Nakshatra and month suggestions in Panchangam. Lagna can be filtered separately. Combustion and full ritual checks are not included.",
              "சுப நேரத்திற்கும் வாகனம் வாங்கவும் நல்ல கௌரி மற்றும் புதன், குரு, சுக்கிரன் அல்லது வளர்பிறை சந்திர ஓரை அவசியம். வாகனம் வாங்க ஞாயிறு, செவ்வாய், சனி விலக்கப்படும். சுப முகூர்த்தத்தில் செவ்வாய், சனி விலக்கப்படும். நாள்காட்டிக் கிழமையும் சூரிய உதயத்தின் அடிப்படையிலான கிழமையும் பொருந்த வேண்டும். திதி, நாமயோகம், தமிழ் யோகம், கரணமும் சரிபார்க்கப்படும். நட்சத்திரம், மாதம் தனியே தேர்வு செய்யவும். லக்னம் தனியே தேர்வு செய்யவும். அஸ்தமனம் கணக்கிடப்படவில்லை.",
            )}
          </p>
          {r && (
            <>
              <p>
                {t("Preferred days", "நாட்கள்")} ·{" "}
                {rec.day.map((i) => n.day[i]).join(", ") || "—"}
                <br />
                {labels.tithi} ·{" "}
                {rec.tithi.map((i) => option("tithi", i)).join(", ") ||
                  t("Avoid Rikta and new moon", "ரிக்தை, அமாவாசை தவிர்க்கவும்")}
              </p>
              <p>
                {t(
                  "The Panchangam day begins at sunrise. Results are grouped by civil date. Times are rounded inward to complete minutes. Confirm ceremonies with your family tradition.",
                  "சூரிய உதயத்தில் பஞ்சாங்க நாள் தொடங்குகிறது. நேரங்கள் முழு நிமிடங்களாகக் காட்டப்படும்.",
                )}
              </p>
              <p>
                {t(
                  "Horai, Gowri and Tamil Yoga are checked separately. Event-specific adds stars, months and marriage Pada checks. Select preferred Lagna or Karana separately to narrow the results.",
                  "ஓரை, கௌரி, தமிழ் யோகம் தனித்தனியே கணக்கிடப்படும். நிகழ்வுக்கான நட்சத்திரம், மாதம், திருமணப் பாத விதிகள் சேரும். விருப்ப லக்னம், கரணத்தைத் தனியே தேர்ந்தெடுக்கலாம்.",
                )}
              </p>
              <div className="links">
                {[
                  r.events[query.event].source,
                  "horaTamil",
                  "A",
                  "Y",
                  "B",
                  "gowri",
                  "varjyam",
                  "vakya",
                ].map((a, i) => (
                  <a
                    key={i}
                    href={r.sources[a]}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {
                      [
                        title(query.event),
                        labels.hora,
                        labels.tamil,
                        labels.yoga,
                        labels.kar,
                        labels.gow,
                        n.block[4],
                        "Vākyakaraṇa",
                      ][i]
                    }
                  </a>
                ))}
              </div>
            </>
          )}
        </Popup>
      )}
      {modal === "details" && detail && r && (
        <Popup
          title={when(detail.day.date, { dateStyle: "full" })}
          close={close}
        >
          <p>
            {detail.city} · {detail.zone} · {title(detail.event)} ·{" "}
            {methodName(detail.settings.method)}
          </p>
          {days.includes(detail.day) && (
            <button
              className="whyDate"
              onClick={() => inspect(detail.day.date)}
            >
              {t("Compare rules and Yogams", "விதிகள் மற்றும் யோகங்களை ஒப்பிடுக")}{" "}
              <ChevronRight size={15} />
            </button>
          )}
          <div className="sunGrid">
            {[
              t("Previous sunrise", "முந்தைய உதயம்"),
              t("Sunrise", "உதயம்"),
              t("Sunset", "அஸ்தமனம்"),
              t("Next sunrise", "அடுத்த உதயம்"),
            ].map((x, i) => (
              <div key={x}>
                <small>{x}</small>
                <strong>
                  {fmt(
                    [
                      detail.day.previous,
                      detail.day.rise,
                      detail.day.set,
                      detail.day.next,
                    ][i],
                    detail.zone,
                  )}
                </strong>
              </div>
            ))}
          </div>
          {detail.day.rise > 0 && detail.day.previous > 0 && (
            <p>
              {t("Sunrise change", "உதய மாற்றம்")} ·{" "}
              {delta(detail.day, detail.zone)} {t("min", "நிமி")}
              <br />
              {t("Day / night", "பகல் / இரவு")} ·{" "}
              {duration(detail.day.set - detail.day.rise)} /{" "}
              {duration(detail.day.next - detail.day.set)}
            </p>
          )}
          {detail.times.some((x) => x.start < detail.day.rise) && (
            <p>
              {t(
                "Before sunrise the previous Panchangam weekday applies. Weekday preferences use the civil date.",
                "உதயத்திற்கு முன் முந்தைய பஞ்சாங்கக் கிழமை பொருந்தும்.",
              )}
            </p>
          )}
          <div className="explain">
            <b>
              {detail.ruleVersion === ruleVersion(detail.event)
                ? t("Why this date matches", "தேர்வுக்கான காரணம்")
                : t(
                    "Saved under earlier rules. Search again before using this time.",
                    "பழைய விதிகளில் சேமித்தது. மீண்டும் தேடவும்.",
                  )}
            </b>
            <p>
              {[
                checksWeekday(detail.event, detail.settings) &&
                detail.ruleVersion === ruleVersion(detail.event)
                  ? t("Favourable Horai and Gowri", "நல்ல ஓரை மற்றும் கௌரி")
                  : "",
                detail.settings.subha
                  ? t("Subha Muhurtham", "சுப முகூர்த்தம்")
                  : "",
                ...Object.entries(detail.settings.selected)
                  .filter(([k, a]) => a.length && !detail.settings.prefer?.[k])
                  .map(
                    ([k, a]) =>
                      labels[k] + (detail.settings.omit[k] ? " (−)" : ""),
                  ),
                detail.settings.personal ? labels.personal : "",
                detail.settings.chandra ? labels.chandra : "",
                detail.settings.ashtama
                  ? t("Chandrashtamam excluded", "சந்திராஷ்டமம் விலக்கு")
                  : "",
                detail.settings.min + " " + t("min minimum", "நிமிடங்கள்"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <h3>{t("Matching times", "பொருந்தும் நேரங்கள்")}</h3>
          {detail.times.map((w) => (
            <details key={w.start}>
              <summary>
                {spanText(w, detail.zone)} ·{" "}
                {Math.floor(w.end / 60) - Math.ceil(w.start / 60)}{" "}
                {t("min", "நிமி")}
              </summary>
              {windowDetails(detail, w)}
            </details>
          ))}
          <h3>{t("Periods to review", "தவிர்க்கும் நேரங்கள்")}</h3>
          {n.block.map((x, i) => {
            const periods: number[][] = [];
            for (const s of detail.day.spans)
              if (s[10] & (1 << i)) {
                const prev = periods.at(-1);
                if (prev && prev[1] === s[0]) prev[1] = s[1];
                else periods.push(s.slice(0, 2));
              }
            return (
              <div className="line" key={x}>
                <span>
                  {x}
                  {!!(detail.settings.block & (1 << i)) && " ✓"}
                </span>
                <b>
                  {periods
                    .map((a) => a.map((v) => fmt(v, detail.zone)).join(" – "))
                    .join(", ") || "—"}
                </b>
              </div>
            );
          })}
          <p>
            {t(
              "✓ Excluded from results. Periods run from sunrise to next sunrise.",
              "✓ விலக்கப்பட்டது. உதயம் முதல் அடுத்த உதயம் வரை.",
            )}
          </p>
          <Button className="wide" onClick={() => save(detail)}>
            <Bookmark size={18} />
            {saved.some((x) => id(x) === id(detail))
              ? t("Remove from saved", "நீக்கு")
              : t("Save date", "சேமி")}
          </Button>
        </Popup>
      )}
    </>
  );
}
function iso(m: number, d: number) {
  return new Date(Date.UTC(2027, m, d)).toISOString().slice(0, 10);
}
function duration(seconds: number) {
  const mins = Math.round(seconds / 60);
  return Math.floor(mins / 60) + "h " + (mins % 60) + "m";
}
function delta(d: Day, z: string) {
  const local = (s: number) => {
    const [h, m] = new Date(s * 1000)
      .toLocaleTimeString("en-GB", {
        timeZone: z,
        hour: "2-digit",
        minute: "2-digit",
      })
      .split(":")
      .map(Number);
    return h * 60 + m;
  };
  const n = local(d.rise) - local(d.previous);
  return (n > 0 ? "+" : "") + n;
}
