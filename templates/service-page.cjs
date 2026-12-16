module.exports = function servicePage(s, { head, header, footer, services, esc, wa, breadcrumb }) {
  const { name, intro, file, image, id } = s;
  const contact = wa(s.message);
  const options = services.filter(option => option.id !== id);
  const routes = s.paths || [];
  const hasRoutes = routes.length > 0;
  const pageHead = head(s.seoTitle || name,intro,file,image).replace('</head>',breadcrumb(name,file)+'</head>');
  return `${hasRoutes ? pageHead.replace('</head>', '<link rel="stylesheet" href="saude.css?v=20261204-planos"></head>') : pageHead}
<body class="site-page service-page${hasRoutes ? ' plano-saude-page' : ''}">
  ${header}
  <main id="conteudo" tabindex="-1">
    <section class="service-hero section-pad" aria-labelledby="service-title">
      <div class="container service-hero-grid">
        <div class="service-introduction">
          <a class="breadcrumb" href="index.html#solucoes">← Todas as soluções</a>
          <p class="eyebrow">${esc(s.label)}</p>
          <h1 id="service-title">${esc(name)}</h1>
          <p class="service-intro">${esc(intro)}</p>
          ${hasRoutes ? '<a class="button button-gold" href="#para-quem">Escolher por onde começar <span aria-hidden="true">↓</span></a>' : `<a class="button button-gold" data-cta="contato-solucao" data-service-contact data-service="${esc(id)}" href="${contact}" target="_blank" rel="noopener">Falar no WhatsApp <span aria-hidden="true">↗</span></a>`}
          <p class="service-note">${hasRoutes ? 'Na primeira conversa, o Vagner entende sua rotina e explica o que vale comparar. Não precisa enviar documentos.' : 'Abre uma mensagem sugerida. Você decide se quer enviar.'}</p>
        </div>
        <figure><img src="assets/${image}" srcset="assets/${image.replace('.webp','-600.webp')} 600w, assets/${image} 1200w" sizes="(max-width:700px) calc(100vw - 40px), (max-width:960px) 45vw, 530px" width="1200" height="800" alt="${esc(s.alt)}" fetchpriority="high"></figure>
      </div>
    </section>
    <nav class="service-index" aria-label="Nesta página">
      <div class="container">
        <a href="#para-quem">${hasRoutes ? 'Por onde começar' : 'Para quem'}</a><a href="#comparar">O que comparar</a><a href="#duvidas">Dúvidas</a><a href="#contato">Como começar</a>
      </div>
    </nav>
    <section id="para-quem"${hasRoutes ? ' tabindex="-1"' : ''} class="service-audience section-pad" aria-labelledby="audience-title">
      ${hasRoutes ? `<div class="container saude-paths">
        <header class="section-heading"><p class="saude-kicker">Encontre seu ponto de partida</p><h2 id="audience-title">Qual é a sua situação?</h2></header>
        <div class="saude-path-grid">${routes.map(route=>`<article class="saude-path" id="${esc(route.id)}" aria-labelledby="${esc(route.id)}-title">
          <p class="saude-kicker">${esc(route.tag)}</p><h3 id="${esc(route.id)}-title">${esc(route.title)}</h3><p>${esc(route.text)}</p>
          <a class="saude-route-link" data-cta="plano-saude-whatsapp" data-cta-id="${esc(route.id)}" href="${wa(route.message)}" target="_blank" rel="noopener">${esc(route.cta)} <span aria-hidden="true">↗</span></a>
        </article>`).join('')}</div>
      </div>` : `<div class="container service-audience-grid">
        <h2 id="audience-title">Para quem faz sentido?</h2>
        <p>${esc(s.audience)}</p>
      </div>`}
    </section>
    <section id="comparar" class="service-scope section-pad" aria-labelledby="scope-title">
      <div class="container">
        <div class="section-heading"><h2 id="scope-title">O que vale comparar</h2></div>
        <div class="service-scope-grid">${s.scope.map(([title,text],i)=>`<article><span class="step-number" aria-hidden="true">0${i+1}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join('')}</div>
        <p class="product-note">As condições, limites e coberturas variam. Consulte os detalhes da proposta antes de contratar.</p>
      </div>
    </section>
    <section id="duvidas" class="service-faq section-pad faq" aria-labelledby="questions-title">
      <div class="container faq-grid">
        <div class="section-heading"><h2 id="questions-title">Perguntas frequentes</h2></div>
        <div class="accordion">${s.faq.map(([question,answer])=>`<details><summary>${esc(question)}<span aria-hidden="true">+</span></summary><p>${esc(answer)}</p></details>`).join('')}</div>
      </div>
    </section>
    <section id="contato" class="service-contact final-cta section-pad" aria-labelledby="service-contact-title">
      <div class="container contact-grid">
        <div>
          <h2 id="service-contact-title">Vamos conversar?</h2>
          <p>Conte o que você precisa. Não é necessário enviar documentos no primeiro contato.</p>
          <details class="service-prep"><summary>O que ajuda na primeira conversa <span aria-hidden="true">+</span></summary><ul>${s.prepare.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></details>
        </div>
        <div class="contact-action">${hasRoutes ? '\n          <a class="saude-return" href="#para-quem">Escolher: primeiro plano ou revisão <span aria-hidden="true">↑</span></a>' : ''}
          <a class="button button-gold" data-cta="contato-solucao-final" data-service-contact data-service="${esc(id)}" href="${hasRoutes ? wa('Olá, Vagner! Quero conversar sobre planos de saúde.') : contact}" target="_blank" rel="noopener">${hasRoutes ? 'Conversar sobre planos de saúde' : 'Falar no WhatsApp'} <span aria-hidden="true">↗</span></a>
          <a href="privacidade.html">Como funciona o contato e a privacidade</a>
        </div>
      </div>
    </section>
    <section class="related-services section-pad" aria-labelledby="related-title">
      <div class="container">
        <h2 id="related-title">Outras soluções</h2>
        <ul>${options.map(option=>`<li><a href="${option.file}">${esc(option.name)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
      </div>
    </section>
  </main>
  ${footer}
</body></html>`;
};
