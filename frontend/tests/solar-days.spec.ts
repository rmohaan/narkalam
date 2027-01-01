import { test, expect } from "@playwright/test";
import { defaults } from "../app/engine";

for (const [key, other, date, month, number] of [
  ["karinal", "thaniya", "2027-01-15", 10, 1],
  ["thaniya", "karinal", "2027-09-03", 5, 18],
] as const)
  test(
    key + " is an independent hard exclusion in all event profiles",
    async ({ request }) => {
      async function check(event: number, override: object) {
        const data = {
          city: "Chennai",
          event,
          from: date,
          to: date,
          filters: { ...defaults, from: "07:00", relaxed: true, ...override },
        };
        return (await request.post("/api/explain", { data })).json();
      }
      for (let event = 0; event < 14; event++) {
        const result = await check(event, { subha: false });
        expect(result.rows).toEqual([]);
        expect(result.trace.length).toBeGreaterThan(0);
        for (const x of result.trace) {
          expect(x.failed).toContain(key);
          expect(x.failed).not.toContain(other);
        }
      }
      const off = await check(0, { [key]: false });
      expect(off.rows).toHaveLength(1);
      for (const w of off.rows[0].times)
        for (const s of w.parts) {
          expect(w.ratings[s[0]][key]).toBe("bad");
          expect(w.ratings[s[0]][other]).toBe("good");
        }
      const days = await (
        await request.get("/api/calendar", {
          params: {
            from: date,
            to: date,
            zone: "Asia/Kolkata",
            lat: 13.0827,
            lon: 80.2707,
            method: "drik",
          },
        })
      ).json();
      expect(days[1].solar).toEqual({ month, number });
    },
  );

test("Tamil date exclusions, inspector and retained warning", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByText("தமிழ்", { exact: true }).click();
  await page.locator(".whyDate").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[type=date]").fill("2027-01-15");
  const rule = dialog
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "கரிநாள்" }) })
    .first();
  await rule.locator("summary").click();
  await expect(rule).toContainText("தை 1");
  await expect(rule.locator("a")).toHaveAttribute("href", /page=17/);
  await page.keyboard.press("Escape");
  const panel = page.locator("aside");
  await panel.getByText("தவிர்க்கும் நாட்கள்", { exact: true }).click();
  await expect(panel.getByLabel("தனிய நாள்")).toBeChecked();
  const box = panel.getByLabel("கரிநாள்");
  await expect(box).toBeChecked();
  await box.uncheck();
  const card = page
    .locator("article")
    .filter({ has: page.locator(".tile b", { hasText: "15" }) });
  await card.locator(".timeRow").click();
  await dialog.locator("summary").first().click();
  const red = dialog
    .locator("button.score.bad")
    .filter({ hasText: "தை 1" })
    .first();
  await red.click();
  await expect(
    dialog.locator(".colourReason a[href*='astrodevaraj']"),
  ).toBeVisible();
  await expect(
    dialog.locator("button.score.good").filter({ hasText: "தை 1" }).first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await box.check();
  await expect(card).toHaveCount(0);
});
