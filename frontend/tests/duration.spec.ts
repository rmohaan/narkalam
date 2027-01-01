import { test, expect } from "@playwright/test";

for (const width of [320, 820, 1440])
  test(
    "Duration inside Tamil details syncs with filters at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.locator(".timeRow").first()).toBeVisible();
      await page.getByText("தமிழ்", { exact: true }).click();
      await page.locator(".timeRow").first().click();
      const dlg = page.getByRole("dialog");
      const min = dlg
        .locator(".explain")
        .getByRole("combobox", { name: "குறைந்தபட்ச நேரம்" });
      await expect(min).toHaveValue("30");
      await expect(min.locator("option")).toHaveText(
        [5, 10, 15, 30, 45, 60, 90, 120, 180].map((x) => x + " நிமிடங்கள்"),
      );
      await min.selectOption("180");
      await expect(dlg.locator(".durationStatus")).toContainText(
        "பொருத்தம் இல்லை",
      );
      await expect(dlg.locator("summary")).toHaveCount(0);
      await expect(
        dlg.getByRole("button", { name: "சேமி", exact: true }),
      ).toBeDisabled();
      await min.selectOption("15");
      await expect(dlg.locator("summary").first()).toBeVisible();
      expect(await dlg.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
      await page.keyboard.press("Escape");
      const mobile = width < 900;
      if (mobile) await page.locator(".mobileBtn").click();
      const panel = mobile ? dlg : page.locator("aside");
      await panel.getByText("நேர விருப்பங்கள்", { exact: true }).click();
      const left = panel.getByRole("combobox", { name: "குறைந்தபட்ச நேரம்" });
      await expect(left).toHaveValue("15");
      await left.selectOption("10");
      if (mobile) await panel.getByRole("button", { name: /நாட்கள் \(/ }).click();
      await page.locator(".timeRow").first().click();
      await expect(min).toHaveValue("10");
    },
  );
test("English duration changes preserve comparison mode and bookmark", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".views button").nth(1).click();
  await page.locator(".save").first().click();
  await page.locator(".timeRow").first().click();
  const dlg = page.getByRole("dialog");
  const min = dlg.locator(".explain select");
  await min.selectOption("5");
  await expect(dlg.locator("summary").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".views button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  const openSaved = async () => {
    await page.locator(".tools button").last().click();
    await dlg.locator(".timeRow").first().click();
    await expect(min).toHaveValue("30");
  };
  await openSaved();
  await min.selectOption("180");
  await expect(dlg.locator(".durationStatus")).toContainText("No times match");
  await min.selectOption("5");
  await expect(dlg.locator("summary").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await openSaved();
});
