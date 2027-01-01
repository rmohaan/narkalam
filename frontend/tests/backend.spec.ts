import { test, expect } from "@playwright/test";
import { defaults, type Trace } from "../app/engine";
import { matches as before, type Day } from "./baseline9";
import { profile } from "../app/classify";

test("Strict 22nd star and 88th quarter on the live server", async ({
  request,
}) => {
  const query = {
    city: "Chennai",
    event: 5,
    from: "2027-02-18",
    to: "2027-02-18",
  };
  async function check(input: object) {
    const data = {
      ...query,
      filters: { ...defaults, relaxed: true, ...input },
    };
    const res = await request.post("/api/explain", { data });
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    const search = await (await request.post("/api/search", { data })).json();
    expect(search.rows).toEqual(body.rows);
    return body;
  }
  const ordinary = await check({});
  expect(ordinary.rows).toHaveLength(1);
  const blocked = await check({ birth: 13, pada: 1 });
  expect(blocked.rows).toHaveLength(0);
  expect(
    blocked.trace.every((x: Trace) => x.failed.includes("vainasikha")),
  ).toBeTruthy();
  for (const pada of [0, 1, 2, 3, 4]) {
    const r = await check({ birth: 12, pada });
    for (const x of r.trace as Trace[]) {
      const q = x.span[12];
      expect(x.failed.includes("pada88")).toBe(
        pada === 0 ? q <= 3 : pada === q + 1,
      );
    }
  }
  const uncertain = await check({ birth: 12, pada: 0 });
  expect(
    uncertain.trace.some((x: Trace) => x.failed.includes("pada88")),
  ).toBeTruthy();
  expect(
    uncertain.rows[0].times[0].parts.every((s: number[]) => s[12] === 4),
  ).toBeTruthy();
  expect((await check({ birth: 12, pada: 1 })).rows).toHaveLength(1);
  const duplicate = await check({ selected: { star: [7] } });
  expect(duplicate.checks).toBe(ordinary.checks);
  for (const invalid of [
    { city: "Mumbai" },
    { filters: { ...defaults, pada: 5 } },
    { event: 22 },
  ]) {
    expect(
      (
        await request.post("/api/search", {
          data: { ...query, filters: defaults, ...invalid },
        })
      ).status(),
    ).toBe(400);
  }
});

