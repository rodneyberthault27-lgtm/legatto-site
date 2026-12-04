const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SITE_TEST_URL;
if (!base) throw new Error('Set SITE_TEST_URL to the root of the built site.');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true });
  try {
    for (const [width, height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900]]) {
      const page = await browser.newPage({ viewport: {width,height} });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base, { waitUntil: 'load' });
      assert.equal(await page.locator('body.legatto-home').count(), 1);
      assert.equal(await page.locator('main section').evaluateAll(sections => sections.map(el => el.id).filter(Boolean).join(',')),
        'inicio,solucoes,como-funciona,sobre,desafio,conteudo-editorial,duvidas,prioridades,contato');
      assert.equal(await page.locator('.solution-card').count(), 5);
      assert.equal(await page.locator('.solution-card a').count(), 5);
      const logos = page.locator('.market-brands img.official-logo');
      assert.equal(await logos.count(), 9);
      await logos.evaluateAll(images => images.forEach(img => img.loading = 'eager'));
      await page.waitForFunction(() => [...document.querySelectorAll('.market-brands img')].every(img => img.naturalWidth > 0));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.ok(await page.locator('[data-cta=hero-primario]').isVisible());
      if (width === 390) {
        const toggle = page.locator('.menu-toggle');
        await toggle.click();
        await page.locator('.main-nav').getByText('Soluções',{exact:true}).click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        assert.equal(new URL(page.url()).hash,'#solucoes');
        await page.getByRole('link',{name:'Ver detalhes: Família e renda'}).click();
        assert.equal(new URL(page.url()).pathname.endsWith('/seguro-vida.html'),true);
        assert.equal(await page.locator('h1').count(),1);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('PASS: home flow, 5 solution links, mobile menu, 9 fixed official logos, and no overflow at 320–1440px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
