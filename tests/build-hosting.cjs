const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'dist', file), 'utf8');
const build = site => execFileSync(process.execPath, ['scripts/build-static.cjs'], {
  cwd: root, env: { ...process.env, SITE_URL: site }, stdio: 'pipe'
});

// Catches ignoring the deployment base path or leaking the original host into metadata.
try {
  fs.mkdirSync(path.join(root, 'dist'), {recursive:true});
  fs.writeFileSync(path.join(root, 'dist/seguro-auto.html'), 'stale page');
  build('https://rodneyberthault27-lgtm.github.io/legatto-site/');
  for (const file of ['index.html', 'seguro-vida.html', 'privacidade.html', 'sobreviva.html']) {
    const html = read(file);
    const suffix = file === 'index.html' ? '' : file;
    assert.ok(html.includes(`rel="canonical" href="https://rodneyberthault27-lgtm.github.io/legatto-site/${suffix}"`), 'Canonical must use deployment URL: ' + file);
    assert.ok(html.includes('content="https://rodneyberthault27-lgtm.github.io/legatto-site/assets/'), 'Share image must use deployment URL');
  }
  assert.ok(read('sitemap.xml').includes('<loc>https://rodneyberthault27-lgtm.github.io/legatto-site/seguro-vida.html</loc>'));
  assert.ok(read('robots.txt').includes('Sitemap: https://rodneyberthault27-lgtm.github.io/legatto-site/sitemap.xml'));
  assert.ok(!fs.existsSync(path.join(root, 'dist/seguro-auto.html')), 'Old Auto page cannot survive rebuild');
  assert.doesNotMatch(read('sitemap.xml'), /seguro-auto/);
  for (const file of fs.readdirSync(path.join(root, 'dist')).filter(x => /\.(html|js)$/.test(x))) {
    assert.doesNotMatch(read(file), /seguro[\s%-]+auto|meu carro|data-priority="auto"/i, file);
  }
  assert.match(read('index.html'), /class="particle-label" src="assets\/legatto-assinatura\.webp"/);
  const market = read('index.html').match(/<section class="market-brands[\s\S]*?<\/section>/)?.[0] || '';
  const groups = [...market.matchAll(/<h3>([^<]+)<\/h3><ul class="brand-grid">([\s\S]+?)<\/ul>/g)].map(([, label, cards])=>[
    label, [...cards.matchAll(/<span>([^<]+)<\/span>/g)].map(([, name])=>name)
  ]);
  assert.deepEqual(groups, [
    ['Vida', ['Zurich','Azos','MetLife','MAG Seguros']],
    ['Saúde', ['Omint','Alice','SulAmérica','Bradesco Saúde','Amil','Seguros Unimed']]
  ]);
  const cards = [...market.matchAll(/<li class="brand-card"[^>]*>([\s\S]*?)<\/li>/g)];
  assert.equal(cards.length, 10, 'A seção deve conter as dez marcas selecionadas');
  for (const [, card] of cards) {
    assert.equal((card.match(/<img class="official-logo" /g) || []).length, 1, 'Cada cartão deve ter um logotipo');
  }
  const logoTags = [...market.matchAll(/<img class="official-logo" src="([^"]+)"[^>]*>/g)];
  assert.equal(logoTags.length, 10, 'Cada cartão deve carregar sua marca localmente');
  for (const [, logo] of logoTags) {
    assert.match(logo, /^assets\/brands\/[a-z0-9][a-z0-9-]*\.(?:svg|png|webp)$/, 'Logotipo deve ser um arquivo local: ' + logo);
    const file = fs.statSync(path.join(root, 'dist', logo));
    assert.ok(file.isFile() && file.size > 0, logo);
  }
  assert.match(market, /não indica vínculo comercial específico/);
  assert.match(read('index.html'), /<h1[^>]*>Seguro de vida e<br><em[^>]*>planos de saúde/);
  const canonicalHost = 'https://www.legattoseguros.com.br';
  build(canonicalHost);
  const titles = new Set();
  for(const route of ['', 'seguro-vida.html', 'plano-saude.html', 'seguro-empresarial.html', 'seguro-profissional.html', 'seguro-patrimonio.html', 'privacidade.html', 'sobreviva.html']){
    const html = read(route || 'index.html');
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), 'unique title: '+route);
    titles.add(title);
    assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1, 'one H1: '+route);
    assert.ok(html.includes('rel="canonical" href="'+canonicalHost+'/'+route+'"'), 'canonical: '+route);
    assert.ok(html.includes('content="'+canonicalHost+'/assets/'), 'share image: '+route);
    assert.ok(read('sitemap.xml').includes('<loc>'+canonicalHost+'/'+route+'</loc>'), 'sitemap: '+route);
    if(route.startsWith('seguro-')||route==='plano-saude.html'){
      assert.match(html, /"@type":"BreadcrumbList"/);
      assert.ok(html.includes('"item":"'+canonicalHost+'/'+route+'"'));
    }
  }
  build('https://rodneyberthault27-lgtm.github.io/legatto-site/');
  const errorPage = read('404.html');
  assert.ok(errorPage.includes('href="/legatto-site/styles.css?'));
  assert.ok(errorPage.includes('href="/legatto-site/index.html#solucoes"'));
  assert.ok(errorPage.includes('src="/legatto-site/assets/legatto-assinatura.webp"'));
  assert.ok(fs.existsSync(path.join(root, 'dist/.nojekyll')));
  build('');
  assert.ok(read('seguro-vida.html').includes('href="https://legatto-consultoria.rodead.chatgpt.site/seguro-vida.html"'), 'Default Sites build must remain supported');
  assert.ok(read('404.html').includes('href="/styles.css?'), 'Root-domain 404 must retain root paths');
  console.log('PASS: project-path hosting, metadata, sitemap, robots, 404, and default Sites build.');
} finally {
  build('');
}
