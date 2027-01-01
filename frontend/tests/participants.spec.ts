import { test, expect } from "@playwright/test";
import {
  defaults,
  personalValues,
  supporting,
  values,
  type Trace,
} from "../app/engine";
test("Coimbatore participant exceptions, Pakshi and hard exclusions across events", async ({
  request,
}) => {
  const filters = {
    ...defaults,
    from: "11:45",
    to: "12:00",
    min: 15,
    birth: 11,
    rasi: 5,
    bird: 1,
    lagna: 5,
    second: 23,
    secondRasi: 11,
    secondBird: 4,
    secondLagna: 10,
    ashtama: true,
  };
  const { rules } = await (await request.get("/api/config")).json();
  async function check(overrides: object = {}, event = 5) {
    const data = {
      city: "Coimbatore",
      from: "2027-02-18",
      to: "2027-02-18",
      event,
      filters: { ...filters, ...overrides },
    };
    const result = await request.post("/api/explain", { data });
    expect(result.ok()).toBeTruthy();
    return await result.json();
  }
  const result = await check();
  expect(result.rows).toHaveLength(1);
  const s = result.trace[0].span;
  expect(personalValues(s, filters, rules)).toMatchObject({
    tara: { count: 24, position: 6, exception: false },
    house: 11,
    chandra: true,
  });
  const other = supporting(filters);
  expect(personalValues(s, other, rules)).toMatchObject({
    tara: { count: 12, position: 3, exception: true },
    house: 5,
    exception: true,
    chandra: true,
  });
  expect([values(s, filters, rules).pak, values(s, other, rules).pak]).toEqual([
    2, 4,
  ]);
  expect(
    (await check({ supportPak: true, selected: { pak: [0, 1] } })).trace[0]
      .failed,
  ).toEqual(expect.arrayContaining(["supportPak", "filter-pak"]));
  expect(
    (await check({ balamExceptions: false, requireSupport: false })).rows,
  ).toHaveLength(1);
  for (let event = 0; event < rules.events.length; event++) {
    const strict = await check({ balamExceptions: false }, event);
    expect(strict.trace[0].failed).toEqual(
      expect.arrayContaining(["second", "partnerChandra"]),
    );
    const hard = await check(
      { second: 13, requireSupport: false, relaxed: true },
      event,
    );
    expect(hard.trace.every((x: Trace) => x.failed.includes("partner22"))).toBe(
      true,
    );
    expect(
      (
        await check(
          { second: 12, secondPada: 4, requireSupport: false, relaxed: true },
          event,
        )
      ).trace[0].failed,
    ).toContain("partner88");
  }
});
test("Profiles swap, save and clear independently of bookmarks", async ({
  page,
}) => {
  await page.goto("/");
  const a = page.locator("aside");
  await a.getByText("Personal details", { exact: true }).click();
  await a.getByLabel("Birth Nakshatra").selectOption("11");
  await a.getByRole("button", { name: /Supporting participant/ }).click();
  await a.getByLabel("Partner’s star").selectOption("23");
  await a.getByLabel("Partner’s Rasi").selectOption("11");
  await a.getByLabel("Partner’s bird").selectOption("4");
  await a.getByText("Switch roles").click();
  await expect(a.getByLabel("Birth Nakshatra")).toHaveValue("23");
  await expect(a.getByLabel("Partner’s star")).toHaveValue("11");
  await a.getByText("Save profiles on this device").click();
  await page.reload();
  await a.getByText("Personal details", { exact: true }).click();
  await expect(a.getByLabel("Birth Rasi")).toHaveValue("11");
  await expect(a.getByLabel("Birth bird")).toHaveValue("4");
  await expect(a.getByLabel("Partner’s star")).toHaveValue("11");
  await a.getByText("Forget saved profiles").click();
  await expect(a.getByLabel("Birth Nakshatra")).toHaveValue("0");
  expect(
    await page.evaluate(() => localStorage.getItem("muhurtham.birth.v1")),
  ).toBeNull();
});
