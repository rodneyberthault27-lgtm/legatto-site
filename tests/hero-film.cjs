const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, process.env.TEST_DIST ? '../dist' : '..');
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', ({ '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' })[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});
const launch = { executablePath: process.env.CHROME_EXECUTABLE || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined), headless: true };
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = process.env.SITE_TEST_URL || 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    browser = await chromium.launch(launch);
    for (const [width,height,mobile] of [[1440,900,false],[390,844,true]]) {
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
      const requests=[];
      page.on('request',request=>{if (new URL(request.url()).pathname.endsWith('.mp4')) requests.push(path.basename(new URL(request.url()).pathname));});
      await page.goto(base,{waitUntil:'load'});
      assert.deepEqual(requests,[]);
      const intro=page.locator('.intro');
      assert.equal(await intro.evaluate(el=>getComputedStyle(el).position),'static');
      assert.ok(await intro.evaluate(el=>el.offsetHeight<innerHeight));
      await page.locator('.film-fold summary').click();
      assert.deepEqual(requests,[]);
      await page.locator('[data-play]').click();
      const video=page.locator('.film-player video');
      await page.waitForFunction(()=>document.querySelector('.film-player video').currentTime > .15);
      assert.deepEqual([...new Set(requests)],[mobile?'hero-filme-m.mp4':'hero-filme.mp4']);
      assert.equal(await video.getAttribute('controls'),'');
      await page.locator('.film-fold summary').click();
      await page.waitForFunction(()=>document.querySelector('.film-player video').paused);
      assert.equal(await video.isVisible(),false);
      await page.close();
    }
    console.log('PASS: film is opt-in, loads the correct clip, plays with controls and stops on close.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
