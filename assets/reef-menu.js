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
  const desktop = matchMedia('(min-width: 801px)');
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
  const gallery = document.querySelector('.film-spread');
  const anchor = document.createComment('header');
  header.before(anchor);
  function positionHeader() {
    const floating = scrollY > 32;
    if (gallery) {
      // Preserve the transparent hero. Keep filter labels out of the navigation.
      const solid = floating && (!hero || hero.getBoundingClientRect().bottom <= header.offsetHeight);
      header.classList.toggle('over-content', solid);
    }
    if (floating === header.classList.contains('floating-nav')) return;
    header.classList.toggle('floating-nav', floating);
    if (floating) document.body.prepend(header);
    else anchor.after(header);
  }
  addEventListener('scroll', positionHeader, {passive:true});
  addEventListener('pageshow', positionHeader);
  addEventListener('resize', positionHeader, { passive: true });
  positionHeader();
})();
