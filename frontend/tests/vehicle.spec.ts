import { test, expect } from "@playwright/test";
import {
  defaults,
  matches,
  suggestions,
  VEHICLE,
  type Day,
  type Trace,
} from "./baseline9";
import { profile } from "../app/classify";
for (const method of ["drik", "vakya"])
  test(
    method + " vehicle eligibility on all 2027 dates",
    async ({ request }) => {
      const { rules } = await (await request.get("/api/config")).json();
      const zone = "Asia/Kolkata";
      const days: Day[] = await (
        await request.get("/api/calendar", {
          params: {
            lat: 13.0827,
            lon: 80.2707,
            zone,
            from: "2027-01-01",
            to: "2027-12-31",
            method,
          },
        })
      ).json();
      const allowed = [1, 3, 4, 5];
      const full = {
        ...defaults,
        method,
        from: "00:00",
        to: "00:00",
        min: 5,
        block: 0,
      };
      for (const f of [
        full,
        { ...full, subha: false },
        profile(full, rules, VEHICLE),
        {
          ...full,
          custom: true,
          subha: false,
          selected: { day: [0, 2, 6], hora: [0, 2, 6] },
          prefer: { day: true, hora: true },
        },
      ]) {
        expect(suggestions(rules, VEHICLE, f).day).toEqual(allowed);
        const { rows } = matches(days, f, rules, VEHICLE, zone, "Chennai");
        expect(rows.length).toBeGreaterThan(0);
        expect(
          rows
            .filter(
              (row) =>
                !allowed.includes(new Date(row.day.date).getUTCDay()) ||
                row.times.some((w) =>
                  w.parts.some(
                    (s) =>
                      !allowed.includes(s[11]) ||
                      ![1, 3, 4, 5].includes(s[8]) ||
                      (s[8] === 1 && s[3] > 15) ||
                      s[9] > 4,
                  ),
                ),
            )
            .map((row) => row.day.date),
        ).toEqual([]);
      }
      const pair = days.slice(48, 50),
        trace: Trace[] = [];
      const row = matches(
        pair,
        { ...defaults, method },
        rules,
        VEHICLE,
        zone,
        "Chennai",
        trace,
      ).rows[0];
      expect(
        row.times.map((w) => [Math.ceil(w.start / 60), Math.floor(w.end / 60)]),
      ).toEqual([
        [
          Date.parse("2027-02-18T16:45:00+05:30") / 60000,
          Date.parse("2027-02-18T18:00:00+05:30") / 60000,
        ],
      ]);
      for (const id of [0, 2, 6])
        expect(
          trace.some((x) => x.span[8] === id && x.failed.includes("hora")),
        ).toBe(true);
      expect(
        matches(
          pair,
          { ...defaults, method, selected: { hora: [4] } },
          rules,
          VEHICLE,
          zone,
          "Chennai",
        ).rows,
      ).toHaveLength(0);
      expect(
        matches(
          pair,
          { ...defaults, method, min: 28, selected: { hora: [1] } },
          rules,
          VEHICLE,
          zone,
          "Chennai",
        ).rows,
      ).toHaveLength(0);
      expect(
        matches(
          days,
          { ...full, subha: false, selected: { hora: [0, 2, 6] } },
          rules,
          VEHICLE,
          zone,
          "Chennai",
        ).rows,
      ).toHaveLength(0);
      expect(
        matches(
          days,
          { ...full, subha: false, selected: { day: [0, 2, 6] } },
          rules,
          VEHICLE,
          zone,
          "Chennai",
        ).rows,
      ).toHaveLength(0);
    },
  );
test("Chennai February vehicle search with Subha disabled in Tamil", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 930 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByText("Date range", { exact: true }).click();
  await page.locator(".calTitle select").selectOption("1");
  await page.getByText("This month", { exact: true }).click();
  await page.getByText("Apply dates").click();
  await page.getByText("Occasion", { exact: true }).click();
  await page.getByText("Vehicle purchase", { exact: true }).click();
  await page.getByText("Apply occasion").click();
  await page.getByText("Find times").click();
  await expect(page.locator(".vehiclePolicy")).toBeVisible();
  await page.getByText("தமிழ்", { exact: true }).click();
  const toggle = page.locator("aside .special [role=switch]");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");

  await expect(page.locator(".tile b")).toHaveText("11 18 19 25 26".split(" "));
  await page.locator(".whyDate").first().click();
  await page.locator("input[type=date]").fill("2027-02-03");
  await expect(page.locator(".reasonBox")).toContainText("நட்சத்திரம்");
  await expect(page.locator(".referencePanel")).toContainText(
    "ஏற்ற நட்சத்திரம் இல்லை",
  );
  for (const dd of ["06", "07", "09"]) {
    await page.locator("input[type=date]").fill("2027-02-" + dd);
    await expect(page.locator(".reasonBox")).toContainText("நாள்காட்டிக் கிழமை");
  }
  await page.keyboard.press("Escape");
  await toggle.click();
  await expect(page.locator(".tile b")).toHaveText("11 18 25".split(" "));
  const card = page
    .locator(".dayCard")
    .filter({ has: page.locator(".tile b", { hasText: "18" }) });
  await expect(card.locator(".timeRow")).toContainText("4:45 PM – 6:00 PM");
  await card.locator(".timeRow").click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("summary").first().click();
  await expect(dialog.locator(".referencePanel")).toContainText("16:45–18:00");
  const window = dialog.locator("details[open]");
  for (const value of ["மாசி", "கௌலவம்", "ஆயுஷ்மான்"]) {
    const score = window
      .locator("button.score.good")
      .filter({ hasText: value })
      .first();
    await score.click();
    await expect(window.locator(".colourReason")).toContainText("இந்த நிறம் ஏன்?");
    if (value === "கௌலவம்")
      await expect(window.locator(".colourReason")).toContainText("வணிசை");
    await score.click();
  }

  await expect(dialog.locator("details").first()).toContainText("சுக்கிரன்");
  await expect(dialog.locator("details").first()).toContainText("புதன்");

  await page.keyboard.press("Escape");
  await page
    .locator("aside")
    .getByRole("switch", { name: "திருக் பஞ்சாங்க நேரமும் பொருந்த வேண்டும்" })
    .click();
  await expect(card.locator(".timeRow")).toContainText("11:44 AM – 12:22 PM");
  await card.locator(".timeRow").click();
  await dialog.locator("summary").first().click();
  const conditional = window
    .locator("button.score.good")
    .filter({ hasText: "துவாதசி" });
  await expect(conditional.first()).toContainText("நிபந்தனைக்குட்பட்டது");
  await conditional.first().click();
  await expect(
    window.locator(".colourReason a[href*='panchangpath.com']"),
  ).toBeVisible();
});
