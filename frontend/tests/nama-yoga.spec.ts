import { test, expect } from "@playwright/test";
import { defaults, type Trace } from "../app/engine";

test("Parigha crosses midnight, with the same hard opening exclusion in all 14 profiles", async ({
  request,
}) => {
  const date = "2027-02-08",
    cut = Date.parse(date + "T09:45:39+05:30") / 1000;
  for (let event = 0; event < 14; event++) {
    for (const classicalYoga of [true, false]) {
      const data = {
        city: "Coimbatore",
        event,
        from: date,
        to: date,
        filters: {
          ...defaults,
          from: "09:44",
          to: "09:48",
          min: 1,
          relaxed: true,
          classicalYoga,
        },
      };
      const response = await request.post("/api/explain", { data });
      expect(response.ok()).toBeTruthy();
      const trace: Trace[] = (await response.json()).trace;
      expect(trace[0].failed).toContain("yoga");
      expect(trace.at(-1)!.failed.includes("yoga")).toBe(!classicalYoga);
      if (classicalYoga) {
        expect(trace[0].end).toBe(cut);
        expect(trace.at(-1)!.start).toBe(cut);
        expect(trace[0].span[17]).toBe(cut);
      }
    }
  }
});

test("Coimbatore delivery with both birds, explicit filters, colours and minimum duration", async ({
  request,
}) => {
  async function check(
    date: string,
    classicalYoga: boolean,
    overrides: object = {},
  ) {
    const filters = {
      ...defaults,
      min: 15,
      birth: 11,
      rasi: 5,
      bird: 1,
      second: 23,
      secondRasi: 11,
      secondBird: 4,
      selected: { pak: [0, 1] },
      supportPak: true,
      ashtama: true,
      classicalYoga,
      ...overrides,
    };
    const data = {
      city: "Coimbatore",
      event: 5,
      from: date,
      to: date,
      filters,
    };
    const res = await request.post("/api/search", { data });
    expect(res.ok()).toBeTruthy();
    return (await res.json()).rows.flatMap((row: any) => row.times);
  }
  const feb8 = "2027-02-08",
    feb18 = "2027-02-18";
  for (const classical of [true, false]) {
    for (const date of [feb8, feb18]) {
      const times = await check(date, classical);
      if (date === feb8 && !classical) {
        expect(times).toEqual([]);
        continue;
      }
      expect(times).toHaveLength(1);
      const t = times[0];
      expect([t.start, t.end]).toEqual(
        (date === feb8
          ? ["12:36:20", "12:59:32"]
          : ["13:34:36", "14:03:50"]
        ).map((h) => Date.parse(date + "T" + h + "+05:30") / 1000),
      );
      expect(t.ratings[t.parts[0][0]].yoga).toBe("good");
      expect(await check(date, classical, { min: 30 })).toEqual([]);
    }
  }
  expect(
    await check(feb8, true, { selected: { yoga: [19] }, omit: { yoga: true } }),
  ).toEqual([]);
  const strict = await check(feb8, false, {
    subha: false,
    from: "12:37",
    to: "12:59",
  });
  expect(strict[0].ratings[strict[0].parts[0][0]].yoga).toBe("bad");
});
test("Mode changes the Coimbatore result, audit and bilingual colour explanation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByText("Date range", { exact: true }).click();
  await page.locator(".calTitle select").selectOption("1");
  await page.getByText("This month", { exact: true }).click();
  await page.getByText("Apply dates").click();
  await page.locator(".finder .field").nth(1).click();
  await page.locator(".locList button").nth(1).click();
  await page.getByText("Occasion", { exact: true }).click();
  await page.getByText("Vehicle purchase", { exact: true }).click();
  await page.getByText("Apply occasion").click();
  await page.getByText("Find times").click();
  const a = page.locator("aside");
  await a.getByText("Time preferences", { exact: true }).click();
  await a.getByLabel("Minimum duration").selectOption("15");
  await a.getByText("Panchangam", { exact: true }).click();
  const mode = a.locator(".yogaMode select");
  await expect(mode).toHaveValue("strict");
  const card = page
    .locator("article")
    .filter({ has: page.locator(".tile b", { hasText: /^08$/ }) });
  await expect(card).toHaveCount(0);
  await mode.selectOption("classical");
  await expect(card).toContainText("12:37 PM");
  await card.locator(".timeRow").click();
  const dlg = page.getByRole("dialog");
  await dlg.locator("summary").first().click();
  const score = dlg
    .locator("button.score.good")
    .filter({ hasText: "Parigha" })
    .first();
  await expect(score).toContainText("09:45:39");
  await score.click();
  await expect(
    dlg.locator(".colourReason a[href*='muhurta-cintamani']"),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("தமிழ்", { exact: true }).click();
  await page.locator(".whyDate").first().click();
  await dlg.locator("input[type=date]").fill("2027-02-08");
  const detail = dlg
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "நாமயோகம்" }) })
    .first();
  await detail.locator("summary").click();
  await expect(detail).toContainText("09:45:39");
  await expect(detail).toContainText("நிபந்தனையுடன் அனுமதி");
  await page.keyboard.press("Escape");
  await mode.selectOption("strict");
  await expect(card).toHaveCount(0);
});

for (const width of [320, 820])
  test(
    "Tamil Nama Yoga control fits and resets at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.locator(".timeRow").first()).toBeVisible();
      await page.getByText("தமிழ்", { exact: true }).click();
      await page.locator(".mobileBtn").click();
      const panel = page.getByRole("dialog");
      await panel.getByText("பஞ்சாங்கம்", { exact: true }).click();
      const mode = panel.locator(".yogaMode select");
      await mode.selectOption("classical");
      await expect(mode).toHaveValue("classical");
      expect(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
        true,
      );
      await panel.getByText("மீட்டமை", { exact: true }).click();
      await expect(mode).toHaveValue("strict");
    },
  );
