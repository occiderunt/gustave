// Regenerates the four store/site screenshots and the social card from the
// current frontend build, using the seeded demo pantry.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const OUT = path.resolve(ROOT, "..", "scratch", "gustave-site", "shots");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };
fs.mkdirSync(OUT, { recursive: true });

const server = http.createServer((req, res) => {
  let file = path.join(DIST, decodeURIComponent(new URL(req.url, "http://localhost").pathname));
  if (!path.extname(file)) file = path.join(DIST, "index.html");
  if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const port = 4325;
await new Promise((r) => server.listen(port, r));

const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--hide-scrollbars", "--force-device-scale-factor=2"],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
});
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
await page.waitForSelector(".shelf-tile");
await page.evaluate(() => document.fonts.ready);
await wait(500);

const shot = async (name) => {
  await wait(450);
  await page.screenshot({ path: path.join(OUT, `${name}.webp`), type: "webp", quality: 88 });
  console.log("shot", name);
};
const clickText = async (sel, text) => {
  const ok = await page.evaluate((s, t) => {
    const el = [...document.querySelectorAll(s)].find((e) => (e.textContent || "").includes(t));
    if (!el) return false; el.click(); return true;
  }, sel, text);
  if (!ok) throw new Error(`missing ${text}`);
  await wait(350);
};

await shot("home");
await clickText(".shelf-tile", "Fridge");
await shot("shelf");
await clickText(".row", "Whole milk");
await shot("detail");
await page.click('[aria-label="Edit item"]');
await shot("editor");
await page.click('[aria-label="Close"]');
await wait(250);
await clickText(".tab", "Items");
await shot("items");
await browser.close();

// social card
const b2 = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", defaultViewport: { width: 1200, height: 630 } });
const p2 = await b2.newPage();
await p2.goto("file://" + path.resolve(ROOT, "..", "scratch", "gustave-site", "og.html"));
await p2.evaluate(() => document.fonts.ready);
await wait(600);
await p2.screenshot({ path: path.resolve(ROOT, "..", "scratch", "gustave-site", "og.jpg"), type: "jpeg", quality: 92 });
console.log("shot og");
await b2.close();
server.close();
