import { test, expect } from "@playwright/test";
import {
  defaults,
  matches,
  mismatchLimit,
  type Trace,
  type Filters,
} from "./baseline9";
test("Strict personal checks, allowed mismatch boundaries and immutable exclusions", async ({
  request,
}) => {
  const { rules } = await (await request.get("/api/config")).json();
  const start = Date.parse("2027-02-18T00:00Z") / 1000;
  const span = [
    start,
    start + 3600,
    7,
    13,
    3,
    3,
    11,
    1,
    1,
    4,
    0,
    4,
    2,
    0,
    0,
    2,
    23,
  ];
  const day = {
    date: "2027-02-18",
    previous: start - 86400,
    rise: start,
    set: start + 43200,
    next: start + 86400,
    spans: [span],
  };
  function run(filters: Partial<Filters>, spans = [span], event = 0) {
    const trace: Trace[] = [];
    const { rows } = matches(
      [
        { ...day, date: "2027-02-17", spans: [] },
        { ...day, spans },
      ],
      { ...defaults, from: "00:00", to: "01:00", ...filters },
      rules,
      event,
      "UTC",
      "Test",
      trace,
    );
    return { time: rows[0]?.times[0], trace };
  }
  expect([4, 5, 9, 10, 15, 19, 20, 25].map(mismatchLimit)).toEqual([
    0, 1, 1, 2, 3, 3, 4, 4,
  ]);
  expect(run({}).time).toBeDefined();
  for (const filter of [
    { birth: 7 },
    { second: 7 },
    { rasi: 2 },
    { selected: { rasi: [1] } },
  ]) {
    expect(run(filter).time).toBeUndefined();
    expect(run({ ...filter, relaxed: true }).time?.mismatches).toHaveLength(1);
  }
  const f = { relaxed: true, birth: 7, rasi: 2, second: 7 };
  expect(run(f).time?.mismatches).toEqual(["chandra", "personal", "second"]);
  expect(run({ ...f, selected: { rasi: [1] } }).time).toBeUndefined();
  expect(
    run({ ...f, selected: { rasi: [1], star: [7], phase: [1], month: [11] } })
      .time?.mismatches,
  ).toHaveLength(4);
  expect(
    run({
      ...f,
      selected: { rasi: [1], star: [8], phase: [1], month: [11], yoga: [3] },
    }).time,
  ).toBeUndefined();
  expect(run({ relaxed: true, rasi: 8, ashtama: true }).time).toBeUndefined();
  expect(
    run({ relaxed: true, selected: { rasi: [2] }, omit: { rasi: true } }).time,
  ).toBeUndefined();
  const blocked = span.slice();
  blocked[10] = 1;
  expect(run({ relaxed: true }, [blocked]).time).toBeUndefined();
  const moola = span.slice();
  moola[2] = 19;
  expect(run({ relaxed: true }, [moola], 5).time).toBeUndefined();
  const early = span.slice(),
    late = span.slice();
  early[1] = late[0] = start + 1800;
  late[2] = 8;
  expect(run({ birth: 7 }, [early, late]).time?.start).toBe(start + 1800);
  expect(run({ birth: 7, min: 31 }, [early, late]).time).toBeUndefined();
});
test("A saved star filters automatically and relaxed windows identify their mismatches", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "muhurtham.birth.v1",
      JSON.stringify({ birth: 1, half: 0, bird: -1, rasi: 1, second: 0 }),
    ),
  );
  await page.goto("/");
  const box = page
    .locator("aside")
    .getByRole("checkbox", { name: /few mismatches/ });
  await expect(box).not.toBeChecked();
  const sidebar = page.locator("aside");
  await sidebar.getByText("Personal details", { exact: true }).click();
  const exceptions = sidebar.getByRole("switch", { name: "Balam exceptions" });
  await expect(exceptions).toBeChecked();
  await exceptions.click();
  await expect(
    page.getByText("No matching times", { exact: true }),
  ).toBeVisible();
  await box.check();
  await page
    .locator(".timeRow")
    .filter({ has: page.locator(".mismatch") })
    .first()
    .click();
  const window = page
    .locator("details")
    .filter({ has: page.locator("summary .mismatch") })
    .first();
  await window.locator("summary").click();
  await expect(window.locator("p.mismatch")).toContainText(
    /Tara Balam|Chandra Balam/,
  );
  await page.keyboard.press("Escape");
  await box.uncheck();
  await expect(
    page.getByText("No matching times", { exact: true }),
  ).toBeVisible();
});
