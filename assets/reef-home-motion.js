(() => {
  const image = document.querySelector('.hero > img');
  const grid = document.querySelector('.films--selected');
  const projects = [...grid.querySelectorAll('.project')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMotion = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let wheelScroll;
  let frame = 0;
  let previousOffset = 0;

  function updateParallax() {
    frame = 0;
    const offset = desktopMotion.matches ? Math.min(36, Math.max(0, scrollY * 0.06)) : 0;
    if (offset === previousOffset) return;
    image.style.transform = offset ? `translateY(${offset}px)` : '';
    previousOffset = offset;
  }

  function scheduleParallax() {
    if (!frame) frame = requestAnimationFrame(updateParallax);
  }

  function configureScroll() {
    if (desktopMotion.matches) {
      if (typeof Lenis === 'function') {
        wheelScroll ??= new Lenis({
          autoRaf: true,
          lerp: 0.083,
          prevent: element => element.matches('dialog')
        });
      }
      addEventListener('scroll', scheduleParallax, { passive: true });
    } else {
      wheelScroll?.destroy();
      wheelScroll = undefined;
      removeEventListener('scroll', scheduleParallax);
    }
    scheduleParallax();
  }

  const more = document.querySelector('.more-work');
  more.addEventListener('click', event => {
    if (more.getAttribute('aria-expanded') === 'true' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const revealed = [...grid.querySelectorAll('[data-more]')];
    grid.querySelectorAll('[data-more-spread]').forEach(spread => { spread.hidden = false; });
    revealed.forEach(card => { card.hidden = false; });
    more.textContent = 'All work';
    more.href = '/work/#more-work';
    more.setAttribute('aria-expanded', 'true');
    document.querySelector('#work-status').textContent = `${revealed.length} more projects shown. ${projects.length} selected projects are now available.`;

    requestAnimationFrame(() => {
      const first = revealed[0];
      if (event.detail === 0) first.querySelector('.film-link').focus({ preventScroll: true });
      if (wheelScroll) wheelScroll.scrollTo(first);
      else first.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  });

  // A click or keyboard action should take over from a wheel gesture immediately.
  addEventListener('pointerdown', () => wheelScroll?.reset(), { passive: true });
  addEventListener('keydown', () => wheelScroll?.reset());
  desktopMotion.addEventListener('change', configureScroll);
  configureScroll();
})();
