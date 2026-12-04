const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.SITE_TEST_URL;
if (!base) throw new Error('Set SITE_TEST_URL to the built site.');
const shot=process.env.MOTION_SHOTS;

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
  try{
    for(const [width,height] of [[1440,900],[390,844],[320,568]]){
      const mobile=width<=700;
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      const seen=[];
      const errors=[];
      page.on('request',r=>{if(r.url().endsWith('.mp4'))seen.push(new URL(r.url()).pathname.split('/').pop());});
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base);
      await page.locator('.intro-motion-frame').waitFor({timeout:15000});
      const query='[data-intro-motion] video';
      assert.equal(await page.locator('.intro-image').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
      assert.match(await page.locator('.intro-art').evaluate(el=>getComputedStyle(el).maskImage),/radial-gradient/);
      assert.ok(await page.locator('.intro-skip').evaluate(el=>!el.closest('.intro-screen')));

      const cta=page.locator('[data-cta=hero-primario]');
      const location=await cta.boundingBox();
      assert.ok(location.y+location.height<height);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual([...new Set(seen)],[mobile?'legatto-abertura-motion-m.mp4':'legatto-abertura-motion.mp4']);
      assert.ok(await page.locator(query).evaluate(video=>video.paused&&video.muted&&video.currentTime<1));
      if(shot)await page.screenshot({path:shot+'/'+width+'-start.png'});
      const edge = await page.locator('.intro-stage').boundingBox();
      const solutions = await page.locator('#solucoes').boundingBox();
      assert.ok(Math.abs(solutions.y - edge.y - edge.height) < 2, 'No empty runway between film and solutions');
      assert.ok(solutions.y < height - 64, 'Solutions should appear in the first viewport');
      const travel = Math.min(245, Math.max(150, height * .26));
      await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),Math.round(travel*.52));
      await page.waitForFunction(q=>document.querySelector(q).currentTime>=2.7,query,{polling:100,timeout:8000});
      assert.ok((await cta.boundingBox()).y < location.y - 40, 'Normal scroll is not pinned');
      if(shot)await page.screenshot({path:shot+'/'+width+'-mid.png'});
      await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),Math.ceil(travel));
      await page.waitForFunction(q=>document.querySelector(q).currentTime>7.2,query,{polling:100,timeout:8000});
      if(shot)await page.screenshot({path:shot+'/'+width+'-end.png'});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.waitForFunction(q=>document.querySelector(q).currentTime<1,query,{polling:100,timeout:8000});
      await page.locator('.intro-skip').click();
      assert.equal(new URL(page.url()).hash,'#solucoes');
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(q=>!document.querySelector(q).hasAttribute('src'),query,{polling:100,timeout:8000});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    for (const js of [true,false]) {
      const page=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:js,reducedMotion:'reduce'});
      const clips=[];
      page.on('request',r=>{if(r.url().endsWith('.mp4'))clips.push(r.url());});
      await page.goto(base);
      assert.ok(await page.locator('.intro-image img').evaluate(el=>el.naturalWidth>0));
      assert.equal(await page.locator('.intro-motion-on').count(),0);
      assert.deepEqual(clips,[]);
      await page.close();
    }
    console.log('PASS: opening film advances and rewinds with scroll; CTA, skip, reduced motion and still fallback verified.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
