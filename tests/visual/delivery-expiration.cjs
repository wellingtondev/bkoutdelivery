const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');

(async () => {
  const browser = await chromium.launch({ channel:'chrome', headless:true });
  try {
    for (const width of [1440,390]) {
      const page = await browser.newPage({ viewport:{width,height:900}, timezoneId:'America/Sao_Paulo' });
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.clock.install({time:new Date('2026-11-03T21:59:50-03:00')});
      await page.goto('http://127.0.0.1:4204/entregador');
      await page.locator('.job').first().waitFor();
      assert.equal(await page.locator('.job').count(),2);
      assert.equal(await page.locator('.route-stop').count(),2);
      const history=await page.locator('.history').innerText();
      await page.clock.fastForward(31000);
      await page.waitForFunction(()=>document.querySelectorAll('.job').length===0);
      assert.equal(await page.locator('.route-stop').count(),0);
      assert.equal(await page.locator('.history').innerText(),history);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}: 21:59 open jobs2, after22 jobs0/routes0, completed history unchanged, no overflow/pageerrors`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
