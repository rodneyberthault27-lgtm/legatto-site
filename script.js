'use strict';

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Abrir menu');
  navigation.classList.remove('open');
  document.body.classList.remove('menu-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  navigation.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  const wasOpen = menuButton.getAttribute('aria-expanded') === 'true';
  closeMenu();
  if (wasOpen && link.target === '_blank') menuButton.focus({ preventScroll:true });
}));
document.addEventListener('pointerdown', event => {
  if (menuButton.getAttribute('aria-expanded') === 'true' && !event.target.closest('.site-header')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (menuButton.getAttribute('aria-expanded') === 'true' && !event.target.closest('.site-header')) closeMenu();
});
// Um link interno transfere também o foco, sem impedir o salto nativo.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  const name = target.matches('details') ? 'summary' : 'h1,h2,h3';
  const destination = target.id === 'conteudo' ? target : target.querySelector(name) || target;
  if (!destination.matches('a,button,summary,[tabindex]')) destination.tabIndex = -1;
  requestAnimationFrame(() => destination.focus({ preventScroll:true }));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

document.querySelectorAll('[data-whatsapp]').forEach(link => {
  link.href = 'https://wa.me/5511971371823?text=' + encodeURIComponent(link.dataset.whatsapp);
});


// Only public page labels: never collect query strings, messages or identifiers.
(() => {
  const origins = {
    'index.html':'início', 'plano-saude.html':'planos de saúde',
    'seguro-vida.html':'seguro de vida', 'seguro-profissional.html':'proteção de renda',
    'seguro-patrimonio.html':'planejamento de legado', 'seguro-empresarial.html':'benefícios empresariais',
    'privacidade.html':'privacidade'
  };
  const file = location.pathname.split('/').pop() || 'index.html';
  const page = Object.hasOwn(origins, file) ? file : 'outra';
  const parseWhatsApp = link => {
    try {
      const url = new URL(link.href);
      return url.protocol === 'https:' && url.hostname === 'wa.me' && url.pathname === '/5511971371823' ? url : null;
    } catch { return null; }
  };
  for (const link of document.querySelectorAll('a[href^="https://wa.me/"]')) {
    const url = parseWhatsApp(link);
    if (!url || page === 'outra') continue;
    const message = url.searchParams.get('text') || 'Olá, quero conversar com a Legatto.';
    url.searchParams.set('text', message + ' (Site: ' + origins[page] + '.)');
    link.href = url.href;
  }
  const safeKey = (value, fallback) => /^[a-z0-9-]{1,48}$/.test(value || '') ? value : fallback;
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || !parseWhatsApp(link)) return;
    const cta = safeKey(link.dataset.cta, link.classList.contains('whatsapp-float') ? 'flutuante' : 'whatsapp');
    const route = safeKey(link.dataset.ctaId || link.dataset.service, 'geral');
    // Local integration hook only: no collection endpoint, cookies or storage.
    document.dispatchEvent(new CustomEvent('legatto:whatsapp-click', { detail: { page, cta, route } }));
  });
})();
// Nas páginas internas, não repete o botão flutuante sobre um contato visível.
if (document.body.classList.contains('service-page') && 'IntersectionObserver' in window) {
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target);
    document.body.classList.toggle('contato-principal-visivel', visible.size > 0);
  }, { threshold:.6 });
  document.querySelectorAll('[data-service-contact]').forEach(link => observer.observe(link));
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Entradas e conexao da home ficam isoladas em jornada.js. Sem a biblioteca,
// o conteudo continua visivel; nao escondemos cada secao por scroll.
const progressBar = document.querySelector('.scroll-progress span');
if (progressBar) {
  let scrollFrame = false;
  let progressoNativo = false;
  // As paginas internas nao carregam instrumento.css. A largura-base
  // tambem precisa existir quando so o fallback JS esta disponivel.
  progressBar.style.width = '100%';
  progressBar.style.transformOrigin = 'left center';
  const updateProgress = () => {
    scrollFrame = false;
    if (progressoNativo) return;
    const range = document.documentElement.scrollHeight - innerHeight;
    const parte = range > 0 ? scrollY / range : 0;
    progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, parte))})`;
  };
  const scheduleProgress = () => {
    if (progressoNativo || scrollFrame) return;
    scrollFrame = true;
    requestAnimationFrame(updateProgress);
  };
  const configureProgress = () => {
    const style = getComputedStyle(progressBar);
    progressoNativo = !reducedMotion.matches
      && style.animationName !== 'none'
      && !!style.animationTimeline?.includes('scroll(');
    if (progressoNativo) progressBar.style.removeProperty('transform');
    else updateProgress();
  };
  window.addEventListener('scroll', scheduleProgress, { passive: true });
  window.addEventListener('resize', scheduleProgress);
  window.addEventListener('load', scheduleProgress);
  reducedMotion.addEventListener('change', configureProgress);
  configureProgress();
}

document.querySelectorAll('.accordion details').forEach(detail => {
  detail.addEventListener('toggle', () => {
    if (!detail.open) return;
    document.querySelectorAll('.accordion details').forEach(other => {
      if (other !== detail) other.open = false;
    });
  });
});
document.querySelector('#year').textContent = new Date().getFullYear();

const priorityCopy = {
  familia: { text: 'Liste quem depende da sua renda e quais despesas precisariam continuar se algo mudasse.', page: 'seguro-vida.html', label: 'Ver proteção para minha família', message: 'Olá, quero conversar sobre proteção financeira para minha família e minha renda.' },
  renda: { text: 'Liste as despesas essenciais e quanto tempo sua reserva cobriria se você ficasse sem trabalhar.', page: 'seguro-profissional.html', label: 'Ver proteção de renda', message: 'Olá, quero conversar sobre proteção de renda.' },
  patrimonio: { text: 'Comece pelas pessoas e pelos bens que você quer proteger. Anote o que mudou desde o último planejamento.', page: 'seguro-patrimonio.html', label: 'Ver como planejar meu legado', message: 'Olá, quero conversar sobre proteção do meu patrimônio e planejamento sucessório.' },
  saude: { text: 'Anote a sua cidade e os médicos, hospitais ou laboratórios que você quer manter. Compare rede, carência e coparticipação.', page: 'plano-saude.html', label: 'Comparar planos de saúde', message: 'Olá, quero conversar sobre plano ou seguro de saúde para minha família.' },
  empresa: { text: 'Mapeie onde sua equipe precisa de atendimento e quanto a empresa pretende investir. Compare a rede e as condições de adesão.', page: 'seguro-empresarial.html', label: 'Ver benefícios para minha equipe', message: 'Olá, quero conversar sobre saúde e benefícios para minha equipe.' }
};
document.querySelectorAll('[data-priority]').forEach(button => {
  button.addEventListener('click', () => {
    const choice = priorityCopy[button.dataset.priority];
    document.querySelectorAll('[data-priority]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelector('#priority-result').textContent = choice.text;
    const link = document.querySelector('#priority-link');
    const guide = document.querySelector('#priority-guide');
    guide.href = choice.page;
    guide.textContent = choice.label;
    document.querySelector('#priority-feedback').hidden = false;
    link.href = 'https://wa.me/5511971371823?text=' + encodeURIComponent(choice.message);
    link.classList.add('active');
  });
});

document.querySelectorAll('[data-guide]').forEach(button => {
  const dialog = document.getElementById(button.dataset.guide);
  button.addEventListener('click', () => {
    dialog.showModal();
    document.body.classList.add('dialog-open');
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    button.focus();
  });
});

/* === Web Interface Guidelines ===
   1. "URL reflects state" e "Deep-link all stateful UI": a prioridade
      escolhida e o guia aberto passam a viver na URL, entao o link pode
      ser compartilhado e o botao voltar funciona.
   2. O texto da secao promete "A escolha fica neste navegador", mas nada
      era guardado: recarregar perdia tudo. Agora guarda de verdade. */

(function () {
  var CHAVE = 'legatto:prioridade';

  function aplicarPrioridade(valor, comFoco) {
    var botao = Array.from(document.querySelectorAll('[data-priority]')).find(item => item.dataset.priority === valor);
    if (!botao) return false;
    botao.click();
    if (comFoco) botao.focus({ preventScroll: true });
    return true;
  }

  // guarda a escolha e reflete na URL
  document.querySelectorAll('[data-priority]').forEach(function (botao) {
    botao.addEventListener('click', function () {
      var valor = botao.dataset.priority;
      try { sessionStorage.setItem(CHAVE, valor); } catch (e) {}
      var url = new URL(location.href);
      url.searchParams.set('prioridade', valor);
      history.replaceState(null, '', url);
    });
  });

  // restaura: a URL manda; sem ela, o que ficou guardado
  var daUrl = new URL(location.href).searchParams.get('prioridade');
  var guardado = null;
  try { guardado = sessionStorage.getItem(CHAVE); } catch (e) {}
  var restaurar = daUrl || guardado;
  if (restaurar) aplicarPrioridade(restaurar, false);

  /* O deep-link dos guias foi removido de proposito: abrir o dialogo a
     partir da URL o reabria a cada carregamento e deixava o evento close
     sem disparar, quebrando o retorno de foco. O ganho nao paga o risco. */
})();

/* === CORRECAO: a pagina parava de rolar depois de fechar um guia ===
   O handler original depende do evento 'close' do <dialog> para tirar
   .dialog-open do body. Medido no site no ar: esse evento nao dispara ao
   fechar pelo botao, entao a classe ficava e, com ela, overflow:hidden.
   Resultado: quem abrisse um guia e fechasse nao conseguia mais rolar a
   pagina ate recarregar.

   Em vez de depender do evento, a classe passa a ser derivada do estado
   real: existe algum <dialog> aberto ou nao. */
(function () {
  function sincronizar() {
    var algumAberto = !!document.querySelector('dialog[open]');
    document.body.classList.toggle('dialog-open', algumAberto);
  }

  document.querySelectorAll('dialog').forEach(function (dialogo) {
    dialogo.addEventListener('close', sincronizar);
    dialogo.addEventListener('cancel', function () { setTimeout(sincronizar, 0); });
    // rede de seguranca: qualquer clique dentro do dialogo (botao de
    // fechar ou fundo) revalida o estado logo depois
    dialogo.addEventListener('click', function () { setTimeout(sincronizar, 0); });
  });

  document.querySelectorAll('[data-guide]').forEach(function (botao) {
    botao.addEventListener('click', function () { setTimeout(sincronizar, 0); });
  });

  // o <dialog> nativo fecha com Escape sem passar por nenhum handler nosso
  document.addEventListener('keyup', function (e) {
    if (e.key === 'Escape') sincronizar();
  });
})();

/* === CAMADA DE MENSURACAO (brief 10) ===
   INERTE POR PADRAO. Nao envia nada, nao usa cookie, nao usa storage,
   nao carrega script de terceiro. Apenas acumula os eventos em memoria.

   Para ativar, e preciso DUAS acoes explicitas, feitas por quem tem
   autoridade para decidir sobre LGPD:
     window.LEGATTO_CONSENTIMENTO = true;
     window.LEGATTO_SINK = evento => { ... };   // onde enviar

   Sem as duas, os eventos ficam so em window.legattoEventos, acessiveis
   pelo console para conferencia, e somem ao fechar a aba. */
(function () {
  var MAX = 200;
  window.legattoEventos = [];

  function registrar(nome, dados) {
    var ev = Object.assign({ evento: nome, em: Date.now() }, dados || {});
    if (window.legattoEventos.length < MAX) window.legattoEventos.push(ev);
    var consentiu = window.LEGATTO_CONSENTIMENTO === true;
    var destino = typeof window.LEGATTO_SINK === 'function';
    if (consentiu && destino) {
      try { window.LEGATTO_SINK(ev); } catch (e) {}
    }
  }

  // origem de campanha, se vier na URL. Fica so em memoria.
  var p = new URLSearchParams(location.search);
  var origem = {};
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function (k) {
    if (p.get(k)) origem[k] = p.get(k);
  });
  if (Object.keys(origem).length) registrar('origem_campanha', origem);

  // cliques em qualquer CTA marcado
  document.addEventListener('click', function (e) {
    var alvo = e.target.closest('[data-cta]');
    if (!alvo) return;
    registrar('clique_cta', {
      cta: alvo.dataset.cta,
      id: alvo.dataset.ctaId || alvo.dataset.service || null,
      whatsapp: /wa\.me/.test(alvo.getAttribute('href') || '')
    });
  }, { passive: true });

  // escolha de prioridade
  document.querySelectorAll('[data-priority]').forEach(function (b) {
    b.addEventListener('click', function () {
      registrar('prioridade_escolhida', { prioridade: b.dataset.priority });
    }, { passive: true });
  });

  // abertura de guia
  document.querySelectorAll('[data-guide]').forEach(function (b) {
    b.addEventListener('click', function () {
      registrar('guia_aberto', { guia: b.dataset.guide });
    }, { passive: true });
  });
})();
