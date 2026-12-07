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
      assert.equal(await page.locator('main>section[id]').evaluateAll(xs=>xs.map(x=>x.id).join(',')),'inicio,sobre,solucoes,duvidas,exemplos,conteudo-editorial,contato');
      assert.deepEqual(await page.locator('.audience-card h3').allTextContents(),['Quero rever meu plano ou proteger minha renda','Minha família depende da minha renda','Quero cuidar da saúde da minha equipe']);
      assert.equal(await page.locator('[data-service-details]:visible').count(),5);
      const cards = await page.locator('#solucoes .audience-card').evaluateAll(nodes=>nodes.map(card=>{
        const box=el=>el.getBoundingClientRect();
        const head=box(card.querySelector('header'));
        const cta=box(card.querySelector('.audience-contact'));
        return {structure:[...card.children].map(x=>x.tagName).join(','),height:box(card).height,head:head.height,cta:cta.top,list:box(card.querySelector('.audience-direct-links')).top};
      }));
      assert.ok(cards.every(card=>card.structure==='HEADER,A,UL'));
      if(width>700){
        for(const key of ['height','head','cta','list']){
          assert.ok(Math.max(...cards.map(c=>c[key]))-Math.min(...cards.map(c=>c[key]))<2,key);
        }
      }
      assert.match(await page.locator('#sobre').innerText(),/Na primeira conversa/);
      const contacts = await page.locator('[data-cta=solucao-whatsapp]').evaluateAll(links => links.map(link => {
        const url = new URL(link.href);
        return [link.dataset.ctaId, url.hostname, url.pathname, url.searchParams.get('text'), link.target];
      }));
      assert.deepEqual(contacts.map(([id])=>id), ['pessoal','familia','empresa','orientacao']);
      const topics = [/meu plano de saúde/, /financeiramente minha família/, /benefícios para minha equipe/, /não sei por onde começar/i];
      for (let i = 0; i < contacts.length; i++) {
        const [,host,path,message,target] = contacts[i];
        assert.equal(host,'wa.me');
        assert.equal(path,'/5511971371823');
        assert.match(message,topics[i]);
        assert.equal(target,'_blank');
      }
      if(process.env.HOME_SHOTS && (width===390 || width===1440)){
        await page.locator('#sobre').scrollIntoViewIfNeeded();
        await page.locator('#sobre').screenshot({path:process.env.HOME_SHOTS+'/'+width+'-vagner.png'});
        await page.locator('#solucoes').screenshot({path:process.env.HOME_SHOTS+'/'+width+'-solucoes.png'});
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      }
      const logos = page.locator('.market-brands img.official-logo');
      assert.equal(await logos.count(),7);
      assert.equal(await page.locator(".market-brands .brand-card").count(),16);
      await logos.evaluateAll(images=>images.forEach(img=>img.loading='eager'));
      await page.waitForFunction(()=>[...document.querySelectorAll('.market-brands img')].every(img=>img.naturalWidth>0),null,{polling:100,timeout:8000});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const cta = page.locator('[data-cta=hero-primario]');
      assert.ok(await cta.evaluate(el=>el.getBoundingClientRect().bottom<innerHeight));
      assert.equal(new URL(await cta.getAttribute('href')).hostname,'wa.me');
      assert.match(new URL(await cta.getAttribute('href')).searchParams.get('text'),/Site: in.cio/i);
      assert.match(await cta.innerText(),/Falar com o Vagner/);
      const click=await cta.evaluate(el=>new Promise(resolve=>{
        document.addEventListener('legatto:whatsapp-click',e=>resolve(e.detail),{once:true});
        el.addEventListener('click',e=>e.preventDefault(),{once:true});
        el.click();
      }));
      assert.deepEqual(click,{page:'index.html',cta:'hero-primario',route:'geral'});
      assert.equal(await page.locator('.whatsapp-float').isVisible(), true);
      assert.match(await page.locator('.whatsapp-float').innerText(),/Vamos conversar/);
      assert.ok(await page.locator('.intro-shortcuts a').first().evaluate(el=>el.getBoundingClientRect().top<innerHeight));
      const mobile = width<=700;
      const columns=await page.locator('.audience-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
      assert.equal(columns,mobile?1:3);
      assert.equal(await page.locator('.consultor-steps li:visible').count(),3);
      assert.equal(await page.locator('#solucoes #prioridades').count(),1);
      assert.deepEqual(await page.locator('.intro-shortcuts a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),['seguro-vida.html','plano-saude.html','seguro-empresarial.html']);
      if(mobile){
        assert.ok((await page.locator('main').innerText()).trim().split(/\s+/).length < 500);
        assert.equal(await page.locator('.intro-secondary').isVisible(),true);
        const toggle=page.locator('.menu-toggle');
        await toggle.click();
        await page.locator('.main-nav').getByText('Soluções',{exact:true}).click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        assert.equal(new URL(page.url()).hash,'#solucoes');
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
    for(const width of [320,1440]){
      const compare=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
      const versions=[];
      for(const variant of ['a','b']){
        const address=new URL(base);address.searchParams.set('teste',variant);
        await compare.goto(address.href);
        const contact=compare.locator('[data-cta=hero-primario]');
        versions.push({label:await contact.locator('[data-hero-contact-label]').innerText(),url:await contact.getAttribute('href'),box:await contact.boundingBox()});
      }
      assert.deepEqual(versions.map(x=>x.label),['Falar no WhatsApp','Conversar com o Vagner']);
      assert.equal(versions[0].url,versions[1].url);
      assert.ok(versions.every(x=>x.box.width<=width));
      assert.equal(versions[0].box.height,versions[1].box.height);
      await compare.close();
    }
    const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
    await plain.goto(base);
    assert.equal(await plain.locator('.main-nav a[href="#solucoes"]').isVisible(),true);
    assert.equal(await plain.locator('.audience-contact:visible').count(),3);
    assert.equal(await plain.locator('[data-service-details]:visible').count(),5);
    await plain.locator('.film-fold summary').click();
    assert.equal(await plain.getByRole('link',{name:'Abrir o filme'}).isVisible(),true);
    await plain.close();
    console.log('PASS: editorial desktop and mobile flows, 3 audiences, 5 services, 16 brand cards, accessible menu, guides, method and no overflow at 320–1440px.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
