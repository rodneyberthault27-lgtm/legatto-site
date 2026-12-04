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
