'use strict';

// Medição com Umami (sem cookies). Fica desligada enquanto o ID estiver vazio.
// Nunca envia mensagem, telefone, nome ou query string.
(() => {
  const SITE_ID = 'ef59b7ec-a51e-4739-bac2-aa6a75efb692';
  if (SITE_ID && location.hostname === 'www.legattoseguros.com.br') {
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://cloud.umami.is/script.js';
    script.dataset.websiteId = SITE_ID;
    script.dataset.excludeSearch = 'true';
    script.dataset.excludeHash = 'true';
    document.head.append(script);
  }

  const safeKey = (value, fallback) => /^[a-z0-9-]{1,48}$/.test(value || '') ? value : fallback;
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="https://wa.me/5511971371823"]');
    if (!link) return;
    const pagina = safeKey((location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, ''), 'outra');
    const botao = safeKey(link.dataset.cta, link.classList.contains('whatsapp-float') ? 'flutuante' : 'whatsapp');
    const servico = safeKey(link.dataset.ctaId || link.dataset.service, 'geral');
    window.umami?.track('whatsapp_clicked', { pagina, botao, servico });
  });
})();
