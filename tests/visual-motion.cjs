const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' })[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});

(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.SITE_TEST_URL || 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
    const shots=process.env.QA_SHOTS;
    if(shots) fs.mkdirSync(shots,{recursive:true});
    for (const width of [1920,1440,1024,768,390,320]) {
      const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
      await page.goto(base,{waitUntil:'networkidle'});
      await page.waitForFunction(()=>document.querySelector('.intro-image img').naturalWidth>0,null,{polling:100,timeout:8000});
      assert.equal(await page.locator('[data-service-details]:visible').count(),5);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.locator('.particle-label').evaluate(el=>getComputedStyle(el).opacity),'1');
      await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
      await page.waitForFunction(()=>document.querySelector('.scroll-progress span').getBoundingClientRect().width>innerWidth*.9,null,{polling:100,timeout:8000});
      if(shots && [1440,390].includes(width)){
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:path.join(shots,'editorial-'+width+'.png')});
        await page.locator('.audiences').screenshot({path:path.join(shots,'audiences-'+width+'.png'),style:'.site-header,.whatsapp-float{visibility:hidden}'});
      }
      await page.close();
    }
    console.log('PASS: editorial home, readable fallback and working progress at six widths with reduced motion.');
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
