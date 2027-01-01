# Rule inventory · baseline 9

The baseline is the working tree including automatic Balam and the mismatch checkbox, before introducing the two new exclusions. Event identifiers and star, month, Tithi, preferred Horai and Lagna sets are in data/rules.json. See RULES.md for sources and convention-specific limits.

| Scope | Mandatory when active | Optional or diagnostic |
|---|---|---|
| All searches | Local civil dates, clock bounds, minimum whole minutes, selected avoidance masks, explicit exclusions and weekday inclusions | Prefer ranks by matching seconds |
| General (0) and Other (13) | Subha activates civil weekday, Vara, Horai, Gowri, Tithi, Karana, Nama and Tamil Yoga | Other is free text |
| Named events 1–12 | Civil weekday and sunrise Vara, configured stars, Tithi policy, excluded months and specific exceptions | Suggested positive month and other lists |
| Vehicle (5) | Mon/Wed/Thu/Fri, good Horai including waxing Moon only, good Gowri even outside Subha, no Amavasya, Pitru Paksha exclusion | Chennai Vijayadashami month exception |
| Marriage (1) | Excluded Padas, Karana exception for Kimstughna in standard profile | Partner star applies to visit (2) when supplied |
| Housewarming (3), land (6), home (7) | Configured months, Tithis and stars | Chennai Akshaya Tritiya for property |
| Business (4), ear piercing (9) | No Aquarius for business, sunrise to midday for ear piercing | Preferred Lagnas |
| Naming (8), education (10), travel (11), garden (12), visit (2) | Common named event rules with their own lists | Education morning rating |
| Personal | Tara for entered stars, Chandra for Rasi, explicit Chandrashtamam, selected Pakshi | Positive selections and Balam relaxable within budget |
| Reference | Verified Chennai calendars for 1, 3 and 5 with overlap enabled | Unavailable sources never borrowed |
| Explanations | Log simultaneous reasons per interval, distinguish waived failures | Four tones, special Yogams and publication evidence |

The baseline compares exact epoch-second window boundaries, including empty days, for both methods in all six cities. Vehicle is tested first. Policy 11 allows only the vehicle differences recorded in vehicle11.json. Personal exclusions and duplicate-count corrections are intentional differences tested separately.

## Policy 12

The independent boolean filters `karinal` and `thaniya` default to true. Both are strict in all plans. The two month tables in `data/policy.json` are imported by the existing versioned policy DML. Each location and method derives solar and priorSolar from the full calendar before slicing a query. The original 17 span fields are unchanged. The previous annual comparison runs with both new switches off. A second comparison clips those results at local sunrise with the switches on and verifies the minimum duration again.

## Policy 11

Vehicle Tithi 12 in either Paksha requires membership in the active vehicle star list and zero failed checks for that interval. The mismatch allowance stays at zero even in relaxed searches. Preferred values only affect ordering. The regular Tithi list stays separate from conditionalTithi in data/policy.json. The date inspector reports the specific failing checks. See [vehicle evidence](VALIDATION.md#vehicle-discrepancy).

## Policy 10

The Spring Boot evaluator builds a plan for each request. Its rule IDs are the keys emitted by the explanation API. The principal configuration files are data/rules.json for event lists and data/policy.json for shared limits, exceptions and sources. Both are packaged as resources. Rebuild and restart after changes. The Java predicates implement the calculations and applicability. Adding a new algorithm still requires Java and tests. The annual almanac retains its separate v1.8 astronomical version.

| ID | Activation and precedence |
|---|---|
| vainasikha, partner22 | Each entered star blocks the entire 22nd star. A missing star disables that person's checks. |
| pada88, partner88 | Each entered star blocks the 88th quarter counting inclusively. Unknown birth Pada uses the union of the four possible targets. |
| personal, second, chandra, partnerChandra | Independent Balam checks. Policy 13 enables round and waxing exceptions by default. Supporting Balam may be advisory. Mismatches require opt-in. |
| partnerAshtama, supportPak | Optional hard checks for supporting house 8 and ruling/eating bird activities. Independent of supporting Balam. |
| ashtama | Explicit eighth-house exclusion stays mandatory |
| block0 through block4 | Rahu, Yamagandam, Kuligai, Dur Muhurtham and Varjyam respectively |
| civil, vara, star, month, tithi, yoga, tamil, kar, gow, hora | Event and Subha conditions in the baseline inventory |
| quarter, avoidLagna, daylight, moonHora, pitru | Marriage Pada, business Lagna, ear piercing, waning Moon and vehicle date exceptions |
| filter-* | User selection narrows the relevant rule. Each criterion contributes once to the tolerance denominator. Omit and weekday requirements cannot be waived. |
| reference, min | Published overlap and minimum rounded minutes stay mandatory |

The 20% budget is rounded down and capped at four. A hard failure always excludes the interval. In the trace a tolerated failure is separate from a rejection. Adjacent intervals merge when the same exceptions apply. Colour ratings describe event affinities independently of the selected filter mode.

## Interfaces

- POST /api/search accepts city, event number, from and to ISO dates, and the filters object defined by the client. It returns qualifying windows, keyed ratings, required checks, budget and aggregate failure counts.
- POST /api/explain and /api/evaluate accept a single date range of one day and include a full segment trace. POST /api/compare accepts up to three one-day queries and returns decisions followed by the matching profiles without publication filtering.
- GET /api/config supplies references, recommendation sets, special Yoga and personal preview tables. GET /api/rules/version, /api/rules/events/{id} and /api/rules/{section} expose the version, event and policy section.
- The client selects profiles, displays reference windows and translates reason IDs. Its popup-only preview reads the backend lookup tables locally. The baseline9 TypeScript evaluator is a frozen test oracle with no application imports pointing to it.

## Regression checks

Run Maven tests from backend and the Playwright suite from frontend against the packaged app. RuleEngineTest checks the 168 anonymous annual queries against baseline9.json, which stores only matching dates. A missing date encodes no qualifying window. The test writes vehicle-impact.txt and other-impact.txt under the Maven target directory, listing the location, method, event, date and before/after epoch seconds of any changed windows. Review differences before updating a baseline. These reports compare windows. Use the date inspector to establish their causes.

## Policy 14 — Nama Yoga

The boolean request field `classicalYoga` defaults to false. See `GET /api/rules/namaYoga` and [the table](RULES.md#nama-yoga-modes). The hard rule ID stays `yoga`. It activates with Subha. Both modes still rate every returned window when Subha is off. Search, comparison, inspector and saved-time reevaluation carry the same flag.

For each longitude method, the server computes a shared schedule using Sun plus Moon transitions from the file ephemeris. Classical mode splits only affected spans and appends the cutoff as epoch seconds at index 17 of the decision span. The original 17-value calendar data and strict-mode response shape are unchanged. The existing PostgreSQL policy import reads version 14 from the JSON file without a schema change.
