const mobile = matchMedia('(max-width: 600px), (max-width: 1000px) and (orientation: landscape) and (max-height: 550px)');
// Trigger at the caption, which can enter the viewport well after its film.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (mobile.matches) continue;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        entry.target.classList.add('tags-entering');
      } else if (!entry.isIntersecting) {
        entry.target.classList.remove('tags-entering');
      }
    }
  }, { threshold: [0, 0.6] });
  document.querySelectorAll('.film-info .roles').forEach(row => observer.observe(row));
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let stopMotion;
function configureMotion() {
  stopMotion?.();
  if (!mobile.matches || reducedMotion.matches || !window.IntersectionObserver) return;

  const animations = new Set();
  function enter(element, delay = 0) {
    const line = element.matches('.hero-line, h1, h2, .menu-links a');
    const animation = element.animate([
      { opacity: 0, transform: 'translateY(' + (line ? 20 : 18) + 'px)', filter: 'blur(' + (line ? 20 : 12) + 'px)' },
      { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }
    ], { duration: 1050, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    animations.add(animation);
    animation.onfinish = () => animations.delete(animation);
  }
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio >= 0.25);
    visible.forEach((entry, i) => {
      observer.unobserve(entry.target);
      entry.target.classList.remove("awaiting-entry");
      enter(entry.target, Math.min(i, 3) * 65);
    });
  }, {rootMargin: '0px 0px -12% 0px', threshold: 0.25});
  const groups = 'header:not(.hero header) .brand,header:not(.hero header) .nav,.archive-intro h1,.footer-copy h2,.footer-copy .email,.footer-copy p,.footer-bottom,.menu-top,.menu-links a,.menu-bottom,.viewer-close';
  const targets = document.querySelectorAll(groups);
  targets.forEach(el => {
    const bounds = el.getBoundingClientRect();
    if (el.matches('.film-head, .reveal-immediate') || (bounds.bottom > 0 && bounds.top < innerHeight)) return;
    observer.observe(el);
  });
  stopMotion = () => {
    observer.disconnect();
    targets.forEach(el => el.classList.remove("awaiting-entry"));
    animations.forEach(animation => animation.cancel());
    animations.clear();
  };
}
configureMotion();
mobile.addEventListener('change', configureMotion);
reducedMotion.addEventListener('change', configureMotion);

// Keep the first paint and the observer's starting state identical.
if (window.IntersectionObserver) {
  const entries = new IntersectionObserver(changes => {
    for (const change of changes) {
      if (!change.isIntersecting) continue;
      entries.unobserve(change.target);
      change.target.classList.add('entry-shown');
    }
  }, {rootMargin: '0px 0px -5% 0px'});
  document.querySelectorAll('.project,.services-heading,.services-list li,.studio h2,.studio-story p').forEach(el => entries.observe(el));
  clearTimeout(window.entryFallback);
}