test("Production search vs frozen engine across all Chennai profiles", async ({
  request,
}) => {
  test.setTimeout(180000);
  const { rules } = await (await request.get("/api/config")).json();
  const from = "2027-01-01",
    to = "2027-12-31",
    zone = "Asia/Kolkata",
    city = "Chennai";
  for (const method of ["drik", "vakya"]) {
    const days: Day[] = await (
      await request.get("/api/calendar", {
        params: { from, to, method, zone, lat: 13.0827, lon: 80.2707 },
      })
    ).json();
    for (const event of [
      5,
      ...rules.events
        .map((e: { id: number }) => e.id)
        .filter((i: number) => i !== 5),
    ])
      for (const custom of [false, true]) {
        const f = {
          ...defaults,
          method,
          custom,
          karinal: false,
          thaniya: false,
        };
        for (const filters of [
          f,
          profile(f, rules, event),
          {
            ...f,
            subha: false,
            reference: false,
            block: 31,
            selected: { rasi: [1, 4, 7] },
            prefer: { rasi: true },
          },
        ]) {
          const res = await request.post("/api/search", {
            data: { city, event, from, to, filters },
          });
          expect(res.status()).toBe(200);
          const data = await res.json();
          // These profiles have no tolerance. The sole change to the frozen
          // evaluator's inputs is the extra vehicle Tithi.
          const oracle = event === 5 ? structuredClone(rules) : rules;
          if (event === 5) oracle.events[5].tithi.push(12);
          const expected = before(
            days,
            filters,
            oracle,
            event,
            zone,
            city,
          ).rows;
          const intervals = (row: {
            times: { start: number; end: number }[];
          }) => row.times.map((w) => [w.start, w.end]);
          const key = [method, event, custom, filters.subha].join("/");
          expect(
            data.rows.map((row: any) => [row.date, intervals(row)]),
            key,
          ).toEqual(expected.map((row) => [row.day.date, intervals(row)]));
        }
      }
  }
});
test("Birth Pada selection and bilingual targets, privacy of popup preview", async ({
  page,
}) => {
  await page.goto("/");
  const aside = page.locator("aside");
  await aside.getByText("Personal details", { exact: true }).click();
  await aside.getByLabel("Birth Nakshatra").selectOption("1");
  await expect(aside.locator(".strictRule")).toContainText("Shravana (4)");
  await aside.getByLabel("Birth Pada").selectOption("2");
  await expect(aside.locator(".strictRule")).toContainText("Dhanishta (1)");
  await expect(aside.locator(".strictRule")).not.toContainText("Shravana (4)");
  await aside.getByLabel("Birth Nakshatra").selectOption("2");
  await expect(aside.getByLabel("Birth Pada")).toHaveValue("0");
  await aside.getByLabel("Birth Nakshatra").selectOption("0");
  await page.locator(".timeRow").first().click();
  const dlg = page.getByRole("dialog");
  await dlg.locator("summary").first().click();
  let posts = 0;
  page.on("request", (r) => {
    if (r.method() === "POST") posts++;
  });
  const pane = dlg.locator("details[open]").first();
  await pane
    .getByRole("combobox", { name: "Birth Nakshatra", exact: true })
    .selectOption("1");
  await pane
    .getByRole("combobox", { name: "Birth Pada", exact: true })
    .selectOption("2");
  await expect(pane).toContainText("Dhanishta (1)");
  await pane
    .getByRole("button", { name: /88th Pada/ })
    .first()
    .click();
  await expect(pane.locator(".reasonSources a").last()).toHaveAttribute(
    "href",
    /Muhurta/,
  );
  await pane.getByText("This popup only").click();
  await page.keyboard.press("Escape");
  expect(posts).toEqual(0);
  await page.getByText("தமிழ்", { exact: true }).click();
  await aside.getByLabel("ஜென்ம நட்சத்திரம்").selectOption("1");
  await expect(aside.locator(".strictRule")).toContainText("88வது பாதம்");
});

test("Partner exclusions remain mandatory in the comparison API", async ({
  request,
}) => {
  for (const method of ["drik", "vakya"]) {
    const queries = [0, 1, 2].map((secondPada) => ({
      city: "Coimbatore",
      from: "2027-02-18",
      to: "2027-02-18",
      event: 2,
      filters: {
        ...defaults,
        method,
        second: 13,
        secondPada,
        subha: false,
        relaxed: true,
      },
    }));
    const res = await request.post("/api/compare", { data: queries });
    expect(res.status()).toBe(200);
    for (const decision of await res.json()) {
      expect(decision.keys).toContain("partner22");
      expect(decision.keys).toContain("partner88");
      for (const segment of decision.trace as Trace[]) {
        expect(segment.failed.includes("partner22")).toBe(
          segment.span[2] === 7,
        );
        expect(segment.tolerated).not.toContain("partner22");
        expect(segment.tolerated).not.toContain("partner88");
      }
      for (const row of decision.rows)
        for (const window of row.times)
          expect(window.parts.every((s: number[]) => s[2] !== 7)).toBeTruthy();
    }
  }
});

test("The inspector explains the 22nd star under relaxed settings", async ({
  page,
}) => {
  await page.goto("/");
  const aside = page.locator("aside");
  await aside.getByText("Personal details", { exact: true }).click();
  await aside.getByLabel("Birth Nakshatra").selectOption("13");
  await aside.getByRole("checkbox", { name: /few mismatches/ }).check();
  await page.locator(".whyDate").click();
  const dlg = page.getByRole("dialog");
  await dlg.locator("input[type=date]").fill("2027-02-18");
  await expect(dlg).toContainText("Guru Pushya");
  const rule = dlg
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "Vainasikha" }) })
    .first();
  await rule.locator("summary").click();
  await expect(rule).toContainText("Always exclude Punarvasu");
  await expect(rule.locator("summary")).toContainText("Blocked");
  await expect(dlg.locator(".compareChoices button").first()).toContainText(
    "No qualifying time",
  );
});

