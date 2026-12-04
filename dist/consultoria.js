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
  const faq = document.querySelector('#duvidas .accordion');
  if (faq) {
    const faqObserver = new IntersectionObserver(([entry]) => {
      document.body.classList.toggle('lendo-duvidas', entry.isIntersecting);
    });
    faqObserver.observe(faq);
  }
}
const method = document.querySelector('#como-funciona');
const onDesktop = matchMedia('(min-width: 961px)');
function showMethodIfTarget() { if (location.hash === '#como-funciona') method.open = true; }
method.open = onDesktop.matches;
onDesktop.addEventListener('change', event => { method.open = event.matches || location.hash === '#como-funciona'; });
addEventListener('hashchange', showMethodIfTarget);
showMethodIfTarget();


// Variantes explícitas para um teste moderado; sem sorteio, cookies ou coletor novo.
const contactLabel = document.querySelector('[data-hero-contact-label]');
if (contactLabel && new URLSearchParams(location.search).get('teste') === 'b') {
  contactLabel.textContent = 'Conversar com o Vagner';
}

// A imagem acompanha apenas a rolagem natural, sem fixar a página nem buscar quadros de vídeo.
(() => {
  const opening = document.querySelector('[data-intro-motion]');
  const image = opening?.querySelector('.intro-screen img');
  if (!image) return;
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
    image.style.transform = 'translate3d(0,' + (progress * distance).toFixed(2)
      + 'px,0) scale(' + (1 + progress * .022).toFixed(4) + ')';
  }
  function queue() {
    if (!queued) queued = requestAnimationFrame(paint);
  }
  function measure() {
    maxTravel = Math.max(1, opening.offsetHeight);
    distance = Math.min(56, maxTravel * .105);
    previous = -1;
    queue();
  }
  function configure() {
    removeEventListener('scroll', queue);
    removeEventListener('resize', measure);
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
    if (reduced.matches || dataSaver || staticPreview) {
      image.style.removeProperty('transform');
      return;
    }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', measure);
    measure();
  }
  reduced.addEventListener('change', configure);
  configure();
})();
