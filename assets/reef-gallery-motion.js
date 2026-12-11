(() => {
  const root = document.documentElement;
  const projects = [...document.querySelectorAll('.project')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 600px), (max-width: 1000px) and (orientation: landscape) and (max-height: 550px), (hover: none) and (pointer: coarse)');
  const pending = new Set();
  let observer;
  let timer;

  function reveal(card) {
    pending.delete(card);
    card.classList.add('reveal-in');
    observer?.unobserve(card);
  }

  function pump() {
    if (!observer || timer !== undefined || document.hidden) return;
    const ready = projects.filter(card => pending.has(card) && !card.hidden);
    if (mobile.matches) {
      ready.forEach(reveal);
    } else if (ready.length) {
      reveal(ready[0]);
      timer = setTimeout(() => {
        timer = undefined;
        pump();
      }, 420);
    }
  }

  function clearPending() {
    clearTimeout(timer);
    timer = undefined;
    pending.clear();
  }

  function configure() {
    observer?.disconnect();
    observer = undefined;
    clearPending();
    if (!reduced.matches && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        for (const {target, isIntersecting} of entries) {
          if (isIntersecting && !target.hidden && !target.classList.contains('reveal-in')) pending.add(target);
          else pending.delete(target);
        }
        pump();
      }, { threshold: mobile.matches ? 0.05 : 0.08 });
      projects.filter(card => !card.classList.contains('reveal-in')).forEach(card => observer.observe(card));
    }
    root.classList.toggle('reveal-ready', Boolean(observer));
    root.classList.remove('reveal-pending');
    clearTimeout(window.reefRevealFailsafe);
  }

  projects.forEach(card => card.addEventListener('focusin', () => {
    card.classList.add('reveal-immediate');
    reveal(card);
  }));

  window.reefReplayProjects = () => {
    if (!observer) return;
    clearPending();
    const visible = projects.filter(card => {
      const bounds = card.getBoundingClientRect();
      return !card.hidden && bounds.bottom > 0 && bounds.top < innerHeight;
    });
    visible.forEach(card => card.classList.remove('reveal-in', 'reveal-immediate'));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!observer) return;
      visible.forEach(card => pending.add(card));
      pump();
    }));
  };
  addEventListener('message', event => {
    if (event.origin === location.origin && event.data?.type === 'reef:replay-motion') window.reefReplayProjects();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(timer);
      timer = undefined;
    } else pump();
  });
  reduced.addEventListener('change', configure);
  mobile.addEventListener('change', configure);
  configure();
})();
