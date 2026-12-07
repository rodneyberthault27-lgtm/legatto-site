const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SITE_TEST_URL;
const shots = process.env.UX_SHOTS;
if (!base) throw new Error('Set SITE_TEST_URL to the built site.');
(async () => {
  const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
  try {
    for (const width of [320,390,768,1440]) {
      const page=await browser.newPage({viewport:{width,height:900},isMobile:width<=700,hasTouch:width<=700,reducedMotion:'reduce'});
      const errors=[],metrics=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/googletagmanager|google-analytics|facebook\.net/.test(r.url()))metrics.push(r.url());});
      await page.goto(base,{waitUntil:'load'});
      const unsure = new URL(await page.locator('.audience-help a').getAttribute('href'));
      assert.equal(unsure.hostname,'wa.me');
      assert.match(unsure.searchParams.get('text'), /gostaria de orientação/);
      await page.goto(base.replace(/#.*$/,'')+'#prioridades');
      await page.locator('[data-priority=saude]').click();
      const suggested=new URL(await page.locator('#priority-link').getAttribute('href'));
      assert.match(suggested.searchParams.get('text'),/saúde/);
      assert.equal(await page.locator('[data-priority=saude]').getAttribute('aria-pressed'),'true');
      const links=await page.locator('[data-service-details]').evaluateAll(links=>links.map(a=>a.href));
      for (const url of links) {
        await page.goto(url,{waitUntil:'load'});
        assert.equal(await page.locator('.service-index a').count(),4);
        assert.equal(await page.locator('.related-services a').count(),4);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.equal(await page.locator('h1').count(),1);
        if (shots && url.includes('plano-saude') && [390,1440].includes(width))await page.screenshot({path:shots+'/service-'+width+'.png'});
        const link=page.locator('.service-index a[href="#comparar"]');
        await link.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.activeElement.id==='scope-title',null,{polling:100});
        assert.equal(new URL(page.url()).hash,'#comparar');
        assert.ok(await page.locator('.service-index a').first().evaluate(el=>el.offsetHeight>=44));
        await page.locator('.service-index a[href="#duvidas"]').click();
        await page.locator('.accordion summary').first().focus();
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.accordion details[open]').count(),1);
        assert.equal(await page.locator('.service-prep').evaluate(el=>el.open),false);
        await page.locator('.service-prep summary').click();
        assert.equal(await page.locator('.service-prep li:visible').count(),3);
        const contacts=await page.locator('[data-service-contact]').evaluateAll(xs=>xs.map(a=>a.href));
        if (url.includes('plano-saude')) {
          assert.equal(contacts.length,1);
          assert.equal(await page.locator('.service-introduction .button').getAttribute('href'),'#para-quem');
          assert.equal(await page.locator('.saude-route-link').count(),2);
        } else {
          assert.equal(contacts.length,2);
          assert.equal(contacts[0],contacts[1]);
        }
        assert.equal(new URL(contacts[0]).hostname,'wa.me');
      }
      if (width<=960) {
        const menu=page.locator('.menu-toggle');
        await menu.focus();
        await page.keyboard.press('Enter');
        assert.equal(await menu.getAttribute('aria-expanded'),'true');
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        assert.equal(await menu.evaluate(el=>el===document.activeElement),true);
      }
      await page.goto(new URL('privacidade.html',base).href);
      assert.match(await page.locator('main').innerText(),/sessão desta aba/);
      assert.deepEqual(metrics,[]);
      assert.deepEqual(errors,[]);
      await page.close();
    }
    const plain=await browser.newPage({viewport:{width:320,height:720},javaScriptEnabled:false});
    await plain.goto(new URL('plano-saude.html',base).href);
    assert.equal(await plain.locator('.main-nav a').first().isVisible(),true);
    assert.equal(await plain.locator('.service-index a:visible').count(),4);
    assert.equal(await plain.evaluate(()=>document.documentElement.scrollWidth),320);
    await plain.goto(new URL('sobreviva.html',base).href);
    assert.equal(await plain.locator('h1').innerText(),'Sobreviva ao Mês');
    await plain.close();
    console.log('PASS: homepage wayfinding, all 5 journeys, keyboard landmarks, contextual contact and no-JS navigation.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
