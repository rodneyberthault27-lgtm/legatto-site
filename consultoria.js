'use strict';

const viewer = document.querySelector('[data-film]');
if (viewer) {
  const film = viewer.querySelector('video');
  const play = viewer.querySelector('[data-play]');
  const filmFold = viewer.closest('details');
  play.hidden = false;
  play.addEventListener('click', () => {
    if (!film.getAttribute('src')) {
      const portrait = matchMedia('(max-width: 700px)').matches;
      film.src = portrait ? film.dataset.portrait : film.dataset.landscape;
      film.classList.toggle('film-portrait', portrait);
    }
    film.hidden = false;
    viewer.classList.add('film-playing');
    film.play().catch(() => {});
    film.focus({ preventScroll: true });
  });
  filmFold.addEventListener('toggle', () => { if (!filmFold.open) film.pause(); });
}

// Variantes explícitas para um teste moderado; sem sorteio, cookies ou coletor novo.
const contactLabel = document.querySelector('[data-hero-contact-label]');
const contactVariant = new URLSearchParams(location.search).get('teste');
if (contactLabel && contactVariant === 'a') {
  contactLabel.textContent = 'Falar no WhatsApp';
} else if (contactLabel && contactVariant === 'b') {
  contactLabel.textContent = 'Conversar com o Vagner';
}

// A imagem acompanha apenas a rolagem natural, sem fixar a página nem buscar quadros de vídeo.
(() => {
  const opening = document.querySelector('[data-intro-motion]');
  const images = Array.from(opening?.querySelectorAll('[data-scene]') || []);
  if (!images.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = navigator.connection?.saveData === true;
  const staticPreview = new URLSearchParams(location.search).get('reduce') === '1';
  let queued = 0;
  let maxTravel = 1;
  let distance = 0;
  let previous = -1;

  function paint() {
    queued = 0;
    const progress = Math.max(0, Math.min(1, window.scrollY / maxTravel));
    if (progress === previous) return;
    previous = progress;
    const transform = 'translate3d(0,' + (progress * distance).toFixed(2)
      + 'px,0) scale(' + (1 + progress * .022).toFixed(4) + ')';
    images.forEach(image => image.style.transform = transform);
  }
  function queue() {
    if (!queued) queued = requestAnimationFrame(paint);
  }
  function measure() {
    maxTravel = Math.max(1, opening.offsetHeight);
    distance = Math.min(innerWidth <= 700 ? 10 : 56, maxTravel * .105);
    previous = -1;
    queue();
  }
  function configure() {
    removeEventListener('scroll', queue);
    removeEventListener('resize', measure);
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
    if (reduced.matches || dataSaver || staticPreview) {
      images.forEach(image => image.style.removeProperty('transform'));
      return;
    }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', measure);
    measure();
  }
  reduced.addEventListener('change', configure);
  configure();
})();

(() => {
  const intro = document.querySelector('[data-intro-motion]');
  const slides = [...intro.querySelectorAll('[data-scene]')];
  const controls = intro.querySelector('[data-scene-controls]');
  const label = controls.querySelector('output');
  const toggle = controls.querySelector('[data-scene-toggle]');
  const topics = ['Família','Saúde','Renda','Equipe'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const still = new URLSearchParams(location.search).get('reduce') === '1';
  let active = 0, desired = 0, revision = 0;
  let timer, inView = true, hovering = false, paused = false;
  const dataSaver = navigator.connection?.saveData === true;
  const canRotate = () => !reduce.matches && !still && !dataSaver;
  const focusOnArrows = () => controls.contains(document.activeElement) && document.activeElement !== toggle;
  function schedule() {
    clearTimeout(timer);
    if (canRotate() && !paused && inView && !hovering && !focusOnArrows() && !document.hidden) {
      timer = setTimeout(async () => { await go(1, false); schedule(); }, 5000);
    }
  }
  function configureRotation() {
    toggle.hidden = !canRotate();
    toggle.setAttribute('aria-label', paused ? 'Reproduzir carrossel' : 'Pausar carrossel');
    toggle.firstElementChild.textContent = paused ? '▶' : '⏸';
    schedule();
  }
  toggle.addEventListener('click', () => { paused = !paused; configureRotation(); });
  controls.addEventListener('focusin', schedule);
  controls.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', configureRotation);
  async function go(step, announce = true) {
    label.setAttribute('aria-live', announce ? 'polite' : 'off');
    desired = (desired + step + slides.length) % slides.length;
    const target = desired, current = ++revision;
    if (target === active) return;
    const next = slides[target];
    if (!next.hasAttribute('src')) {
      next.srcset = next.dataset.srcset;
      next.src = next.dataset.src;
    }
    try { await next.decode(); } catch {
      if (revision === current) {
        desired = active;
        label.textContent = 'Imagem indisponível';
      }
      return;
    }
    if (revision !== current) return;
    slides[active].hidden = true;
    next.hidden = false;
    if (!reduce.matches && !still && next.animate) next.animate([{opacity:.25},{opacity:1}],{duration:360,easing:'ease-out'});
    active = target;
    label.textContent = topics[active] + ' · ' + (active + 1) + '/' + slides.length;
  }
  function manual(step) { clearTimeout(timer); return go(step).finally(schedule); }
  controls.querySelectorAll('[data-scene-step]').forEach(button => {
    button.addEventListener('click', () => manual(Number(button.dataset.sceneStep)));
  });
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    manual(event.key === 'ArrowRight' ? 1 : -1);
  });
  let touch;
  const picture = intro.querySelector('.intro-image');
  picture.addEventListener('touchstart', event => { touch = event.touches.length === 1 ? event.touches[0] : null; },{passive:true});
  picture.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0], dx = end.clientX-touch.clientX, dy = end.clientY-touch.clientY;
    if (Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.35) manual(dx<0?1:-1);
    touch = null;
  },{passive:true});
  picture.addEventListener('touchcancel', () => { touch=null; },{passive:true});
  controls.hidden = false;
  for (const target of [picture, controls]) {
    target.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    target.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
  }
  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); });
    heroObserver.observe(intro);
  }
  configureRotation();
  const glimpse = document.querySelector('[data-glimpse]');
  if (!glimpse || !('IntersectionObserver' in window) || reduce.matches || still) return;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    if (!reduce.matches) glimpse.classList.add('glimpse-play');
    observer.disconnect();
  },{threshold:.4});
  observer.observe(glimpse);
})();

(() => {
  const portrait = document.querySelector('#sobre .consultor-photo');
  if (!portrait || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || new URLSearchParams(location.search).get('reduce') === '1') return;
  const image = portrait.querySelector('img');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const reveal = () => {
      if (!reduced.matches && image?.naturalWidth) portrait.classList.add('portrait-enter');
    };
    if (image?.complete) reveal();
    else image?.addEventListener('load', reveal, {once:true});
  }, {threshold:.38});
  observer.observe(portrait);
})();
