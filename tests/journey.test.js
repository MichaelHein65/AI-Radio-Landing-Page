import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";
import { airtimes, localTimes } from "../src/airtimes.js";
import { worldsFor } from "../src/worlds.js";

test("every scheduled show has a landscape, a sample and an envelope", async () => {
  const { shows } = JSON.parse(await readFile("public/data/program.json"));
  const levels = JSON.parse(await readFile("src/levels.json"));
  const worlds = worldsFor(shows, "de");
  const files = JSON.parse(await readFile("src/episodes.json"));
  const archive = await readFile("public/podcast/ai-radio/index.html", "utf8");
  const episodeNames = [...archive.matchAll(/<audio [^>]+src="episodes\/([^"]+)"/g)].map(match => match[1]).reverse();
  assert.equal(worlds.length, 17);
  assert.deepEqual(worlds.map(({key}) => files[key]), episodeNames);
  assert.ok(Object.keys(shows).every(id => worlds.some(world => world.id === id)));
  for (const {key, title, copy} of worlds) {
    assert.ok(title && copy);
    await access("public/assets/worlds/" + key + ".webp");
    await access("public/assets/worlds/" + key + ".mp3");
    assert.equal(levels[key].length, 300);
  }
});

async function openJourney(t, options) {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({ args: ["--mute-audio"] });
  t.after(() => browser.close());
  const page = await browser.newPage({ locale: "de-DE", ...options });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // No external requests or survey submissions during tests.
  await page.route("https://**/*", route => route.abort());
  await page.route("https://ai-radio.cc/stream.mp3**", route => route.fulfill({ path: "public/assets/worlds/jazz.mp3", contentType: "audio/mpeg" }));
  await page.route("**/api/now-playing", route => route.fulfill({ json: { status:"offline" } }));
  await page.addInitScript(() => localStorage.setItem("ai-radio-survey-v1", "1"));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#startTour");
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

test("short trackpad swipes settle at the next or previous chapter, including after momentum", async t => {
  const page = await openJourney(t, { viewport: { width: 1440, height: 900 } });
  await page.mouse.move(600, 350);
  const step = await page.evaluate(() => {
    const tour = document.querySelector(".journey");
    return (tour.offsetHeight - tour.querySelector(".stage").offsetHeight) / tour.querySelectorAll(".chapter").length;
  });
  const landed = index => page.waitForFunction(({index, step}) =>
    Math.abs(scrollY - index * step) <= 1 &&
    document.querySelector(".scene:not([inert])") === document.querySelectorAll(".scene")[index] &&
    document.querySelectorAll(".scene:not([hidden])").length === 1, {index, step});

  await page.mouse.wheel(0, 12);
  await page.waitForFunction(() => window.scrollY > 0);
  await landed(0);
  for (const delta of [3, 10, 22, 18, 12, 8, 4]) await page.mouse.wheel(0, delta);
  await landed(1);
  await page.mouse.wheel(0, step + 65);
  await landed(2);
  await page.mouse.wheel(0, -70);
  await landed(1);
  await page.mouse.wheel(0, -55);
  await landed(0);
  assert.equal(await page.locator(".sample.running").count(), 0);
});

test("journey, audio handoff, language persistence and keyboard access", async t => {
  const page = await openJourney(t, { reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  assert.equal(await page.locator(".nav-links a").count(), 6);
  assert.equal(await page.locator(".chapter .full-show").count(), 17);
  assert.equal(await page.locator(".chapter .read").count(), 15);
  assert.equal(await page.locator(".airtime time[datetime]").count(), 16);
  assert.equal(await page.locator(".on-air:not([hidden])").count(), 1);
  assert.equal(await page.locator("[data-show=baroque] .airtime span").textContent(), "Nur im Archiv");
  const { station } = JSON.parse(await readFile("public/data/program.json"));
  const episodes = JSON.parse(await readFile("src/episodes.json"));
  const links = await page.locator(".chapter .full-show").evaluateAll(nodes => nodes.map(a => [a.textContent.trim(), a.href]));
  assert.deepEqual(links, Object.values(episodes).map(file => ["Ganze Sendung", station.podcastUrl + "episodes/" + file]));
  assert.equal(await page.locator("iframe").count(), 0);
  await page.locator(".scroll-hint").click();
  await page.waitForSelector(".chapter:not([inert])");
  assert.equal(await page.locator(".sample.running").count(), 0);
  await page.locator(".step").first().click();
  await page.locator("#startTour").click();
  await page.waitForSelector(".chapter:not([inert]) .sample.running");
  await page.locator(".step").last().click();
  await page.waitForSelector(".chapter[data-clip$='metal.mp3'] .running");
  await page.locator("#dockPlayToggle").click();
  await page.waitForSelector("#playerDock.is-playing");
  assert.equal(await page.locator(".sample.running").count(), 0);
  await page.locator(".chapter:not([inert]) .sample").click();
  assert.equal(await page.locator("#playerDock.is-playing").count(), 0);
  for (const code of ["en", "fr", "it", "es", "nl", "pl", "sv", "da", "hr", "pt", "de"]) {
    await page.locator(".header-actions summary").first().click();
    await page.locator("[data-locale=" + code + "]").click();
    assert.equal(await page.locator("html").getAttribute("lang"), code);
    const label = await page.locator(".nav-links a:nth-child(2)").innerText();
    assert.equal((await page.locator(".chapter:not([inert]) .full-show").innerText()).trim(), label.trim());
    assert.notEqual(label.trim(), "Podcast");
    assert.equal(await page.evaluate(() => localStorage.getItem("ai-radio-locale")), code);
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    assert.equal(await page.locator(".chapter:not([inert]) h2").textContent(), "Pure Metal");
  }
  await page.locator(".header-actions summary").last().click();
  await page.locator("[data-world='17']").click();
  await page.waitForSelector(".chapter[data-clip$='chanson.mp3']:not([inert])");
  await page.locator(".program-link").click();
  await page.locator("#tableToggle").click();
  assert.equal(await page.locator(".schedule-wrap.is-visible .schedule-row").count(), 24);
  await page.locator(".header-actions summary").first().focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("details[open]").count(), 0);
});

test("the next broadcast is in the future, including across local date boundaries", async () => {
  const config = JSON.parse(await readFile("public/data/program.json"));
  const { live, next } = airtimes(config, Date.parse("2026-12-17T10:35:00Z"));
  assert.equal(live, "01_electronic_depths");
  assert.equal(next.get(live), Date.parse("2026-12-18T02:00:00Z"));
  assert.equal(next.has("baroque"), false);
  assert.match(localTimes("de", "America/Los_Angeles").appointment(next.get(live)), /17\.12.*18:00/);
  assert.match(localTimes("de", "Europe/Berlin").appointment(next.get(live)), /18\.12.*03:00/);
  assert.match(localTimes("de", "Asia/Kathmandu").appointment(next.get(live)), /18\.12.*07:45/);
  assert.equal(airtimes(config, next.get(live)).live, live);
  assert.ok(airtimes(config, next.get(live)).next.get(live) > next.get(live));
});

test("Berlin's weekly 02:00 slot respects both clock changes", () => {
  const config = { weekdays: [{id:"sunday", slots:"default"}], defaultSlots:[{hour:2, show:"special"}] };
  const spring = airtimes(config, Date.parse("2026-03-22T01:00Z"));
  assert.equal(spring.next.get("special"), Date.parse("2026-04-05T00:00Z"));
  const autumn = airtimes(config, Date.parse("2026-10-25T00:30Z"));
  assert.equal(autumn.live, "special");
  assert.equal(autumn.next.get("special"), Date.parse("2026-10-25T01:00Z"));
});
