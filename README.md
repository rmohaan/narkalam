# Muhurtham (நற்காலம்) · Tamil Panchangam 2027

**நற்காலம்** — 2027 ஆம் ஆண்டில் உங்கள் சுப நிகழ்வுகளுக்கான நல்ல நேரத்தைத் தமிழிலும் ஆங்கிலத்திலும் தேடிச் சேமிக்கலாம்.

> பருவத்தோ டொட்ட ஒழுகல் திருவினைத்<br>
> தீராமை ஆர்க்குங் கயிறு — வள்ளுவம் 482

## Build from GitHub

Use Java 21+, Maven, Node 22.13+ or 24 and npm. Run `./build.sh` once after cloning. It installs the locked dependencies and generates the local almanac from `data/rules.json` if missing. The server calculates both Chennai calendars on first launch. The packaged ZIP already includes the JAR and data.

## Open the app

On macOS, double-click **Start Muhurtham.command** in the extracted folder. Java 21 or newer is required. This starts a local server and opens [the planner](http://127.0.0.1:8097/). Press Control-C in the launcher terminal to stop it. If it is already running, the launcher opens the existing instance.

For manual startup, open a terminal in the project directory and run the following commands.

```sh
cd backend
java -jar target/planner-1.0.0.jar
```

Keep the writable data directory next to backend. The packaged Next.js export, local fonts and Spring Boot API run together. Neither PostgreSQL nor an internet connection is needed for searches. Reference links require internet access.

See the [event and source matrix](RULES.md) and [Tamil Yogam evidence by weekday and star](TAMIL-YOGAM.md) and the [2027 Tamil Nadu validation report](VALIDATION.md).

## Find a time

1. Choose a date or date range within 2027. One tap selects a single day. A second date sets the range. Use Full year for January through December.
2. Choose Chennai, Coimbatore, Madurai, Tiruchirappalli, Salem or Thanjavur. In Tamil, the same cities appear as சென்னை, கோயம்புத்தூர், மதுரை, திருச்சிராப்பள்ளி, சேலம் and தஞ்சாவூர். Search in either language, including கோவை, திருச்சி or தஞ்சை. The search and calendar API accept only those six locations in Tamil Nadu, using Indian Standard Time. Saved dates from other locations stay in browser storage and are hidden.
3. Choose an occasion or leave it open. Include suggested filters makes the listed recommendations mandatory. Select Find times. Tap the method under the result count to switch calendars.
4. Select Filters on small screens. Expand Panchangam for individual inclusion, exclusion and preference controls. A gold star marks a suggestion. Prefer ranks dates by accumulated matching minutes, with one contribution per preference. Longer matches can outrank shorter ones. Longest first overrides this ranking. Turning off Subha keeps the selected event’s required checks.
5. Open a date and change **Minimum duration** under **Why this date matches** (தேர்வுக்கான காரணம்). This updates the search filter and recalculates qualifying times. If no times remain, lower the minimum in the same popup. Changing this setting on a bookmark uses the current birth details and leaves the original snapshot untouched. Expand any time window to inspect the contributing values and transitions. Day cards summarize the first window. Bookmark a date to keep a snapshot in that browser. Choose தமிழ் to see நற்காலம் in the header and browser tab. Choose English to switch back to Muhurtham. Your browser remembers the selection.

**Privacy and access.** Only the local machine can access the server by default. The layout adapts to mobile and tablet browsers. To test on a separate device on a trusted private network, stop the default server and double-click **Start Wi-Fi.command**. It prints the address to open on your phone and iPad and retains localhost access on the Mac. Keep the Mac awake. Press Control-C to stop both listeners. If the Mac changes address, restart the Wi-Fi launcher. For a manual launch, add `--muhurtham.wifi=<private-IPv4-address>` to the JAR command. This exposes an unauthenticated HTTP server to that network. Avoid public networks and port forwarding. For a shared deployment add access controls, TLS, storage limits and request limits first.

## Birth star exclusions

Under Personal details, select a birth Nakshatra and optionally the birth Pada (1–4). The planner shows the excluded 22nd star and 88th quarter immediately. For unknown Padas, including previously saved profiles without a Pada, all four possible targets are excluded. These restrictions cannot be relaxed. Use the date inspector to see the specific blocked times and the details popup to preview changes without saving. See the [counting example](RULES.md#strict-exclusions-from-the-birth-star) and [backend rule inventory](RULE-INVENTORY.md).

## Compare dates and inspect exclusions

**My search** preserves your selected filters. Three comparison views help explain differences between a published Yogam and a suitable event time. Where a verified Drik calendar is available, the default search also requires overlapping time. Turn off the Drik filter to inspect local results independently. Each date shows the coverage available for its own city and occasion.

- **General** evaluates Subha Muhurtham for any occasion. When you select an occasion, the details popup uses that occasion for colours, explanations and references. A red value can appear because General does not enforce event-specific exclusions. New bookmarks preserve the selected occasion for ratings. Older General bookmarks have no recorded occasion. Run the search again to get event colours. It keeps the clock range, minimum duration, calculation method and enabled exclusion periods.
- **Event-specific** requires the selected event’s Subha rules and available event Nakshatra and Tamil month lists together. Marriage includes the Pada restriction. Both comparison searches keep your entered birth checks. The free-text Other occasion uses general rules.
- **Special Yogams** displays sunrise-to-sunrise occurrences independently of event eligibility and search filters. The engine checks [Sarvartha Siddhi](https://www.prokerala.com/astrology/sarvartha-siddhi-yoga.html), [Amrita Siddhi](https://panchangtime.com/yoga/amrit-siddhi-yoga), Guru Pushya on Thursday, Ravi Pushya on Sunday and [Ravi Yoga](https://panchangtime.com/yoga/ravi-yoga/2026/10) using the inclusive distance from the solar star to the lunar star. These five combinations do not override restrictions.

Select **Why was this date excluded?** and choose any 2027 date, even outside your search. Switch between the comparison rows to inspect the rules behind each result. Expand a rule to compare the allowed values with actual intervals. Partial means that the rule blocks some of the search window. The overlap list includes every simultaneous failure. Minimum duration applies after merging adjacent eligible intervals. Preferences only affect ranking.

The daily panel shows the sunrise-based Panchangam. The search uses local calendar dates. The +1 marker means the next calendar day. Times in the daily panel omit seconds while search results round inward. Use the dated links to compare the same city on each site. The planner runs offline and does not send birth data to either site.

## Days to avoid · தவிர்க்கும் நாட்கள்

Karinal (கரிநாள்) and Thaniya Naal (தனிய நாள்) are separate checkboxes, both enabled by default across all occasions. Each excludes the interval from local sunrise through the instant before the next sunrise, even with Subha off or mismatches enabled. Before sunrise the previous Tamil date applies. Disable a check to compare results. A listed date stays red in the time details. Green means that particular check passes. Open the date inspector to see the specific Tamil date and blocked hours. See [the month tables and differing traditions](RULES.md#tamil-solar-day-exclusions).

## How to interpret results

Under **Filters → Panchangam → Nama Yoga mode**, choose **Strict Tamil** (default) or **Classical exceptions**. In Tamil, use **வடிகட்டிகள் → பஞ்சாங்கம் → நாமயோக முறை**. Keep Subha on to enforce these exclusions. With Subha off the colours still show the selected interpretation. Explicit selections and exclusions remain independent. [Rule table and sources](RULES.md#nama-yoga-modes).

Classical mode marks an eligible later portion light green and labels it Conditional. Tap the value to see the source, or open the date inspector for blocked and permitted intervals. The minimum duration still applies after all checks. A 15-minute minimum exposes shorter delivery windows that a 30-minute search omits.

These are traditional calendar matches. Subha applies weekday, Tithi, Nama Yoga, Tamil Yoga, Karana, Horai and Gowri checks. Business opening also excludes Aquarius Lagna. Ear piercing must fall between sunrise and solar midday. The twelve named events always enforce their configured weekday, Tithi, Nakshatra and month exclusions, plus any event-specific restrictions. Positive month selections, preferred Lagna, preferred Karana, Pakshi and personal rules can be added separately. The alternate supplied preset changes recommended stars, Karanams and Nama Yogams. The free-text Other field labels a general search. It does not infer new rules. There is no medical scheduling preset.

- With Subha Muhurtham on, both the local calendar weekday and the sunrise-based Vara must pass the event’s weekday list. Tuesday and Saturday are excluded for all events. For example, Tuesday 9 February in Chennai cannot inherit Monday’s eligibility before sunrise, and Wednesday morning remains blocked until Tuesday’s Vara ends at sunrise. The manual weekday selector uses the civil date. For vehicle purchases, the app always requires both the local calendar day and the sunrise-based Vara to be Monday, Wednesday, Thursday or Friday, even with Subha turned off. Manual selections can narrow this list. This planner policy takes priority over the broader reference list. Special Yogams remain independent calendar information. Older saved results are marked for review. The app calculates day and night lengths separately and clips results to each civil date. Equal clock inputs cover the entire date. A range across midnight selects the two portions of each civil day. Minimum duration is enforced per civil day after rounding starts up and ends down to whole minutes.
- Intervals use UTC epoch seconds with an exclusive end. The display uses local Indian Standard Time.
- Open a result and expand a matching time to see the values within that window, including changes at local times down to the second. A displayed value can be informational even if its filter is off. Without a known birth bird the popup shows all five Pakshi activities. Enter a birth star for Tara Balam, a birth star and birth Paksha or a direct bird for Pancha Pakshi, and a birth Rasi for Chandra Balam and Chandrashtamam. You can edit these inputs in any expanded time. The preview updates all times in the popup while preserving the original windows.
- Tap a value for **Why this colour?** and its references. Dark green ★ means especially preferred for the event, light green ✓ means generally favourable, red × means unfavourable and yellow – means neutral or missing information. The colours use the occasion’s Subha checks even during a relaxed search. Optional preferences outside the recommended set stay neutral unless specifically excluded. Pakshi shows green for ruling and eating, yellow for walking and red for sleeping or death. Each transition is rated separately.
- **This popup only** discards changes on close. Closing without saving does the same. **Save and use in search** stores birth inputs in local storage for this browser and site address and updates My search. Saving a birth Nakshatra or Rasi activates the corresponding Balam check automatically. Removing required birth inputs clears the dependent filters. Use **Forget saved birth details** in the popup to remove the saved profile. Bookmarked results are separate.
- **Include results with a few mismatches** is off by default. Unfavourable Tara Balam (including a supplied partner star) or Chandra Balam removes the affected interval. A date disappears when no qualifying time remains. Lagna is a separate time-based filter, never a substitute for birth Rasi.
- For vehicle purchases, Dwadashi in either fortnight requires an eligible Nakshatra and every active check to pass. The mismatch allowance is zero for these intervals. Ranking preferences remain optional.
- With the checkbox on, each interval may miss up to 20% of active checks, rounded down and capped at four. For example, 15 checks allow three misses. The count includes automatic checks, each enabled avoidance period, personal checks, required selections and active Drik overlap. Ranking preferences and duration do not increase the allowance. Only Balam checks and positive selections other than weekdays can be relaxed. Explicit exclusions, event rules, Subha checks, enabled Chandrashtamam avoidance, Drik overlap, search hours and minimum duration remain binding. Windows with different mismatch lists are shown separately. Expand a flagged time to see its exceptions.
- **Personal details** supports two profiles for every event. Switch roles to change who leads. Save profiles explicitly to reuse them on this browser. A saved supporting profile now applies across events. Clear it and save again if the person is not participating. Lagna is informational. Neither profile cancels the other’s exclusions.
- **Require supporting Balam** starts on. Turning it off leaves the supporting Balam visible for comparison. Both profiles retain strict 22nd-star and 88th-Pada exclusions and any enabled Chandrashtamam check. Bird activities are advisory until filtered. Use Pancha Pakshi for the primary and the separate ruling/eating switch for the supporting person.
- **Balam exceptions** starts on. Switch it off for the base lists alone. The [rule notes](RULES.md) explain the transit quarter and waxing Moon conditions. These are accepted conditions, separate from the mismatch allowance.
- Tara Balam uses inclusive birth-star counting and favours positions 2, 4, 6, 8 and 9. Chandra Balam uses houses 1, 3, 6, 7, 10 and 11. Chandrashtamam excludes the eighth. Enter the birth Rasi explicitly for lunar-sign checks. Search and inspection send birth inputs to the local Spring Boot server in POST bodies for in-memory evaluation. The planner does not store them server-side. Wi-Fi uses unencrypted HTTP, so use localhost or trusted private Wi-Fi. Popup-only edits remain on the device. Saved snapshots omit birth inputs but retain the derived bird when Pakshi is active.
- Birth bird comes from direct entry or the birth star and birth half. The ten activity tables follow Nithra’s Panja Patchi, printed pp. 24–28 and 37–41. The ten local clock periods use the printed start minutes, including 08:25 and 10:49. The event’s lunar half selects the schedule. This is a fixed-clock interpretation. No unsupported seasonal scaling is applied.
- Full ritual approval, planetary combustion, partial Visha Ghati exceptions, birth-chart generation and all lineage-specific exceptions are outside the implemented checks. Confirm important ceremonies with your chosen Panchangam or practitioner.

## Calculation sources and assumptions

- **Thirukanitham** uses offline hourly Sun and Moon longitudes, Greenwich solar hour angle and declination from [Astronomy Engine](https://github.com/cosinekitty/astronomy). The Java engine interpolates angles, finds transitions, divides local solar spans and builds the interval records. The sidereal correction is an approximate Lahiri value of 23.857092 degrees at J2000 plus 0.013968 degrees per Julian year. Sunrise uses the geometric disc centre without atmospheric refraction. Minutes can differ from printed sources.
- **Vakya preview** uses a separate traditional longitude calculation. The [Journal of Astronomical History and Heritage study, section 4](https://files.sciengine.com/gridfs/1720197452725747712/CompletePDFofIssue.pdf#page=101) supplies the mean-sunrise epoch, Mesha year and solar corrections. Pai, Ramasubramanian, Sriram and Srinivas, *An overview of the vākya method of computing the longitudes of the sun and moon* (2016), sections 6–8, supplies the lunar cycle, dhruvas and correction. Lunar entries are reconstructed to the nearest minute of arc with daily interpolation. Both methods share modern local sunrise and approximate Lahiri Lagna. Historical examples were tested. Agreement with a specific 2027 Vakya publication remains unverified.
- [Drik Panchang](https://www.drikpanchang.com/shubh-dates/info/choosing-auspicious-marriage-date.html), [Brihat Samhita 100](https://vedicpupil.in/library/books/brihat-samhita/chapter-100), [Prokerala daily entries](TAMIL-YOGAM.md), [Gowri tables](https://www.drikpanchang.com/tamil/tamil-gowri-panchangam.html?geoname-id=1264527) and [Varjyam offsets](https://www.drikpanchang.com/tutorials/panchang-utilities/nakshatra-thyajyam.html) inform the filters. The data file contains the remaining source links. Recommendations linked by analogy are editable suggestions.

### February 2027 verification

The weekday restriction is a planner policy. [Drik Panchang’s marriage guide](https://www.drikpanchang.com/shubh-dates/info/choosing-auspicious-marriage-date.html) discusses preferred weekdays but omits weekday screening in its published marriage calculations. [Housewarming guidance](https://gurumuni.com/gragha-pravesham-housewarming/) also favours Monday, Wednesday, Thursday and Friday. Traditions vary across events.

For Chennai and Coimbatore, the default Thirukanitham vehicle search covers 06:00–18:00 with a minimum duration of 30 minutes. It returns 11, 18 and 25 February. The [validation report](VALIDATION.md) explains which comparisons use independent calendars.

- [9 February](https://www.prokerala.com/astrology/tamil-panchangam/2027-february-09.html) and [13 February](https://www.prokerala.com/astrology/tamil-panchangam/2027-february-13.html) illustrate the chosen Dur Muhurtham convention. Divide daylight and night separately into 15 parts. Tuesday uses the fourth daylight part and seventh night part. Saturday uses the third daylight part.
- [2 February](https://www.prokerala.com/astrology/tamil-panchangam/2027-february-02.html) illustrates Moolam’s additional Varjyam. Use [offsets 20 and 56](https://www.hinducalendar.today/tutorials/panchang-utilities/nakshatra-thyajyam) in sixtieths of the actual star duration, each lasting four sixtieths. A period crossing sunrise remains blocked on both sides.

### Drik Panchang spot checks

Drik Panchang can display different cities for the same date URL. Confirm the city on the page before comparing times.

The [18 February Chennai view](https://www.drikpanchang.com/panchang/day-panchang.html?date=18/02/2027) in the supplied screenshot shows sunrise at 06:30 and sunset at 18:15. At 13.0827° N, 80.2707° E the geometric engine computes 06:33:58 and 18:11:53. Dwadashi and Balava end at 14:28:04 versus 14:27, Punarvasu at 21:05:34 versus 21:05, Ayushman at 22:50:13 versus 22:50 and Kaulava at 00:52:02 versus 00:51 the following day. The Chennai regression test checks these boundaries separately from New Delhi.

Vehicle purchases always apply the four-day rule, favourable Horai and favourable Gowri, including with Subha off. [Maalai Malar](https://www.maalaimalar.com/devotional/worship/rasi-oorai-subha-oraikal-636468) includes Mercury, Jupiter, Venus and waxing Moon. [Kaala Vedic](https://kaalavedicastro.com/timing/best-time-to-buy-car) favours Jupiter and Venus for vehicles. [LiveHoroscope](https://livehoroscope.com/muhurat/vehicle-purchase-muhurat) also recommends Mercury for personal vehicles.

On 3 February, Moola fails the required vehicle Nakshatra check. On 18 February, Punarvasu qualifies during Dwadashi. With the default 30-minute minimum and no birth inputs, Chennai gives 11:44–12:22 and 16:45–18:00 under local rules. Requiring Drik overlap removes the first window. Coimbatore gives 11:44–12:36 and 17:00–18:00 under local rules.

The geometric solar convention is retained. Sunrise-derived exclusions can differ from published minutes.

Both Drik and Prokerala for [11 February](https://www.prokerala.com/astrology/tamil-panchangam/2027-february-11.html) and [18 February](https://www.prokerala.com/astrology/tamil-panchangam/2027-february-18.html) support Thursday Revati as Amirtha and Thursday Pushya as Siddha. On 18 February in Chennai, the general 16:45–18:00 window falls under Punarvasu. The marriage star list excludes it. Sarvartha Siddhi covers the solar day, while Amrita Siddhi, Guru Pushya and Ravi Yoga begin at the evening star change. The published comparisons cover these samples only.

## Files and development

The app reads `data/panchangam-2027.json` via CalendarRepository. Chennai is precomputed in both modes. Other locations are generated for the year on first use and persisted under coordinates, zone, method and engine version. This stores coordinates on disk. One process owns the file. It writes through a validated temporary file with atomic replacement and one backup. More locations increase memory and file size. For separate testing set MUHURTHAM_FILE to an absolute copy of the JSON. Use a writable filesystem supporting atomic moves.

Each location has 366 solar days including 31 December 2026 for pre-sunrise coverage. The span array fields in order are start, end, star, Tithi 1–30, Karana, Nama Yoga, solar month, Tamil Yoga, Horai, Gowri, exclusion mask, Vara, Pada, Pakshi schedule index, UTC offset seconds, Lagna and solar Nakshatra. The v1.8 startup upgrade rebuilds cached locations from v1.2 through v1.7 and keeps a backup. Mask bits 1, 2, 4, 8 and 16 represent Rahu, Yamagandam, Kuligai, Dur Muhurtham and Varjyam.

For a clean build, stop the app, install Java 21+, Maven, Node 22.13+ or 24 and npm, then run `./build.sh`. The frontend uses Next.js, TypeScript, Tailwind, a local shadcn-style Button and Radix Dialog. The backend uses Spring Boot 4.0.3. For development run the packaged backend and `npm run dev` inside frontend, then visit port 3097. Run `mvn test` in backend and `npm test` in frontend with Chrome installed and the packaged app running. The optional offline ephemeris generator `node prepare.cjs --rebuild` in frontend rebuilds positions and clears cached locations. Back up the file and stop the app first. It is unnecessary for routine builds.

For v2 see [PostgreSQL migration instructions](DB/README.md). The database scripts are independent of v1 startup.
