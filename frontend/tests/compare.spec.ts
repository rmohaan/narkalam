import { test, expect } from "@playwright/test";
import { matches, defaults, type Day, type Trace } from "../app/engine";
import { profile, special } from "../app/classify";

test("February comparison and simultaneous failures", async ({ request }) => {
  const { rules: r } = await (await request.get("/api/config")).json();
  const zone = "Asia/Kolkata";
  const days: Day[] = await (
    await request.get(
      "/api/calendar?lat=13.0827&lon=80.2707&zone=Asia%2FKolkata&from=2027-02-11&to=2027-02-18",
    )
  ).json();
  for (const day of [days[1], days[8]]) {
    const yogas = special(day, r);
    expect(yogas.find((y) => y.kind === 0)).toEqual({
      start: day.rise,
      end: day.next,
      kind: 0,
    });
    expect(day.spans[0][7]).toBe(1);
    expect(
      day.spans.every((s) => s.length === 17 && s[16] >= 1 && s[16] <= 27),
    ).toBe(true);
    expect(yogas.find((y) => y.kind === 4)?.start).toBe(
      day.spans.find((s) => s[2] !== day.spans[0][2])?.[0],
    );
  }
  const day = days[8],
    pair = days.slice(-2);
  expect(day.spans.at(-1)?.[7]).toBe(2);
  for (const kind of [1, 2])
    expect(special(day, r).find((x) => x.kind === kind)?.start).toBe(
      day.spans.find((s) => s[2] === 8)?.[0],
    );
  const trace: Trace[] = [];
  expect(
    matches(pair, profile(defaults, r, 1), r, 1, zone, "Chennai", trace).rows,
  ).toHaveLength(0);
  expect(trace.every((x) => x.failed.includes("filter-star"))).toBe(true);
  expect(
    trace.some((x) =>
      ["tithi", "block2", "block3", "block4"].every((k) =>
        x.failed.includes(k),
      ),
    ),
  ).toBe(true);
  const general = matches(pair, profile(defaults, r, 0), r, 0, zone, "Chennai")
    .rows[0];
  expect(
    new Date(Math.ceil(general.times[0].start / 60) * 60000).toISOString(),
  ).toContain("10:23:00");
  const short: Trace[] = [];
  expect(
    matches(pair, { ...defaults, min: 130 }, r, 0, zone, "Chennai", short).rows,
  ).toHaveLength(0);
  expect(short.some((x) => x.failed.includes("min"))).toBe(true);
});
for (const width of [320, 820, 1440])
  test(
    "Inspect outside search and compare " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/");
      await page
        .getByRole("button", { name: "Event-specific", exact: true })
        .click();
      await page.getByText("Marriage", { exact: true }).click();
      await page.getByText("Apply occasion").click();
      await expect(page.locator(".views button").nth(2)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await page.locator(".whyDate").first().click();
      const dialog = page.getByRole("dialog");
      await dialog.locator("input[type=date]").fill("2027-02-18");
      await expect(dialog).toContainText("Guru Pushya");
      await expect(dialog).toContainText("15:53–18:00");
      await expect(
        dialog.locator(".compareChoices button").last(),
      ).toContainText("No qualifying time");
      const star = dialog.locator("details").filter({
        has: page.locator("summary", { hasText: "Nakshatra · Include" }),
      });
      await star.locator("summary").click();
      await expect(star).toContainText("Punarvasu");
      await expect(dialog.locator("a").first()).toHaveAttribute(
        "href",
        /18\/02\/2027/,
      );
      expect(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy();
      await dialog.evaluate((el) => (el.scrollTop = 0));
      await page.screenshot({ path: info.outputPath("inspector.png") });
      await dialog.locator("input[type=date]").fill("2027-02-11");
      await expect(dialog).toContainText("Revati");
      await expect(dialog).not.toContainText("Guru Pushya");
      await page.keyboard.press("Escape");
      await page.locator(".views button").last().click();
      await page.locator(".yogamCard").first().click();
      await expect(dialog).toContainText("Daily Panchangam");
    },
  );

test("Tamil mobile inspector distinguishes a blocked civil date", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByText("தமிழ்", { exact: true }).click();
  await page.locator(".whyDate").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[type=date]").fill("2027-02-09");
  await expect(dialog.locator(".reasonBox")).toContainText("நாள்காட்டிக் கிழமை");
  await expect(dialog).toContainText("தினப் பஞ்சாங்கம்");
  expect(
    await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
});
