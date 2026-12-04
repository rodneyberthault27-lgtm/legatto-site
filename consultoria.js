'use strict';

const viewer = document.querySelector('[data-film]');
const film = viewer.querySelector('video');
const play = viewer.querySelector('[data-play]');
const filmFold = viewer.closest('details');
play.addEventListener('click', () => {
  if (!film.getAttribute('src')) {
    film.src = window.matchMedia('(max-width: 700px)').matches ? film.dataset.portrait : film.dataset.landscape;
    film.classList.toggle('film-portrait', film.src.endsWith('hero-filme-m.mp4'));
  }
  film.hidden = false;
  viewer.classList.add('film-playing');
  film.play().catch(() => {});
  film.focus({ preventScroll: true });
});
filmFold.addEventListener('toggle', () => { if (!filmFold.open) film.pause(); });

const float = document.querySelector('.whatsapp-float');
const guardedContacts = document.querySelectorAll('[data-cta="hero-primario"], [data-cta="cta-final"]');
if (float && 'IntersectionObserver' in window) {
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target);
    document.body.classList.toggle('contato-principal-visivel', visible.size > 0);
  }, { threshold: .45 });
  guardedContacts.forEach(link => observer.observe(link));
}
const method = document.querySelector('#como-funciona');
const onDesktop = matchMedia('(min-width: 961px)');
function showMethodIfTarget() { if (location.hash === '#como-funciona') method.open = true; }
method.open = onDesktop.matches;
onDesktop.addEventListener('change', event => { method.open = event.matches || location.hash === '#como-funciona'; });
addEventListener('hashchange', showMethodIfTarget);
showMethodIfTarget();


// Avança o filme somente em resposta ao scroll; a imagem inicial funciona sem JS.
(() => {
  const opening = document.querySelector('[data-intro-motion]');
  const stage = opening.querySelector('.intro-stage');
  const runway = opening.querySelector('.intro-runway');
  const clip = opening.querySelector('.intro-screen video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 700px)');
  const saveData = navigator.connection?.saveData === true;
  const staticPreview = new URLSearchParams(location.search).get('reduce') === '1';
  const first = .46;
  let queued = 0;
  let last = -1;
  let activeSource = '';
  let objectURL = '';
  let loading;

  function paint() {
    queued = 0;
    if (!opening.classList.contains('intro-motion-on')) return;
    const top = opening.getBoundingClientRect().top;
    const stickyTop = getComputedStyle(stage).position === 'sticky' ? (parseFloat(getComputedStyle(stage).top) || 0) : 0;
    const distance = runway.offsetHeight || Math.max(220, stage.offsetHeight * .7);
    const progress = Math.min(1, Math.max(0, (stickyTop - top) / distance));
    opening.style.setProperty('--intro-progress', progress.toFixed(3));
    if (!Number.isFinite(clip.duration) || clip.seeking) return;
    const goal = first + progress * Math.max(0, clip.duration - first - .06);
    if (Math.abs(goal - last) < .035) return;
    // Suaviza saltos grandes da roda; cada seek libera o próximo quadro.
    const next = last < 0 || Math.abs(goal - last) < .09 ? goal : last + (goal - last) * .48;
    last = next;
    clip.currentTime = next;
  }
  const refresh = () => { if (!queued) queued = requestAnimationFrame(paint); };
  function discardClip() {
    loading?.abort();
    loading = undefined;
    opening.classList.remove('intro-motion-frame');
    if (clip.hasAttribute('src')) { clip.removeAttribute('src'); clip.load(); }
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = '';
    activeSource = '';
    last = -1;
  }
  function configure() {
    const enabled = !reduced.matches && !saveData && !staticPreview;
    opening.classList.toggle('intro-motion-on', enabled);
    if (!enabled) { discardClip(); return; }
    const source = mobile.matches ? clip.dataset.motionMobile : clip.dataset.motionWide;
    if (activeSource === source) return;
    discardClip();
    activeSource = source;
    const controller = new AbortController();
    loading = controller;
    // O arquivo inteiro é buscado uma vez para poder retroceder também em
    // hospedagens que não respondem a intervalos de bytes no arquivo.
    fetch(source, { signal:controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Filme indisponível');
        return response.blob();
      }).then(blob => {
        if (controller.signal.aborted) return;
        objectURL = URL.createObjectURL(new Blob([blob], { type:'video/mp4' }));
        clip.preload = 'auto';
        clip.src = objectURL;
        refresh();
      }).catch(() => {
        if (controller.signal.aborted) return;
        opening.classList.remove('intro-motion-on','intro-motion-frame');
      });
  }
  addEventListener('scroll', refresh, { passive:true });
  const fitStage = () => {
    const navHeight = document.querySelector('.site-header').offsetHeight;
    opening.classList.toggle('intro-motion-flow', stage.offsetHeight + navHeight > innerHeight - 8);
    refresh();
  };
  addEventListener('resize', fitStage);
  if ('ResizeObserver' in window) new ResizeObserver(fitStage).observe(stage);
  reduced.addEventListener('change', configure);
  mobile.addEventListener('change', configure);
  clip.addEventListener('loadedmetadata', refresh);
  clip.addEventListener('loadeddata', refresh);
  clip.addEventListener('seeked', () => {
    if (!opening.classList.contains('intro-motion-on')) return;
    opening.classList.add('intro-motion-frame');
    refresh();
  });
  clip.addEventListener('error', () => { if (clip.hasAttribute('src')) opening.classList.remove('intro-motion-frame','intro-motion-on'); });
  configure();
  fitStage();
})();
