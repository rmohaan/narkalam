import { test, expect } from "@playwright/test";
for (const width of [1440, 1024, 820, 768, 390, 320]) {
  test("calendar layout " + width, async ({ page }, info) => {
    const issues: string[] = [];
    page.on("pageerror", (e) => issues.push(e.message));
    await page.setViewportSize({ width, height: width > 600 ? 1000 : 844 });
    await page.goto("/");
    await expect(page.locator("article").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const brand = page.locator("header .brand");
    await expect(brand).toHaveText("Muhurtham");
    await expect(page).toHaveTitle("Muhurtham · Tamil Panchangam 2027");
    const verse = page.locator("header blockquote");
    await expect(verse).toContainText("பருவத்தோ டொட்ட ஒழுகல் திருவினைத்");
    await expect(verse).toContainText("தீராமை ஆர்க்குங் கயிறு");
    await expect(verse.locator("cite")).toHaveText("— வள்ளுவம் 482");
    await page.screenshot({ path: info.outputPath("layout.png") });
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(await overflow()).toBeFalsy();
    await page
      .getByRole("button", { name: "Save date", exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: /Saved/ }).click();
    await expect(page.getByRole("dialog").locator("article")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await page.getByText("Date range", { exact: true }).click();
    await page.locator(".cal").getByText("15", { exact: true }).click();
    await page.getByText("Apply dates").click();
    await page.getByText("Find times").click();
    await expect(page.locator(".resHead p")).toContainText("15 Jan");
    await page.getByText("தமிழ்", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ta");
    await expect(brand).toHaveText("நற்காலம்");
    await expect(page).toHaveTitle("நற்காலம் · தமிழ் பஞ்சாங்கம் 2027");
    await expect(verse.locator("cite")).toHaveText("— வள்ளுவம் 482");
    await page.evaluate(() => document.fonts.ready);
    expect(await overflow()).toBeFalsy();
    await page.screenshot({ path: info.outputPath("tamil.png") });
    if (width === 390) {
      await page.reload();
      await expect(page).toHaveTitle("நற்காலம் · தமிழ் பஞ்சாங்கம் 2027");
      await expect(brand).toHaveText("நற்காலம்");
      await page.getByRole("button", { name: "English" }).click();
      await expect(page).toHaveTitle("Muhurtham · Tamil Panchangam 2027");
      await expect(brand).toHaveText("Muhurtham");
    }
    expect(issues).toEqual([]);
  });
}
test("change methods and filter individual windows", async ({ page }) => {
  await page.goto("/");
  await page.locator(".calcChoice").click();
  await page
    .getByRole("button", { name: "Vakya · preview", exact: true })
    .click();
  await expect(page.locator(".calcChoice")).toContainText("Vakya");
  await page
    .locator("aside .groupBtn")
    .getByText("Panchangam", { exact: true })
    .click();
  await page.getByText("Horai", { exact: true }).click();
  await page.getByRole("button", { name: "Venus", exact: true }).click();
  await page.getByText("Apply filter").click();
  // The January Venus window is on Thai 1.
  await expect(page.getByText("No matching times")).toBeVisible();
  await page.locator("aside").getByText("Days to avoid").click();
  await page.locator("aside").getByLabel("Karinal").uncheck();
  await page.locator(".timeRow").first().click();
  await page.locator("summary").first().click();
  await expect(page.locator("details[open]")).toContainText("Venus");
});
test("mobile year search, filter and saved window persistence", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByText("Date range", { exact: true }).click();
  await page.getByText("Full year").click();
  await page.getByText("Apply dates").click();
  await page.getByText("Occasion", { exact: true }).click();
  await page.getByText("Marriage", { exact: true }).click();
  await page.getByText("Apply occasion").click();
  await page.getByText("Find times").click();
  await expect(page.locator(".resHead p")).toContainText("31 Dec 2027");
  await page.locator(".mobileBtn").click();
  await page
    .getByRole("dialog")
    .getByText("Panchangam", { exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByText("Nakshatra", { exact: true })
    .click();
  await page.getByText("Use suggestions").click();
  await page.getByText("Apply filter").click();
  await page.getByRole("button", { name: /Show dates/ }).click();
  await expect(page.locator("article").first()).toBeVisible();
  await page.locator(".save").first().click();
  await page.reload();
  await page.getByRole("button", { name: /Saved/ }).click();
  await expect(page.getByRole("dialog").locator("article")).toHaveCount(1);
});
test("API range limits, local time and both methods", async ({ request }) => {
  const get = (method: string, from = "2027-01-15") =>
    request.get(
      "/api/calendar?lat=13.0827&lon=80.2707&zone=Asia%2FKolkata&from=" +
        from +
        "&to=2027-01-15&method=" +
        method,
    );
  const first = await (await get("drik")).json(),
    second = await (await get("vakya")).json();
  expect(first[1].rise).toEqual(second[1].rise);
  expect(first[1].spans).not.toEqual(second[1].spans);
  expect((await get("drik", "2026-12-31")).status()).toBe(400);
  expect((await get("drik", "2027-01-16")).status()).toBe(400);
  expect((await get("unknown")).status()).toBe(400);
});
test("Pakshi input and date details on an iPad-sized viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.locator(".mobileBtn").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Panchangam", { exact: true }).click();
  await dialog.getByText("Pancha Pakshi", { exact: true }).click();
  await dialog.getByText("Use suggestions").click();
  await expect(dialog.getByText("Apply filter")).toBeDisabled();
  await dialog.locator("select").first().selectOption("0");
  await dialog.getByText("Apply filter").click();
  await dialog.getByRole("button", { name: /Show dates/ }).click();
  await page.locator(".timeRow").first().click();
  await expect(dialog.getByText("Why this date matches")).toBeVisible();
  await dialog.locator("summary").first().click();
  await expect(dialog.locator("details[open]")).toContainText(/Ruling|Eating/);
});
