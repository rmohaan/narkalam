import { test, expect } from "@playwright/test";
import { defaults, personalValues } from "../app/engine";

test("Personal values follow the pada, birth star and partner star", () => {
  const s = Array(17).fill(0);
  s[2] = 3;
  s[12] = 1;
  const f = { ...defaults, birth: 22, second: 3, rasi: 6 };
  expect(personalValues(s, f)).toEqual({
    moon: 1,
    house: 8,
    chandra: false,
    tara: { position: 9, good: true },
    partner: { position: 1, good: false },
  });
  s[12] = 2;
  expect(personalValues(s, f)).toMatchObject({ moon: 2, house: 9 });
});

test("Time details show all birds and missing inputs on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  for (const tamil of [false, true]) {
    if (tamil) await page.getByText("தமிழ்", { exact: true }).click();
    await page.locator(".timeRow").first().click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("summary").first().click();
    const rows = dialog.locator("details[open] .criterion");
    await expect(
      rows.filter({ hasText: tamil ? "பஞ்சபட்சி" : "Pancha Pakshi" }),
    ).toHaveCount(5);
    await expect(
      rows.filter({ hasText: tamil ? "ஜென்ம ராசியை" : "Enter birth Rasi" }),
    ).toHaveCount(2);
    await expect(rows).toHaveCount(28);
    expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
      true,
    );
    await page.keyboard.press("Escape");
  }
});

test("Time details calculate personal values without enabling filters", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("aside")
    .getByText("Personal details", { exact: true })
    .click();
  for (const label of ["Birth Nakshatra", "Birth Paksha", "Birth Rasi"])
    await page.locator("aside").getByLabel(label).selectOption("1");
  await page.locator(".timeRow").first().click();
  await page.locator("summary").first().click();
  const rows = page.locator("details[open] .criterion");
  await expect(rows.filter({ hasText: "Pancha Pakshi" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "Vulture" })).toContainText(
    /Ruling|Eating|Walking|Sleeping|Death/,
  );
  await expect(rows.filter({ hasText: "Tara Balam" })).toContainText(
    /\([1-9]\) · /,
  );
  await expect(rows.filter({ hasText: "Chandra Balam" })).toContainText(
    /House \d/,
  );
  await expect(rows.filter({ hasText: "Chandrashtamam" })).toContainText(
    /Yes|No/,
  );
});
