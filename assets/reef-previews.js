(() => {
  'use strict';
  const videos = [...document.querySelectorAll('.film-preview')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialogs = [...document.querySelectorAll('dialog')];
  const records = videos.map(video => ({ video, card: video.closest('.project'), epoch: 0, pending: null }));
  const byCard = new Map(records.map(record => [record.card, record]));
  const visible = new Set();
  let desired = new Set();
  const blocked = () => reduced.matches || document.hidden || dialogs.some(dialog => dialog.open);
  function fallback(record, active) {
    const image = record.card.querySelector('img');
    if (!image) return;
    if (active && !image.dataset.still) {
      image.dataset.still = image.getAttribute('src');
      image.src = record.video.dataset.fallback;
    } else if (!active && image.dataset.still) {
      image.src = image.dataset.still;
      delete image.dataset.still;
    }
  }
  function pause(record) {
    fallback(record, false);
    if (record.pending || !record.video.paused) {
      record.epoch++;
      record.pending = null;
      record.video.pause();
    }
    record.video.classList.remove('playing');
  }
  function play(record) {
    const video = record.video;
    if (record.pending) return;
    if (!video.paused) { video.classList.add('playing'); return; }
    const epoch = ++record.epoch;
    video.defaultMuted = true;
    video.muted = true;
    let result;
    try { result = video.play(); } catch { fallback(record, true); return; }
    record.pending = Promise.resolve(result);
    record.pending.then(() => {
      if (record.epoch !== epoch) {
        if (blocked() || !desired.has(record)) pause(record);
        return;
      }
      record.pending = null;
      if (blocked() || !desired.has(record) || video.paused) pause(record);
      else video.classList.add('playing');
    }, () => {
      if (record.epoch !== epoch) return;
      record.pending = null;
      video.classList.remove('playing');
      if (!blocked() && desired.has(record)) fallback(record, true);
    });
  }
  function sync() {
    if (blocked()) { desired.clear(); records.forEach(pause); return; }
    desired = new Set(visible);
    records.forEach(record => desired.has(record) ? play(record) : pause(record));
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const record = byCard.get(entry.target);
      if (!record) return;
      if (entry.isIntersecting) visible.add(record);
      else visible.delete(record);
    });
    sync();
  }, { threshold: 0 });
  records.forEach(record => {
    observer.observe(record.card);
    record.video.addEventListener('playing', () => {
      if (!blocked() && desired.has(record)) {
        record.video.classList.add('playing');
        fallback(record, false);
      } else pause(record);
    });
    record.video.addEventListener('error', () => {
      if (!blocked() && desired.has(record)) fallback(record, true);
    });
  });
  // A real gesture can unlock inline playback after the initial autoplay refusal.
  function retryVisible() {
    if (blocked()) return;
    for (const record of visible) {
      if (record.video.paused) play(record);
    }
  }
  document.addEventListener('touchend', retryVisible, {passive:true});
  document.addEventListener('keydown', retryVisible);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  dialogs.forEach(dialog => dialog.addEventListener('close', sync));
  if ('MutationObserver' in window) {
    const changes = new MutationObserver(sync);
    dialogs.forEach(dialog => changes.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
  }
})();
