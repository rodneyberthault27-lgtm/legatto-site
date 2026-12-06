
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseDir=path.resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.replace(/^[/]/,'')||'index.html';
  const target=path.resolve(baseDir,name);
  if(!target.startsWith(baseDir+path.sep)){res.writeHead(403);return res.end()}
  const file=fs.createReadStream(target);
  file.on('error',()=>{res.statusCode=404;res.end()});
  file.on('open',()=>{res.setHeader('content-type',mime[path.extname(target)]||'application/octet-stream');file.pipe(res)});
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.SITE_TEST_URL || 'http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true});
    for(const width of [320,390,768,1440,1920]){
      const page=await browser.newPage({viewport:{width,height:830},hasTouch:width<700,reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base);
      const scenes=page.locator('[data-scene-controls]');
      const picture=page.locator('.intro-image');
      assert.equal(await picture.locator('img:visible').count(),1);
      assert.equal(await scenes.locator('output').textContent(),'Família · 1/4');
      for(const [name,num] of [['Saúde',2],['Renda',3],['Equipe',4],['Família',1]]){
        await scenes.getByRole('button',{name:'Próxima imagem'}).click();
        await page.waitForFunction(([n,i])=>document.querySelector('[data-scene-controls] output').textContent===n+' · '+i+'/4',[name,num]);
        assert.equal(await picture.locator('img:visible').count(),1);
        assert.ok(await picture.locator('img:visible').evaluate(el=>el.complete&&el.naturalWidth>0));
      }
      await scenes.getByRole('button',{name:'Imagem anterior'}).focus();
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(()=>document.querySelector('[data-scene-controls] output').textContent==='Equipe · 4/4');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await scenes.locator('[data-scene-toggle]').isVisible(),false);
      const channels=page.locator('#contato .contact-channel');
      assert.equal(await channels.count(),2);
      assert.equal(await page.locator('#emails-legatto a[href^="mailto:"]').count(),3);
      await channels.first().scrollIntoViewIfNeeded();
      const whatsappCard=await channels.first().boundingBox();
      const emailCard=await channels.last().boundingBox();
      assert.ok(whatsappCard && emailCard && emailCard.x+emailCard.width<=width);
      if(width<=700) assert.ok(emailCard.y>=whatsappCard.y+whatsappCard.height);
      else assert.ok(Math.abs(emailCard.y-whatsappCard.y)<2 && emailCard.x>=whatsappCard.x+whatsappCard.width);
      const groups=page.locator('.brand-grid');
      assert.equal(await groups.locator('img').count(),9);
      assert.ok(await groups.evaluateAll(grids=>grids.every(g=>Math.abs(g.getBoundingClientRect().right-g.lastElementChild.getBoundingClientRect().right)<2)));
      await page.locator('[data-glimpse]').scrollIntoViewIfNeeded();
      assert.equal(await page.locator('[data-glimpse]').evaluate(x=>x.classList.contains('glimpse-play')),false);
      const faq=page.locator('#duvidas summary').first();
      await faq.scrollIntoViewIfNeeded();
      await faq.click();
      assert.equal(await faq.locator('..').evaluate(x=>x.open),true);
      const float=page.getByRole('link',{name:'Vamos conversar no WhatsApp com a Legatto'});
      assert.match(await float.getAttribute('href'),/^https:\/\/wa\.me\/5511971371823/);
      for(const where of [0,900,99999]){
        await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),where);
        const box=await float.boundingBox();
        assert.ok(box&&box.y>0&&box.y+box.height<=830&&box.x+box.width<=width);
      }
      assert.ok(await page.locator('#duvidas').evaluate(faq=>Boolean(faq.compareDocumentPosition(document.querySelector('#conteudo-editorial')) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await page.locator('[data-priority=saude]').click();
      assert.match(await page.locator('#priority-result').innerText(),/coparticipação/);
      assert.equal(await page.locator('#priority-guide').getAttribute('href'),'plano-saude.html');
      await page.locator('[data-priority=renda]').click();
      assert.equal(await page.locator('#priority-guide').getAttribute('href'),'seguro-profissional.html');
      await page.reload();
      assert.equal(await page.locator('[data-priority=renda]').getAttribute('aria-pressed'),'true');
      assert.match(await page.locator('#exemplos').innerText(),/Exemplos fictícios/);
      assert.equal(await page.locator('#exemplos summary').count(),3);
      await page.locator('#exemplos summary').first().click();
      assert.ok(await page.locator('#exemplos').getByRole('link',{name:'Ver como revisar meu plano'}).isVisible());
      const compare = page.locator('#solucoes').getByRole('link',{name:'Comparar planos de saúde'});
      assert.equal(await compare.isVisible(),true);
      assert.match(await page.locator('.consultor-first').innerText(),/sem precisar enviar documentos/);
      await compare.focus();
      assert.ok(await compare.evaluate(el=>el===document.activeElement));
      await page.keyboard.press('Enter');
      await page.waitForURL('**/plano-saude.html');
      assert.equal(await page.locator('#primeiro-plano').isVisible(),true);
      assert.equal(await page.locator('#revisar-plano').isVisible(),true);
      await page.goBack();
      assert.deepEqual(errors,[]);
      if(process.env.LEG_SHOTS&&[390,1440].includes(width)){
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.screenshot({path:path.join(process.env.LEG_SHOTS,'hero-'+width+'.png')});
        await page.locator('.market-brands').screenshot({path:path.join(process.env.LEG_SHOTS,'marcas-'+width+'.png'),style:'.site-header,.whatsapp-float{visibility:hidden}'});
        await page.locator('.explore').screenshot({path:path.join(process.env.LEG_SHOTS,'motion-'+width+'.png'),style:'.site-header,.whatsapp-float{visibility:hidden}'});
      }
      await page.close();
    }
    const moving=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
    await moving.goto(base);
    const sceneLabel=moving.locator('[data-scene-controls] output');
    const toggle=moving.locator('[data-scene-toggle]');
    assert.equal(await toggle.getAttribute('aria-label'),'Pausar carrossel');
    assert.match(await sceneLabel.textContent(),/1\/4$/);
    await moving.waitForFunction(()=>document.querySelector('[data-scene-controls] output').textContent.endsWith('2/4'),null,{timeout:8500});
    assert.equal(await sceneLabel.getAttribute('aria-live'),'off');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-label'),'Reproduzir carrossel');
    await moving.mouse.move(0,0);
    await moving.waitForTimeout(5100);
    assert.match(await sceneLabel.textContent(),/2\/4$/);
    await moving.locator('[data-glimpse]').scrollIntoViewIfNeeded();
    await moving.waitForFunction(()=>document.querySelector('[data-glimpse]').classList.contains('glimpse-play'));
    await moving.close();
    const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
    await plain.goto(base);
    assert.equal(await plain.locator('[data-scene-controls]').isVisible(),false);
    assert.equal(await plain.locator('.intro-image img:visible').count(),1);
    assert.ok(await plain.getByRole('link',{name:'Comparar planos de saúde'}).isVisible());
    for(const f of ['plano-saude.html','privacidade.html','sobreviva.html']){
      await plain.goto(new URL(f,base).href);
      const float=plain.getByRole('link',{name:'Vamos conversar no WhatsApp com a Legatto'});
      assert.ok(await float.isVisible());
      assert.match(await float.getAttribute('href'),/^https:\/\/wa\.me\/5511971371823/);
    }
    await plain.close();
    console.log('PASS: 4 cenas, teclado, 9 logos sem lacunas, motion normal/reduzido, FAQ e WhatsApp persistente; 320 a 1920 px.');
  } finally {
    if(browser)await browser.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
