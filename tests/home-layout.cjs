const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SITE_TEST_URL;
if (!base) throw new Error('Set SITE_TEST_URL to the root of the built site.');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true });
  try {
    for (const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900]]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:width<=700,hasTouch:width<=700,reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base,{waitUntil:'load'});
      assert.equal(await page.locator('main>section[id]').evaluateAll(xs=>xs.map(x=>x.id).join(',')),'inicio,solucoes,sobre,conteudo-editorial,duvidas,prioridades,contato');
      assert.deepEqual(await page.locator('.audience-card h3').allTextContents(),['Para você','Para sua família','Para sua empresa']);
      assert.equal(await page.locator('[data-service-details]').count(),5);
      const logos = page.locator('.market-brands img.official-logo');
      assert.equal(await logos.count(),9);
      await logos.evaluateAll(images=>images.forEach(img=>img.loading='eager'));
      await page.waitForFunction(()=>[...document.querySelectorAll('.market-brands img')].every(img=>img.naturalWidth>0),null,{polling:100,timeout:8000});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const cta = page.locator('[data-cta=hero-primario]');
      assert.ok(await cta.evaluate(el=>el.getBoundingClientRect().bottom<innerHeight));
      assert.equal(new URL(await cta.getAttribute('href')).hostname,'wa.me');
      await page.locator('.whatsapp-float').waitFor({state:'hidden',timeout:8000});
      assert.ok(await page.locator('#solucoes').evaluate(el=>el.getBoundingClientRect().top<innerHeight));
      const mobile = width<=700;
      const columns=await page.locator('.audience-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
      assert.equal(columns,mobile?1:3);
      assert.equal(await page.locator('#como-funciona').evaluate(el=>el.open),width>=961);
      if(mobile){
        assert.ok((await page.locator('main').innerText()).trim().split(/\s+/).length < 310);
        assert.equal(await page.locator('.intro-secondary').isVisible(),false);
        const toggle=page.locator('.menu-toggle');
        await toggle.click();
        await page.locator('.main-nav').getByText('Soluções',{exact:true}).click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        assert.equal(new URL(page.url()).hash,'#solucoes');
        await page.locator('#como-funciona summary').click();
        assert.equal(await page.locator('#como-funciona li:visible').count(),3);
        await page.locator('.explore-options details').first().locator('summary').click();
        await page.locator('[data-guide=guia-familia]').click();
        assert.ok(await page.locator('#guia-familia[open]').isVisible());
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!document.querySelector('#guia-familia').open);
        await page.getByRole('link',{name:'Seguro de vida',exact:true}).click();
        assert.ok(new URL(page.url()).pathname.endsWith('/seguro-vida.html'));
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
    await plain.goto(base);
    assert.equal(await plain.locator('.main-nav a[href="#solucoes"]').isVisible(),true);
    assert.equal(await plain.locator('[data-service-details]:visible').count(),5);
    await plain.locator('.film-fold summary').click();
    assert.equal(await plain.getByRole('link',{name:'Abrir o filme'}).isVisible(),true);
    await plain.close();
    console.log('PASS: editorial desktop and mobile flows, 3 audiences, 5 services, 9 logos, accessible menu, guides, method and no overflow at 320–1440px.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
