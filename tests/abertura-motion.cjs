const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.SITE_TEST_URL;
if (!url) throw new Error('Set SITE_TEST_URL to the published or built site.');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
  try {
    for (const [width,height] of [[1440,900],[768,1024],[390,844],[320,568]]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:width<=700,hasTouch:width<=700});
      const clips = [], errors = [];
      page.on('request', r => { if (new URL(r.url()).pathname.endsWith('.mp4')) clips.push(r.url()); });
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url);
      const photo = page.locator('.intro-screen img');
      assert.ok(await photo.evaluate(img => img.complete && img.naturalWidth > 0));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width);
      assert.ok(await page.locator('[data-cta=hero-primario]').evaluate(e => e.getBoundingClientRect().bottom < innerHeight));
      assert.ok(await page.locator('#solucoes').evaluate(e => e.getBoundingClientRect().top < innerHeight));
      if (process.env.MOTION_SHOTS) await page.screenshot({path:process.env.MOTION_SHOTS+'/'+width+'-hero.png'});
      const getTranslation = () => {
        const raw = document.querySelector('.intro-screen img').style.transform;
        return raw ? new DOMMatrix(raw).m42 : 0;
      };
      const ctaTop = (await page.locator('[data-cta=hero-primario]').boundingBox()).y;
      for (const y of [41,133,255,133,41,0]) {
        await page.evaluate(async y => {
          window.scrollTo({top:y,behavior:'instant'});
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        },y);
        const distance = await page.locator('[data-intro-motion]').evaluate(e => e.offsetHeight);
        const expected = Math.min(56,distance*.105)*Math.min(1,y/distance);
        assert.ok(Math.abs(await page.evaluate(getTranslation)-expected)<.15,'Image should track scroll in both directions');
        assert.ok(Math.abs((await page.locator('[data-cta=hero-primario]').boundingBox()).y - (ctaTop-y))<2,'Page must scroll normally');
      }
      await page.goto(url.replace(/#.*$/,'')+'#duvidas');
      const questions = page.locator('#duvidas details');
      const schema = await page.evaluate(() => Array.from(document.querySelectorAll('script[type="application/ld+json"]'), s => JSON.parse(s.textContent)).find(x => x['@type']==='FAQPage').mainEntity);
      assert.equal(await questions.count(),8);
      for (const [i, question] of schema.entries()) {
        const detail = questions.nth(i);
        const summary = detail.locator('summary');
        const content = detail.locator('p');
        assert.ok((await summary.innerText()).includes(question.name));
        if (i % 2) { await summary.focus(); await page.keyboard.press('Enter'); }
        else { await summary.click(); }
        assert.ok(await content.isVisible());
        assert.equal(await content.innerText(), question.acceptedAnswer.text);
        assert.equal(await content.evaluate(e => getComputedStyle(e).color), 'rgb(57, 71, 89)');
        assert.equal(await page.locator('#duvidas details[open]').count(),1);
      }
      await page.locator('#duvidas').scrollIntoViewIfNeeded();
      if (process.env.MOTION_SHOTS) await page.screenshot({path:process.env.MOTION_SHOTS+'/'+width+'-faq.png'});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(() => !document.querySelector('.intro-screen img').style.transform);
      assert.deepEqual(clips,[]);
      assert.deepEqual(errors,[]);
      await page.close();
    }
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844},reducedMotion:'reduce'});
    await plain.goto(url.replace(/#.*$/,'')+'#duvidas');
    assert.ok(await plain.locator('.intro-screen img').evaluate(img => img.naturalWidth > 0));
    await plain.locator('#duvidas summary').first().click();
    assert.ok(await plain.locator('#duvidas details p').first().isVisible(),'FAQ must work without JS');
    await plain.close();
    console.log('PASS: scroll in both directions, mobile and desktop CTA, 8 FAQ answers, reduced motion and no-JS fallback.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode=1; });
