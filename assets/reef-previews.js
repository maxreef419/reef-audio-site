(() => {
  'use strict';
  const videos = [...document.querySelectorAll('.film-preview')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialogs = [...document.querySelectorAll('dialog')];
  const blocked = () => reduced.matches || document.hidden || dialogs.some(d => d.open);
  const records = new Map(videos.map(video => {
    const link = video.closest('.film-link');
    video.autoplay = false;
    video.defaultMuted = video.muted = true;
    return [link, {video, image:link.querySelector('img'), near:false, visible:false, pending:null, denied:false}];
  }));

  function fallback(r, active) {
    const {image, video} = r;
    if (!image || !video.dataset.fallback) return;
    if (active && !image.dataset.still) {
      image.dataset.still = image.getAttribute('src');
      image.src = video.dataset.fallback;
      video.classList.remove('playing');
    } else if (!active && image.dataset.still) {
      image.src = image.dataset.still;
      delete image.dataset.still;
    }
  }

  function show(r) {
    if (!r.visible || blocked() || r.video.paused) return;
    r.video.classList.add('playing');
    r.denied = false;
    fallback(r, false);
  }

  function update(r) {
    const v = r.video;
    const stop = blocked();
    // Only fetch the current and upcoming rows. Native autoplay otherwise starts
    // downloads for every film even when preload is set to none.
    if (!stop && (r.near || r.visible) && !v.hasAttribute('src') && v.dataset.src) {
      v.preload = 'auto';
      v.src = v.dataset.src;
    }
    if (!r.visible || stop) {
      if (!v.paused || r.pending) v.pause();
      r.pending = null;
      // Preserve the last decoded frame across scrolling and modal transitions.
      if (reduced.matches) v.classList.remove('playing');
      if (!r.near || stop) fallback(r, false);
      return;
    }
    if (r.pending) return;
    if (r.denied || v.error) { fallback(r, true); return; }
    if (!v.paused) { if (v.readyState >= 2) show(r); return; }
    const attempt = v.play();
    r.pending = attempt;
    attempt?.then(() => {
      if (r.pending !== attempt) return;
      r.pending = null;
      show(r);
    }, error => {
      if (r.pending !== attempt) return;
      r.pending = null;
      if (error.name === 'AbortError' || !r.visible || blocked()) return;
      r.denied = true;
      fallback(r, true);
    });
  }

  const warm = new IntersectionObserver(entries => {
    for (const e of entries) {
      const r = records.get(e.target);
      r.near = e.isIntersecting;
      update(r);
    }
  }, {rootMargin:'360px 0px'});
  const view = new IntersectionObserver(entries => {
    for (const e of entries) {
      const r = records.get(e.target);
      r.visible = e.isIntersecting && e.intersectionRatio > 0;
      update(r);
    }
  }, {threshold:[0,0.001]});
  for (const [link,r] of records) {
    r.video.addEventListener('playing', () => show(r));
    r.video.addEventListener('error', () => { if (r.visible && !blocked()) fallback(r,true); });
    warm.observe(link);
    view.observe(link);
  }

  function retryVisible() {
    if (blocked()) return;
    for (const r of records.values()) {
      if (!r.visible || !r.video.paused) continue;
      r.denied = false;
      update(r);
    }
  }
  const sync = () => records.forEach(update);
  document.addEventListener('touchend', retryVisible, {passive:true});
  document.addEventListener('keydown', retryVisible);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  reduced.addEventListener('change', sync);
  const changes = new MutationObserver(sync);
  dialogs.forEach(dialog => changes.observe(dialog, {attributes:true, attributeFilter:['open']}));
})();
