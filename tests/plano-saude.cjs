const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SITE_TEST_URL;
if (!base) throw new Error('Set SITE_TEST_URL to the built site.');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE, headless:true});
  const url = new URL('plano-saude.html', base).href;
  try {
    for (const width of [320,390,768,1440]) {
      const page = await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', error=>errors.push(error.message));
      assert.equal((await page.goto(url)).status(),200);
      assert.equal(await page.locator('h1').innerText(),'Planos e Seguros de Saúde');
      assert.match(await page.locator('.service-intro').innerText(),/rede de atendimento, carência e coparticipação/);
      const cta = page.getByRole('link',{name:'Quero revisar meu plano com o Vagner'}).first();
      assert.ok((await cta.boundingBox()).y+(await cta.boundingBox()).height <850);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.locator('form').count(),0);
      if (process.env.SAUDE_SHOTS && [390,1440].includes(width)) await page.screenshot({path:process.env.SAUDE_SHOTS+'/'+width+'-topo.png'});
      const jump = page.getByRole('link',{name:'Vou contratar meu primeiro plano'});
      await jump.focus(); await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.activeElement.id==='primeiro-plano-title');
      assert.equal(new URL(page.url()).hash,'#primeiro-plano');
      const links = await page.locator('.saude-route-link').evaluateAll(xs=>xs.map(x=>x.href));
      assert.equal(links.length,2);
      for(const [i, href] of links.entries()) {
        const u = new URL(href);
        assert.equal(u.origin,'https://wa.me');
        assert.equal(u.pathname,'/5511971371823');
        assert.match(u.searchParams.get('text'),i===0?/meu primeiro plano de saúde/:/Já tenho um plano de saúde/);
      }
      assert.notEqual(links[0],links[1]);
      assert.equal(await cta.getAttribute('href'),links[1]);
      if (process.env.SAUDE_SHOTS && [390,1440].includes(width)) await page.locator('.saude-paths').screenshot({path:process.env.SAUDE_SHOTS+'/'+width+'-caminhos.png'});
      await page.locator('.service-index a[href="#duvidas"]').click();
      await page.locator('.accordion summary').first().click();
      assert.ok(await page.locator('.accordion details p').first().isVisible());
      assert.deepEqual(errors,[]);
      await page.close();
    }
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:850}});
    await plain.goto(url);
    assert.equal(await plain.locator('.saude-route-link:visible').count(),2);
    await plain.locator('a[href="#primeiro-plano"]').click();
    assert.equal(new URL(plain.url()).hash,'#primeiro-plano');
    await plain.close();
    console.log('PASS: primeiro plano e revisão, mensagem distinta, foco por teclado, 320–1440 px e funcionamento sem JavaScript.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
