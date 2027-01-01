# Tamil Nadu calendar validation for 2027

The local test runs all 365 civil dates for Chennai, Coimbatore, Madurai, Tiruchirappalli, Salem and Thanjavur in both Thirukanitham and Vakya preview. It checks that every date is evaluated in each of the 12 named events, General and Other. This checks coverage and rule execution. It cannot independently establish the accuracy of every astronomical transition.

## Chennai comparison with Drik Panchang

Each linked calendar uses Chennai (GeoNames 1264527). The bundled data records the listed time spans or exclusion category for each of 365 sunrise dates per event. The two local columns count civil dates with at least one qualifying interval using Thirukanitham, 06:00–18:00 IST, a 30-minute minimum, default exclusions and no birth details.

| 2027 event | Drik listed days | Local rules alone | Local rules with Drik overlap |
|---|---:|---:|---:|
| [Marriage](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 96 | 11 | 5 |
| [Housewarming](https://www.drikpanchang.com/shubh-dates/griha-pravesh-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 45 | 8 | 4 |
| [Vehicle purchase](https://www.drikpanchang.com/shubh-dates/vehicle-buying-auspicious-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 111 | 21 | 19 |

Drik can list overnight hours, Sundays and other periods excluded by the [local rules](RULES.md). The engine clips the preceding sunrise day's overnight spans to the selected date, intersects eligible minutes, merges adjoining intervals and then enforces minimum duration. The January 1 comparison has no December 2026 source carryover. The annual test compares the resulting intervals with an intersection computed from the unfiltered local results and the bundled data. It does not refresh the source online. Use the date inspector to see which filters failed simultaneously.

## Solar exclusions · policy 12

The default results above include both solar day filters. With both disabled the local and overlap counts respectively are 13 and 6 for marriage, 9 and 4 for housewarming, and 22 and 20 for vehicles. The Chennai General search falls from 45 to 41. January 15 and June 16 are Karinal. September 3 and December 23 are Thaniya Naal. Each of the 12 calendars has 34 Karinal and 22 Thaniya Naal sunrise dates, overlapping on Aadi 20 and Maasi 15. These give 54 distinct flagged sunrise dates. Midnight does not split or reset the exclusion.

Annual regression tests cover 61,320 date combinations with both switches on and off. Separate tests cover overlapping flags, all switch combinations, relaxed searches and Tamil detail colours. These checks verify the implementation against [the selected tables](RULES.md#tamil-solar-day-exclusions). They do not establish consensus across all Panchangams.

## Vehicle discrepancy

Both reported Coimbatore windows on 3 February fail the required star check under Moola. The default local results are 11 February 11:27–12:36, 18 February 11:44–12:36 and 17:00–18:00 and 25 February 17:00–18:00 IST. Chennai's published vehicle window on 18 February starts at 14:27, after the local midday window. The planner additionally requires favourable Horai and Gowri, weekday eligibility and the selected exclusions.

The supplied [Drishti example](https://drishtiapp.in/muhurta/results?ceremony=vehicle_purchase&place=Coimbatore%2C+Tamil+Nadu&lat=11.00555&lon=76.96612&tz=5.5&month=2027-02) scores Shukla Dwadashi favourably and Punarvasu as neutral. The supplied [PanchangPath example](https://panchangpath.com/muhurta/shubha-dates/#vehicle) marks both positively in Chennai. [JyotishVanii](https://jyotishvanii.com/tools/shubh-muhurat/vehicle?place=Coimbatore%2C+Tamil+Nadu%2C+India&lat=11.00555&lon=76.96612&tz=Asia%2FKolkata&month=2027-02) is a further comparison link. The planner applies the chosen conditional rule to both fortnights. The examples establish the waxing case only. Every active requirement must pass, including the vehicle star list and any required Drik overlap.

Policy 11 preserved all prior default windows across 61,320 date combinations. It added midday windows on 18 February under both methods and windows on 14 July under Thirukanitham in the five cities without a bundled Drik calendar. These 15 changes are recorded separately from the frozen baseline. Chennai's default Drik intersection did not change. The planner also excludes Pitru Paksha for vehicle purchases on the 16–30 September 2027 sunrise dates. These year-specific assumptions need review before extending the calendar.

## External coverage gaps

Only the three Chennai calendars above have complete annual comparisons. For every other combination the planner keeps local results and indicates missing coverage. The [Coimbatore Drik vehicle calendar](https://www.drikpanchang.com/shubh-dates/vehicle-buying-auspicious-dates-with-muhurat.html?geoname-id=1273865&year=2027) could not be retrieved. The supplied [Drishti Coimbatore February search](https://drishtiapp.in/muhurta/results?ceremony=vehicle_purchase&place=Coimbatore%2C+Tamil+Nadu&lat=11.00555&lon=76.96612&tz=5.5&month=2027-02) returned a JavaScript shell without verifiable local results. No other city's calendar is substituted.

Run the packaged server and run `npm test` in `frontend` with dependencies and Chrome installed. The annual and overnight checks are in `frontend/tests/reference.spec.ts`.

## Backend rule engine migration · policy 10

Before migration the working version 9 engine returned 4,003 matching date rows across 168 annual searches. Java reproduced the same start and end seconds for all 61,320 date combinations with default filters and no birth data. Both Maven impact files were empty. The live HTTP comparison also checks the two rule lists, both methods, event selection and preference sorting across all 14 event options for Chennai. The old evaluator remains only as a test fixture.

New tests independently cover the 27 birth stars, four exact Padas and unknown Pada against 108 possible transit quarters. They also cover relaxed searches, partner exclusions, the bilingual target display, inspector results, duplicate criterion counts and popup-only privacy. The 18 February Chennai vehicle example for birth star Uttara Phalguni with unknown Pada excludes Punarvasu Padas 1–3 under the 88th rule. Pada 4 can survive with a tolerated Tara mismatch. Hasta instead excludes the full Punarvasu star under the 22nd rule.

The PostgreSQL import succeeded twice in an isolated temporary cluster with 12 location/method records, 4,392 solar-day records, 382,801 periods and policy version 10. The running app remains file-based. These checks establish migration parity and implementation behaviour. External calendar coverage remains as described above.

## Policy 13 participant checks

The Java suite covers all 27 × 27 × 4 star and transit-quarter combinations and 12 houses in both phases. The participant browser tests compare Java decisions and popup values, check role switching and device storage, and exercise supporting 22nd-star and 88th-Pada exclusions in every event. The original saved-star mismatch fixture now explicitly disables Balam exceptions to isolate the base rules.

All 700 Nithra activity cells matched the supplied PDF on recheck (PDF pages 25–29 and 38–42). Thursday waxing at 11:45 IST falls in the 10:49–13:13 period, Owl walking and Peacock Savu. The Coimbatore vehicle fixture on 18 February 2027 passes at 11:45–12:00 with conditional Tara count 12, transit Pada 3 and waxing house 5. Turning off exceptions or requiring either bird to rule or eat removes this interval. This tests the local rule set. Coimbatore does not have a stored independent Drik vehicle overlap calendar.

## Policy 14 — Nama Yoga

The Java checks cover all 27 IDs and full 2027 Coimbatore sunrise days under both Drik and Vakya. They verify that the split spans tile each day without gaps or overlaps, and that no span crosses its own cutoff. The browser/API tests exercise the Parigha boundary in all 14 event profiles, both modes, bilingual reasons, manual exclusions, colours and minimum duration.

For Coimbatore Drik, Parigha lasts from 7 February 21:40:22 to 8 February 21:50:56 IST. Its midpoint is 8 February 09:45:39. The [Coimbatore almanac](https://www.calendarandpanchang.com/panchang/2027-02-08?loc=coimbatore) also gives 21:51 as the end, to the minute. That checks the transition, not a personal recommendation.

With both participant checks and both birds required to rule or eat, the vehicle fixture on 8 February gives 12:36:20–12:59:32 only with classical exceptions. On 18 February, Ayushman gives 13:34:36–14:03:50 in both modes. At 15 minutes these display as 12:37–12:59 and 13:35–14:03. At 30 minutes neither of these particular windows survives. Test data uses the local rules and no Chennai calendar override.
