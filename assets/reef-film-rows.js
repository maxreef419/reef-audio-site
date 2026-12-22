(() => {
  const grid = document.querySelector('#film-grid');
  if (!grid) return;
  const root = document.documentElement;
  const cards = [...grid.querySelectorAll('.project')];
  const section = grid.closest('.work-section');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let observer, version = 0, scheduled = 0;
  const groups = new Map();

  function show(row, animate) {
    for (const card of row) {
      observer?.unobserve(card);
      card.classList.toggle('revealing', animate && !reduced.matches);
      card.classList.add('reveal-in');
    }
  }

  function ready(card) {
    const poster = card.querySelector('img');
    const video = card.querySelector('video');
    if (poster.complete || video?.readyState >= 2) return Promise.resolve();
    return new Promise(resolve => {
      const finish = () => {
        clearTimeout(timeout);
        poster.removeEventListener('load', finish);
        poster.removeEventListener('error', finish);
        video?.removeEventListener('loadeddata', finish);
        resolve();
      };
      const timeout = setTimeout(finish, 650);
      poster.addEventListener('load', finish);
      poster.addEventListener('error', finish);
      video?.addEventListener('loadeddata', finish);
      poster.loading = 'eager';
    });
  }

  function configure() {
    const generation = ++version;
    observer?.disconnect();
    groups.clear();
    const enabled = !reduced.matches && 'IntersectionObserver' in window;
    root.classList.toggle('reveal-ready', enabled);
    root.classList.remove('reveal-pending');
    clearTimeout(window.reefRevealFailsafe);
    if (!enabled) {
      cards.forEach(card => card.classList.remove('revealing'));
      return;
    }
    if (section.hidden) return;
    // Group by rendered row so filtered results and rotations use the same timing.
    const rows = new Map();
    for (const card of cards) {
      const box = card.getBoundingClientRect();
      if (!box.width) continue;
      const key = card.offsetTop;
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push(card);
    }
    observer = new IntersectionObserver(entries => {
      if (generation !== version) return;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const row = groups.get(entry.target);
        if (!row) continue;
        observer.unobserve(entry.target);
        Promise.all(row.map(ready)).then(() => {
          if (generation !== version || row.some(card => card.classList.contains('reveal-in'))) return;
          show(row, true);
        });
      }
    }, { rootMargin: '0px 0px -32px 0px' });
    for (const row of rows.values()) {
      row.forEach(card => groups.set(card, row));
      const shown = row.filter(card => card.classList.contains('reveal-in')).length;
      if (!shown) observer.observe(row[0]);
      else if (shown !== row.length) show(row, false);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = requestAnimationFrame(() => { scheduled = 0; configure(); });
  }
  grid.addEventListener('animationend', event => {
    if (event.animationName === 'uncover-film') event.target.closest('.project')?.classList.remove('revealing');
  });
  grid.addEventListener('focusin', event => {
    const card = event.target.closest('.project');
    if (card && event.target.matches(':focus-visible')) show(groups.get(card) || [card], false);
  });
  new MutationObserver(schedule).observe(section, {subtree: true, attributes: true, attributeFilter: ['hidden', 'data-collapsed']});
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== width) { width = innerWidth; schedule(); }
  });
  matchMedia('(orientation: landscape)').addEventListener('change', schedule);
  reduced.addEventListener('change', schedule);
  addEventListener('pageshow', event => { if (event.persisted) schedule(); });
  configure();
})();
