(() => {
  const root = document.documentElement;
  const image = document.querySelector('.hero > img');
  const grid = document.querySelector('.films--selected');
  const projects = [...grid.querySelectorAll('.project')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMotion = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let observer;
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
          prevent: element => element.matches('dialog, .clients-marquee')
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

  function reveal(cards) {
    cards.forEach((card, index) => {
      card.style.setProperty('--film-entry-delay', `${Math.min(index, 2) * 280}ms`);
      card.classList.add('reveal-in');
      observer?.unobserve(card);
    });
  }

  function configureReveal() {
    observer?.disconnect();
    observer = undefined;
    if (!reduced.matches && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        const arriving = entries.filter(entry => entry.isIntersecting && !entry.target.hidden).map(entry => entry.target);
        reveal(arriving);
      }, { threshold: 0.05 });
      projects.filter(card => !card.classList.contains('reveal-in')).forEach(card => observer.observe(card));
    }
    root.classList.toggle('reveal-ready', Boolean(observer));
    root.classList.remove('reveal-pending');
    clearTimeout(window.reefRevealFailsafe);
  }

  grid.addEventListener('focusin', event => {
    const card = event.target.closest('.project');
    if (!card) return;
    card.classList.add('reveal-immediate', 'reveal-in');
    observer?.unobserve(card);
  });

  window.reefReplayProjects = () => {
    if (!observer) return;
    const visible = projects.filter(card => {
      const bounds = card.getBoundingClientRect();
      return !card.hidden && bounds.bottom > 0 && bounds.top < innerHeight;
    });
    visible.forEach(card => card.classList.remove('reveal-in', 'reveal-immediate'));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (observer) reveal(visible);
    }));
  };
  addEventListener('message', event => {
    if (event.origin === location.origin && event.data?.type === 'reef:replay-motion') window.reefReplayProjects();
  });

  const more = document.querySelector('.more-work');
  more.addEventListener('click', event => {
    if (more.getAttribute('aria-expanded') === 'true' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const revealed = [...grid.querySelectorAll('[data-more]')];
    grid.querySelectorAll('[data-more-spread]').forEach(spread => { spread.hidden = false; });
    revealed.forEach(card => { card.hidden = false; });
    more.textContent = 'See all work';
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
  reduced.addEventListener('change', configureReveal);
  configureScroll();
  configureReveal();
})();
