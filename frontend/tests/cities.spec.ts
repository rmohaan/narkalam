import { test, expect } from "@playwright/test";
import locations from "../app/tamil-nadu.json";
const tamil = [
  "சென்னை",
  "கோயம்புத்தூர்",
  "மதுரை",
  "திருச்சிராப்பள்ளி",
  "சேலம்",
  "தஞ்சாவூர்",
];
const english = locations.map(([name]) => String(name));
const englishLocation = new RegExp([...english, "Asia/Kolkata"].join("|"));
for (const width of [320, 820, 1440]) {
  test(
    "Tamil cities, results, inspector, saved dates and language switch " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.locator(".timeRow").first()).toBeVisible();
      const field = page.locator(".finder .field").nth(1);
      const dialog = page.getByRole("dialog");
      const noLeaks = async () => {
        await expect(page.locator("body")).not.toContainText(englishLocation);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBeTruthy();
        if (await dialog.count())
          expect(
            await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
          ).toBeTruthy();
      };
      await expect(field).toContainText("Chennai");
      await page.getByText("தமிழ்", { exact: true }).click();
      await expect(field).toContainText(tamil[0]);
      await noLeaks();
      await field.click();
      const list = dialog.locator(".locList button");
      await expect(list).toHaveText(tamil);
      const search = dialog.getByRole("searchbox");
      for (const [q, index] of [
        ["கோவை", 1],
        [" trichy ", 3],
        ["தஞ்சை", 5],
        ["COIMBATORE", 1],
        ["திருச்சி", 3],
      ] as const) {
        await search.fill(q);
        await expect(list).toHaveText([tamil[index]]);
      }
      await list.first().click();
      await expect(field).toContainText(tamil[3]);
      expect(
        await field
          .locator("b")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy();
      await noLeaks();
      await field.click();
      await list.nth(1).click();
      await page.locator(".searchBtn").click();
      await expect(page.locator(".resHead p").first()).toContainText(tamil[1]);
      await page.locator(".save").first().click();
      await page.locator(".timeRow").first().click();
      await expect(dialog).toContainText(tamil[1] + " · இந்திய நேரம்");
      await expect(dialog.locator(".referencePanel")).toContainText(tamil[1]);
      await noLeaks();
      await dialog.getByRole("button", { name: "மூடு", exact: true }).click();
      await page.locator(".whyDate").click();
      await expect(dialog.locator(".referencePanel")).toContainText(tamil[1]);
      await expect(
        dialog.locator('a[href*="geoname-id=1273865"]').first(),
      ).toBeAttached();
      await noLeaks();
      await page.keyboard.press("Escape");
      await page.reload();
      await expect(field).toContainText(tamil[0]);
      await page.locator(".tools button").last().click();
      await expect(dialog.locator("article")).toContainText(tamil[1]);
      await noLeaks();
      await page.keyboard.press("Escape");
      await page.getByText("English", { exact: true }).click();
      await page.locator(".tools button").last().click();
      await expect(dialog.locator("article")).toContainText("Coimbatore");
      await page.keyboard.press("Escape");
      await field.click();
      await expect(list).toHaveText(english);
      await search.fill("சேலம்");
      await expect(list).toHaveText(["Salem"]);
    },
  );
}
test("Coimbatore vehicle links preserve the canonical external city", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Location", { exact: true }).click();
  await page.locator(".locList button").nth(1).click();
  await page.getByText("Occasion", { exact: true }).click();
  await page.getByText("Vehicle purchase", { exact: true }).click();
  await page.getByText("Apply occasion").click();
  await page.locator(".searchBtn").click();
  await page.getByText("தமிழ்", { exact: true }).click();
  await page.locator(".whyDate").click();
  const link = page.locator('.referencePanel a[href*="drishtiapp.in"]');
  await expect(link).toContainText("கோயம்புத்தூர்");
  await expect(link).toHaveAttribute("href", /place=Coimbatore/);
  await expect(page.getByRole("dialog")).not.toContainText(englishLocation);
});
