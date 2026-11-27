import puppeteer from "puppeteer-core";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = "/Users/family/.local/share/vellum/assistants/vellum-spry-vole-7twl1m/.vellum/workspace/scratch/freezer-shots";
const BASE = "http://localhost:8080";
const LEAGUE = process.argv[2];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--force-device-scale-factor=2"],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 940, deviceScaleFactor: 2 });

async function shot(name) {
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log("shot", name);
}

await page.goto(`${BASE}/`, { waitUntil: "networkidle2" });
await shot("01-landing");

await page.goto(`${BASE}/login`, { waitUntil: "networkidle2" });
await page.type("#email", "demo@freezer.dev");
await page.type("#password", "freezer123");
await Promise.all([
  page.waitForNavigation({ waitUntil: "networkidle2", timeout: 20000 }).catch(() => {}),
  page.click("button[type=submit]"),
]);
await page.waitForSelector(".league-card", { timeout: 20000 });
console.log("url after login", page.url());
await shot("02-dashboard");

await page.goto(`${BASE}/leagues/${LEAGUE}`, { waitUntil: "networkidle2" });
await page.waitForSelector(".matchup-bar", { timeout: 20000 });
await page.waitForFunction(() => !document.body.innerText.includes("0.0\n0.0"), { timeout: 10000 }).catch(() => {});
await shot("03-league-live");

const tabs = await page.$$(".tab");
for (const tab of tabs) {
  const label = await page.evaluate((el) => el.textContent, tab);
  if (label?.trim() === "Roster") {
    await tab.click();
    break;
  }
}
await page.waitForSelector(".slot-row", { timeout: 15000 });
await shot("04-roster");

const tabs2 = await page.$$(".tab");
for (const tab of tabs2) {
  const label = await page.evaluate((el) => el.textContent, tab);
  if (label?.trim() === "Standings") {
    await tab.click();
    break;
  }
}
await shot("05-standings");

const mobile = await browser.newPage();
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true });
await mobile.goto(`${BASE}/leagues/${LEAGUE}`, { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 1800));
await mobile.screenshot({ path: `${OUT}/06-league-mobile.png` });
console.log("shot 06-league-mobile");

const cookies = await page.cookies();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
console.log("console errors so far:", errors.length);

await browser.close();
