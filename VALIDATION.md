# Tamil Nadu calendar validation for 2027

The local test runs all 365 civil dates for Chennai, Coimbatore, Madurai, Tiruchirappalli, Salem and Thanjavur in both Thirukanitham and Vakya preview. It checks that every date is evaluated in each of the 12 named events, General and Other. This checks coverage and rule execution. It cannot independently establish the accuracy of every astronomical transition.

## Chennai comparison with Drik Panchang

Each linked calendar uses Chennai (GeoNames 1264527). The bundled data records the listed time spans or exclusion category for each of 365 sunrise dates per event. The two local columns count civil dates with at least one qualifying interval using Thirukanitham, 06:00–18:00 IST, a 30-minute minimum, default exclusions and no birth details.

| 2027 event | Drik listed days | Local rules alone | Local rules with Drik overlap |
|---|---:|---:|---:|
| [Marriage](https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 96 | 13 | 6 |
| [Housewarming](https://www.drikpanchang.com/shubh-dates/griha-pravesh-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 45 | 9 | 4 |
| [Vehicle purchase](https://www.drikpanchang.com/shubh-dates/vehicle-buying-auspicious-dates-with-muhurat.html?geoname-id=1264527&year=2027) | 111 | 21 | 20 |

Drik can list overnight hours, Sundays and other periods excluded by the [local rules](RULES.md). The engine clips the preceding sunrise day's overnight spans to the selected date, intersects eligible minutes, merges adjoining intervals and then enforces minimum duration. The January 1 comparison has no December 2026 source carryover. The annual test compares the resulting intervals with an intersection computed from the unfiltered local results and the bundled data. It does not refresh the source online. Use the date inspector to see which filters failed simultaneously.

## Vehicle discrepancy

Both reported Coimbatore windows on 3 February fail the required star check under Moola. The default local results are 11 February 11:27–12:36, 18 February 17:00–18:00 and 25 February 17:00–18:00 IST. Chennai's published vehicle window on 18 February starts at 14:27, after Dwadashi. The planner additionally requires favourable Horai and Gowri, weekday eligibility and the selected exclusions.

The vehicle Tithi list is a conservative planner convention inferred from the 2027 Chennai calendar and Tamil restrictions. The absence of Saptami and Dwadashi in that sample does not establish a universal prohibition. The planner also excludes Pitru Paksha for vehicle purchases on the 16–30 September 2027 sunrise dates. These year-specific assumptions need review before extending the calendar.

## External coverage gaps

Only the three Chennai calendars above have complete annual comparisons. For every other combination the planner keeps local results and indicates missing coverage. The [Coimbatore Drik vehicle calendar](https://www.drikpanchang.com/shubh-dates/vehicle-buying-auspicious-dates-with-muhurat.html?geoname-id=1273865&year=2027) could not be retrieved. The supplied [Drishti Coimbatore February search](https://drishtiapp.in/muhurta/results?ceremony=vehicle_purchase&place=Coimbatore%2C+Tamil+Nadu&lat=11.00555&lon=76.96612&tz=5.5&month=2027-02) returned a JavaScript shell without verifiable local results. No other city's calendar is substituted.

Run the packaged server and run `npm test` in `frontend` with dependencies and Chrome installed. The annual and overnight checks are in `frontend/tests/reference.spec.ts`.
