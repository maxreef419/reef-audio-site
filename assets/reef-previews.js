(() => {
  'use strict';
  const videos = [...document.querySelectorAll('.film-preview')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialogs = [...document.querySelectorAll('dialog')];
  const blocked = () => reduced.matches || document.hidden || dialogs.some(d => d.open);
  // One source per card. A blocked autoplay leaves the original still in place.
  const records = new Map(videos.map(video => {
    const link = video.closest('.film-link');
    video.autoplay = false;
    video.playsInline = true;
    video.defaultMuted = video.muted = true;
    return [link, {video, near:false, visible:false, pending:null, denied:false, timer:0, retry:0}];
  }));

  function show(r) {
    if (!r.visible || blocked() || r.video.paused || r.video.readyState < 2) return;
    r.video.classList.add('playing');
    r.denied = false;
  }

  function prepare(r) {
    const v = r.video;
    if (!v.dataset.src || v.hasAttribute('src')) return;
    if (r.visible) {
      clearTimeout(r.timer);
      r.timer = 0;
      v.preload = 'auto';
      v.src = v.dataset.src;
    } else if (!r.timer) {
      // Ignore a fast swipe, but warm up the next row before it enters the viewport.
      r.timer = setTimeout(() => {
        r.timer = 0;
        if (blocked() || !r.near || v.hasAttribute('src')) return;
        v.preload = 'auto';
        v.src = v.dataset.src;
        update(r);
      }, 120);
    }
  }

  function update(r) {
    const v = r.video;
    if (blocked() || (!r.near && !r.visible)) {
      clearTimeout(r.timer);
      r.timer = 0;
    } else prepare(r);
    if (!r.visible || blocked()) {
      clearTimeout(r.retry);
      r.retry = 0;
      r.pending = null;
      if (!v.paused) v.pause();
      if (reduced.matches) v.classList.remove('playing');
      return;
    }
    if (r.pending || r.denied || v.error || !v.hasAttribute('src')) return;
    if (!v.paused) { show(r); return; }
    const attempt = v.play();
    r.pending = attempt;
    attempt?.then(() => {
      if (r.pending !== attempt) return;
      r.pending = null;
      show(r);
    }, error => {
      if (r.pending !== attempt) return;
      r.pending = null;
      if (!r.visible || blocked()) return;
      if (error.name === 'AbortError' && !r.retried) {
        r.retried = true;
        r.retry = setTimeout(() => update(r), 180);
        return;
      }
      r.denied = true;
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
      if (!r.visible) r.retried = false;
      update(r);
    }
  }, {threshold:[0,0.001]});
  for (const [link,r] of records) {
    r.video.addEventListener('playing', () => show(r));
    r.video.addEventListener('error', () => r.video.classList.remove('playing'));
    r.video.addEventListener('emptied', () => r.video.classList.remove('playing'));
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
  document.addEventListener('pointerup', retryVisible, {passive:true});
  document.addEventListener('keydown', retryVisible);
  document.addEventListener('visibilitychange', sync);
  // A tab or system interruption can pause inline video after visibilitychange.
  window.addEventListener('focus', retryVisible);
  window.addEventListener('online', () => {
    for (const r of records.values()) {
      if (!r.visible || blocked() || !r.video.error) continue;
      r.denied = false;
      r.video.load();
      update(r);
    }
  });
  window.addEventListener('pageshow', sync);
  reduced.addEventListener('change', sync);
  const changes = new MutationObserver(sync);
  dialogs.forEach(dialog => changes.observe(dialog, {attributes:true, attributeFilter:['open']}));
})();
