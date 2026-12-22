(() => {
  'use strict';
  const menu = document.querySelector('#site-menu');
  const triggers = [...document.querySelectorAll('[data-menu-open]')];
  if (!menu || !triggers.length || typeof menu.showModal !== 'function') return;
  const closeButton = menu.querySelector('[data-menu-close]');
  let origin = null;
  let previousOverflow = '';
  let restoreFocus = true;

  const syncExpanded = value => triggers.forEach(button => button.setAttribute('aria-expanded', String(value)));
  const close = () => { if (menu.open) menu.close(); };

  triggers.forEach(button => button.addEventListener('click', () => {
    if (menu.open) return;
    origin = button;
    restoreFocus = true;
    previousOverflow = document.body.style.overflow;
    menu.showModal();
    document.body.style.overflow = 'hidden';
    syncExpanded(true);
    closeButton.focus({ preventScroll: true });
  }));
  closeButton.addEventListener('click', () => { restoreFocus = true; close(); });
  menu.addEventListener('cancel', () => { restoreFocus = true; });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    restoreFocus = false;
    close();
  }));
  menu.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    syncExpanded(false);
    if (restoreFocus) origin?.focus({ preventScroll: true });
  });
  const desktop = matchMedia('(min-width: 744px) and (min-height: 551px), (min-width: 1001px)');
  desktop.addEventListener('change', event => {
    if (!event.matches || !menu.open) return;
    restoreFocus = false;
    close();
  });
  document.documentElement.classList.add('menu-ready');
})();

(() => {
  const header = document.querySelector('header');
  const hero = header.closest('.hero');
  const logo = header.querySelector('.brand img');

  // Keep the header outside the clipped hero for the entire visit.
  document.querySelector('main').before(header);
  header.classList.add('floating-nav');
  let boundary;
  let scrolled = false;
  let compact = false;

  function positionHeader() {
    const y = window.scrollY;
    // Leave a small dead band for touch bounce and changes of direction.
    const nextScrolled = y > (scrolled ? 4 : 20);
    const nextCompact = nextScrolled && (!hero || y >= boundary - (compact ? 12 : 0));
    if (nextScrolled === scrolled && nextCompact === compact) return;
    scrolled = nextScrolled;
    compact = nextCompact;
    header.classList.toggle('scrolled', scrolled);
    header.classList.toggle('over-content', compact);
  }

  function measure() {
    // Layout sizes stay constant while the logo and header are transformed.
    const { width, height } = getComputedStyle(logo);
    const scale = Math.min(1, 120 / parseFloat(width));
    const rise = parseFloat(height) * (1 - scale) / 2;
    if (hero) boundary = hero.offsetHeight - header.offsetHeight;
    header.style.setProperty('--logo-scale', scale);
    header.style.setProperty('--nav-rise', rise + 'px');
    positionHeader();
  }

  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(header);
  if (hero) sizes.observe(hero);
  addEventListener('scroll', positionHeader, { passive: true });
  addEventListener('pageshow', measure);
})();
