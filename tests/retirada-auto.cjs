const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../dist');
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',mp4:'video/mp4',xml:'text/xml'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  const type=types[path.extname(file).slice(1)]||'application/octet-stream';
  fs.readFile(file,(err,data)=>{res.writeHead(err?404:200,{'Content-Type':err?'text/html; charset=utf-8':type}).end(err?fs.readFileSync(path.join(root,'404.html')):data);});
});
const old=/seguro[\s%-]+auto|meu carro|data-priority="auto"/i;
const luminance=color=>color.match(/\d+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
const contrast=([foreground,background])=>{const a=luminance(foreground),b=luminance(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const base=process.env.SITE_TEST_URL||origin;
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const url=base.replace(/\/$/,'');
      const removed=await page.request.get(url+'/seguro-auto.html');
      assert.ok([404,410].includes(removed.status()),'Direct old Auto URL must no longer be reachable');
      const sitemap=await page.request.get(url+'/sitemap.xml');
      assert.equal(sitemap.status(),200);assert.doesNotMatch(await sitemap.text(),old);
      assert.equal((await page.goto(url+'/',{waitUntil:'load'})).status(),200);
      assert.doesNotMatch(await page.content(),old);
      const logo=await page.locator('.site-header .brand img').evaluate(x=>({source:x.getAttribute('src'),width:x.naturalWidth,filter:getComputedStyle(x).filter,alternate:x.alt}));
      assert.equal(logo.source,'assets/legatto-assinatura.webp');assert.equal(logo.width,804);assert.equal(logo.filter,'none');assert.match(logo.alternate,/Planejamento e Proteção Financeira/);
      const colors=await page.locator('.hero-actions .button').evaluate(x=>[getComputedStyle(x).color,getComputedStyle(x).backgroundColor]);
      assert.equal(colors[1],'rgb(203, 166, 107)');assert.ok(contrast(colors)>=4.5);
      assert.ok(await page.locator('video').evaluateAll(xs=>xs.every(x=>!x.currentSrc)));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const links=await page.locator('[data-service-details]').evaluateAll(xs=>xs.map(x=>x.href));
      assert.equal(links.length,5);
      if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,'home-'+width+'.png')});
      const priority=page.getByRole('button',{name:'Família e renda'});
      await priority.click();
      assert.equal(await priority.getAttribute('aria-pressed'),'true');
      const wa=new URL(await page.locator('#priority-link').getAttribute('href'));
      assert.equal(wa.hostname,'wa.me');assert.match(wa.searchParams.get('text'),/família.*renda/i);
      const faq=page.locator('.accordion summary').first();await faq.click();
      assert.equal(await faq.locator('..').getAttribute('open'),'');
      for(const link of links){const result=await page.request.get(link);assert.equal(result.status(),200);assert.doesNotMatch(await result.text(),old);}
      assert.deepEqual(errors,[]);await page.close();
    }
    console.log('PASS: old Auto URL, sitemap, new logo, contrast, responsive layout, priorities, WhatsApp URL, and FAQ (1440, 390, 320 px).');
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
