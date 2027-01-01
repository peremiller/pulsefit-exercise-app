const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.PULSEFIT_TEST_URL || "http://127.0.0.1:5173";
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const width of [320,390,1280]) {
      for (const colorScheme of ["light","dark"]) {
        const context = await browser.newContext({viewport:{width,height:850},colorScheme});
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await page.goto(base + "/library", {waitUntil:"domcontentloaded"});
        await page.waitForSelector("#exerciseSearch");
        await page.waitForTimeout(350);
        if (errors.length) console.log("PAGE ERROR", width, colorScheme, errors);
        assert.equal(new URL(page.url()).pathname,"/library");
        assert.equal(await page.locator('[data-target="library"]').getAttribute("aria-current"),"page");
        await page.locator('[data-target="progress"]').click();
        assert.equal(new URL(page.url()).pathname,"/progress");
        await page.goBack();
        assert.equal(new URL(page.url()).pathname,"/library");
        await page.goForward();
        assert.equal(new URL(page.url()).pathname,"/progress");
        await page.reload();
        assert.equal(await page.locator('[data-target="progress"]').getAttribute("aria-current"),"page");
        assert.equal(await page.locator(".skip-link").count(),1);
        const widthOk = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2);
        if (!widthOk) {
          const details = await page.evaluate(() => [...document.querySelectorAll("body *")].filter(el => {
            const rect=el.getBoundingClientRect();
            return rect.width>0 && (rect.right>innerWidth+2 || rect.left< -2);
          }).slice(0,12).map(el => ({tag:el.tagName,cls:String(el.className).slice(0,70),right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width)})));
          console.log("OVERFLOW DETAILS",width,colorScheme,details);
        }
        assert.equal(widthOk,true, "horizontal overflow "+width+" "+colorScheme);
        await page.goto(base + "/plan#movementRhythm");
        await page.locator("#movementRhythm").waitFor();
        assert.equal(await page.locator("[data-rhythm-days] article").count(), 7);
        const range = await page.locator("[data-rhythm-range]").textContent();
        await page.getByRole("button", {name:"Next week"}).click();
        assert.notEqual(await page.locator("[data-rhythm-range]").textContent(), range);
        await page.getByRole("button", {name:"Previous week"}).click();
        assert.equal(await page.locator("[data-rhythm-range]").textContent(), range);
        await page.getByRole("radio", {name:"Pain or discomfort"}).check();
        assert.match(await page.locator("[data-rhythm-advice]").textContent(), /skip tennis and walking pad/);
        await page.getByRole("radio", {name:"Tired or busy"}).check();
        assert.match(await page.locator("[data-rhythm-advice]").textContent(), /Nothing needs to be made up/);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true);
        await page.reload();
        assert.equal(await page.locator("#movementRhythm input:checked").count(), 0);
        await page.locator('[data-target="today"]').click();
        await page.locator("#movementToday a").click();
        assert.equal(new URL(page.url()).hash, "#movementRhythm");
        assert.equal(await page.locator('[data-target="plan"]').getAttribute("aria-current"), "page");
        await page.locator("#dailyScheduleDate").fill("2027-01-06");
        assert.match(await page.locator("[data-daily-suggestion]").textContent(), /tennis/i);
        await page.locator("#dailyActivityName").fill("Synthetic tennis");
        await page.locator("#dailyActivityTime").fill("18:30");
        await page.getByRole("button",{name:"Save activity",exact:true}).click();
        assert.match(await page.locator("[data-daily-entries]").textContent(),/Synthetic tennis/);
        await page.getByRole("button",{name:"Next day",exact:true}).click();
        assert.equal(await page.locator("#dailyScheduleDate").inputValue(),"2027-01-07");
        assert.doesNotMatch(await page.locator("[data-daily-entries]").textContent(),/Synthetic tennis/);
        await page.reload();
        await page.locator("#dailyScheduleDate").fill("2027-01-06");
        await page.getByRole("button",{name:"Edit Synthetic tennis",exact:true}).click();
        await page.locator("#dailyActivityName").fill("Synthetic rest");
        await page.getByRole("button",{name:"Save changes",exact:true}).click();
        await page.getByRole("button",{name:"Rest / skip Synthetic rest",exact:true}).click();
        assert.match(await page.locator("[data-daily-entries]").textContent(),/Rest \/ skipped/);
        await page.getByRole("button",{name:"Remove Synthetic rest",exact:true}).click();
        assert.doesNotMatch(await page.locator("[data-daily-entries]").textContent(),/Synthetic rest/);
        await page.getByRole("button",{name:"Undo removal"}).click();
        assert.match(await page.locator("[data-daily-entries]").textContent(),/Synthetic rest/);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true);
        await page.evaluate(() => localStorage.removeItem("pf_daily_schedule_v1"));
        await page.evaluate(() => localStorage.setItem("pulsefit2","{invalid-backup"));
        await page.reload();
        await page.locator('[data-water="250"]').count();
        await page.locator('[data-target="today"]').click();
        await page.locator('[data-water="250"]').click();
        assert.equal(await page.evaluate(() => localStorage.getItem("pulsefit2")),"{invalid-backup");
        const toast = await page.locator("#toast").textContent();
        assert.match(toast, /not fully saved/i);
        assert.deepEqual(errors,[], "uncaught errors "+width+" "+colorScheme);
        await context.close();
        console.log("PASS viewport="+width+" theme="+colorScheme+" routes, history, preservation, status");
      }
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err);process.exitCode=1; });
