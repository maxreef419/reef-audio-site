(() => {
  const root = document.documentElement;
  const projects = [...document.querySelectorAll('.project')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let observer;

  function reveal(cards) {
    const batch = new Set(cards);
    for (const card of cards) {
      const row = card.closest('.film-spread');
      if (row && getComputedStyle(row).display === 'grid') {
        for (const peer of row.children) if (!peer.hidden) batch.add(peer);
      }
    }
    for (const card of batch) {
      card.classList.add('reveal-in');
      observer?.unobserve(card);
    }
  }

  function configure() {
    observer?.disconnect();
    observer = undefined;

    if (!reduced.matches && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        const arriving = entries
          .filter(({ target, isIntersecting }) => isIntersecting && !target.hidden)
          .map(({ target }) => target);
        reveal(arriving);
      }, { threshold: 0.05 });

      projects.filter(card => !card.classList.contains('reveal-in')).forEach(card => observer.observe(card));
    }

    root.classList.toggle('reveal-ready', Boolean(observer));
    root.classList.remove('reveal-pending');
    clearTimeout(window.reefRevealFailsafe);
  }

  projects.forEach(card => card.addEventListener('focusin', () => {
    card.classList.add('reveal-immediate');
    reveal([card]);
  }));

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
  reduced.addEventListener('change', configure);
  configure();
})();