test("Conditional Dwadashi honours Drik, duration, birth and Pakshi checks", async ({
  request,
}) => {
  async function check(city: string, extra: object = {}) {
    const data = {
      city,
      event: 5,
      from: "2027-02-18",
      to: "2027-02-18",
      filters: {
        ...defaults,
        birth: 11,
        half: 1,
        bird: 1,
        rasi: 5,
        reference: false,
        ...extra,
      },
    };
    const result = await (await request.post("/api/explain", { data })).json();
    expect(
      (await (await request.post("/api/search", { data })).json()).rows,
    ).toEqual(result.rows);
    return result;
  }
  for (const [city, end] of [
    ["Chennai", "12:22:56"],
    ["Coimbatore", "12:36:08"],
  ]) {
    const result = await check(city);
    const [w] = result.rows[0].times;
    expect(w.start).toBe(Date.parse("2027-02-18T11:43:42+05:30") / 1000);
    expect(w.end).toBe(Date.parse("2027-02-18T" + end + "+05:30") / 1000);
    for (const part of w.parts) {
      expect(part.slice(2, 4)).toEqual([7, 12]);
      expect(w.ratings[part[0]].tithi).toBe("good");
    }
    expect((await check(city, { min: 60 })).rows).toEqual([]);
    const pak = await check(city, {
      selected: { pak: [0, 1] },
      relaxed: true,
      to: "12:22",
    });
    expect(pak.rows).toEqual([]);
    expect(
      pak.trace.some((x: Trace) => x.failed.includes("filter-pak")),
    ).toBeTruthy();
  }
  const overlap = await check("Chennai", { reference: true });
  expect(overlap.rows).toEqual([]);
  expect(
    overlap.trace.some(
      (x: Trace) => x.span[3] === 12 && x.failed.join() === "reference",
    ),
  ).toBeTruthy();
});

test("General keeps vehicle colours for Revati Pada 2 in Tamil and saved details", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByText("Date range", { exact: true }).click();
  await page.locator(".calTitle select").selectOption("1");
  await page.getByText("This month", { exact: true }).click();
  await page.getByText("Apply dates").click();
  await page.getByText("Occasion", { exact: true }).click();
  await page.getByText("Vehicle purchase", { exact: true }).click();
  await page.getByText("Apply occasion").click();
  await page.getByText("Find times").click();
  await expect(page.locator(".vehiclePolicy")).toBeVisible();
  await page.getByText("தமிழ்", { exact: true }).click();
  await page.locator(".views button").nth(1).click();
  await expect(page.locator(".views button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const card = page
    .locator(".dayCard")
    .filter({ has: page.locator(".tile b", { hasText: "11" }) });
  await card.locator(".save").click();
  await card.locator(".timeRow").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".ratingContext")).toContainText("வாகனம் வாங்குதல்");
  const star = dialog
    .locator("button.score.preferred")
    .filter({ hasText: "ரேவதி (2)" })
    .first();
  for (const summary of await dialog.locator("summary").all())
    await summary.click();
  await star.click();
  await expect(dialog.locator(".colourReason")).toContainText("வாகனம் வாங்குதல்");
  await page.reload();
  await page.getByText("English", { exact: true }).click();
  await page.getByRole("button", { name: /Saved/ }).click();
  await dialog.locator(".timeRow").click();
  await expect(dialog.locator(".ratingContext")).toContainText(
    "Vehicle purchase",
  );
  const min = dialog.locator(".explain select");
  await min.selectOption("15");
  await expect(dialog.locator("summary").first()).toBeVisible();
  for (const summary of await dialog.locator("summary").all())
    await summary.click();
  await expect(
    dialog
      .locator("button.score.preferred")
      .filter({ hasText: "Revati (2)" })
      .first(),
  ).toBeVisible();
});
