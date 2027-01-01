import { test, expect } from "@playwright/test";
import { defaults, personalValues } from "./baseline9";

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
    await expect(rows).toHaveCount(30);
    await expect(
      rows.filter({ hasText: tamil ? "கரிநாள்" : "Karinal" }),
    ).toHaveCount(1);
    await expect(
      rows.filter({ hasText: tamil ? "தனிய நாள்" : "Thaniya Naal" }),
    ).toHaveCount(1);
    expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
      true,
    );
    await page.keyboard.press("Escape");
  }
});

test("Entered birth details automatically require both favourable Balam checks", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("aside")
    .getByText("Personal details", { exact: true })
    .click();
  for (const label of ["Birth Nakshatra", "Birth Paksha", "Birth Rasi"])
    await page
      .locator("aside")
      .getByLabel(label)
      .selectOption(label === "Birth Nakshatra" ? "2" : "1");
  await page.locator(".timeRow").first().click();
  await page.locator("summary").first().click();
  const rows = page.locator("details[open] .criterion");
  await expect(rows.filter({ hasText: "Pancha Pakshi" })).toHaveCount(1);
  await expect(rows.filter({ hasText: "Vulture" })).toContainText(
    /Ruling|Eating|Walking|Sleeping|Death/,
  );
  await expect(rows.filter({ hasText: "Tara Balam" })).toContainText(
    /\([24689]\) · Favourable/,
  );
  await expect(rows.filter({ hasText: "Chandra Balam" })).toContainText(
    /House \d+ · Favourable/,
  );
  await expect(rows.filter({ hasText: "Chandrashtamam" })).toContainText(
    /Yes|No/,
  );
});

test("Preview does not save, explicit save persists, forget removes", async ({
  page,
}) => {
  await page.goto("/");
  const open = async () => {
    await page.locator(".timeRow").first().click();
    await page.locator("summary").first().click();
  };
  const pane = page.locator("details[open]").first();
  await open();
  for (const color of ["good", "neutral", "bad"])
    await expect(
      pane.locator(".criterion .score." + color).first(),
    ).toBeVisible();
  await pane
    .getByRole("combobox", { name: "Birth Nakshatra" })
    .selectOption("2");
  await pane.getByRole("combobox", { name: "Birth Paksha" }).selectOption("1");
  await pane.getByRole("combobox", { name: "Birth Rasi" }).selectOption("5");
  await expect(
    pane.locator(".criterion").filter({ hasText: "Pancha Pakshi" }),
  ).toHaveCount(1);
  await expect(pane).toContainText("Vulture");
  await expect(pane).toContainText(/House \d/);
  await pane.getByText("This popup only").click();
  await page.keyboard.press("Escape");
  await open();
  await expect(pane.getByRole("combobox", { name: "Birth Rasi" })).toHaveValue(
    "0",
  );
  await pane.getByRole("combobox", { name: "Birth bird" }).selectOption("3");
  await pane.getByRole("combobox", { name: "Birth Rasi" }).selectOption("4");
  await pane.getByText("Save and use in search").click();
  await page.reload();
  await page
    .locator("aside")
    .getByText("Personal details", { exact: true })
    .click();
  await expect(page.locator("aside").getByLabel("Birth Rasi")).toHaveValue("4");
  await open();
  await expect(pane.getByRole("combobox", { name: "Birth bird" })).toHaveValue(
    "3",
  );
  await pane.getByText("Forget saved birth details").click();
  await page.reload();
  await open();
  await expect(pane.getByRole("combobox", { name: "Birth Rasi" })).toHaveValue(
    "0",
  );
  await expect(pane.getByRole("combobox", { name: "Birth bird" })).toHaveValue(
    "-1",
  );
});

test("Ratings follow the event, phase and pada", async ({ request }) => {
  const { eventRatings, values } = await import("./baseline9");
  const { rules } = await (await request.get("/api/config")).json();
  const day = {
    date: "2027-02-18",
    previous: 0,
    rise: 60,
    set: 780,
    next: 1440,
    spans: [],
  };
  const s = [120, 180, 10, 2, 6, 3, 1, 1, 1, 0, 0, 4, 1, 0, 0, 11, 2];
  function tones(event: number) {
    return eventRatings(rules, {
      day,
      settings: defaults,
      event,
      times: [],
      zone: "Asia/Kolkata",
      city: "Chennai",
    })(s, values(s, defaults, rules));
  }
  expect(tones(4).rasi).toBe("bad");
  expect(tones(5)).toMatchObject({
    rasi: "neutral",
    hora: "good",
    kar: "preferred",
  });
  expect(tones(1).star).toBe("bad");
  s[12] = 2;
  expect(tones(1).star).toBe("preferred");
  s[3] = 17;
  expect(tones(5).hora).toBe("bad");
});

test("All 168 month ratings, date exceptions and Chennai vehicle example", async ({
  request,
}) => {
  const { eventRatings, values } = await import("./baseline9");
  const { rules } = await (await request.get("/api/config")).json();
  const normal = "ggnn gngg nggg".replaceAll(" ", "");
  const expected = [
    normal,
    "gpgbgbngbpgg",
    normal,
    "ppbbpbppbpbb",
    "ggnbgbggbggg",
    "ggnbgbggbggg",
    "ggnbgbggbpgn",
    "ggnbgbggbpgn",
    normal,
    "ggggggggbggb",
    normal,
    normal,
    normal,
    normal,
  ];
  const s = [120, 180, 7, 12, 2, 3, 11, 1, 4, 0, 0, 4, 3, 0, 0, 2, 2];
  function check(event: number, date = "2027-02-18", city = "Chennai") {
    const day = {
      date,
      previous: 0,
      rise: 60,
      set: 780,
      next: 1440,
      spans: [],
    };
    return eventRatings(rules, {
      day,
      settings: defaults,
      event,
      times: [],
      zone: "Asia/Kolkata",
      city,
    })(s, values(s, defaults, rules));
  }
  expect(check(5)).toMatchObject({
    month: "good",
    kar: "good",
    yoga: "good",
    hora: "preferred",
    star: "preferred",
  });
  for (let i = 0; i < 14; i++) {
    const codes = Array.from({ length: 12 }, (_, j) => {
      s[6] = j + 1;
      return check(i).month[0];
    }).join("");
    expect(codes, rules.events[i].en).toBe(expected[i]);
  }
  s[6] = 6;
  expect(check(5, "2027-10-09")).toMatchObject({
    month: "preferred",
    civil: "bad",
  });
  expect(check(5, "2027-10-09", "London").month).toBe("bad");
  s[6] = 1;
  expect(check(6, "2027-05-09").month).toBe("preferred");
});

test("Every value opens a sourced reason on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  await page.locator(".timeRow").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("summary").first().click();
  const buttons = dialog.locator("details[open] .criterion button.score");
  expect(await buttons.count()).toBeGreaterThanOrEqual(28);
  for (const button of await buttons.all()) {
    await button.click();
    await expect(dialog.locator(".colourReason")).toContainText(
      "Why this colour?",
    );
    await expect(dialog.locator(".reasonSources a").first()).toHaveAttribute(
      "href",
      /^https:/,
    );
    expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
      true,
    );
    await button.click();
  }
});
