const fs = require("fs"),
  A = require("astronomy-engine");
const file = "../data/panchangam-2027.json";
if (fs.existsSync(file) && !process.argv.includes("--rebuild")) {
  console.log("Keeping existing local almanac");
  process.exit(0);
}
const data = JSON.parse(fs.readFileSync("../data/rules.json"));
const positions = [];
const start = Date.parse("2026-12-25T00:00Z");
for (let t = start; t <= Date.parse("2028-01-08T00:00Z"); t += 3600000) {
  const date = new Date(t),
    sun = A.SunPosition(date),
    moon = A.EclipticGeoMoon(date),
    eq = A.EquatorFromVector(
      sun.vec ? A.RotateVector(A.Rotation_ECT_EQD(date), sun.vec) : null,
    );
  const offset =
    23.857092 + (0.013968 * (t - Date.UTC(2000, 0, 1, 12))) / 31557600000;
  positions.push(
    [
      sun.elon - offset,
      moon.lon - offset,
      15 * (A.SiderealTime(date) - eq.ra),
      eq.dec,
    ].map((n) => +n.toFixed(7)),
  );
}
data.start = start / 1000;
data.positions = positions;
data.locations = [];
fs.writeFileSync(file, JSON.stringify(data));
