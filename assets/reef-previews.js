(() => {
  'use strict';
  const videos = [...document.querySelectorAll('.film-preview')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialogs = [...document.querySelectorAll('dialog')];
  const blocked = () => reduced.matches || document.hidden || dialogs.some(d => d.open);
  const supportsHEVC = videos[0].canPlayType('video/mp4; codecs="hvc1.1.6.L90.B0"') === 'probably';
  const records = new Map(videos.map(video => {
    const link = video.closest('.film-link');
    video.autoplay = false;
    video.defaultMuted = video.muted = true;
    return [link, {video, image:link.querySelector('img'), near:false, visible:false, pending:null, denied:false, timer:0, hevc:false}];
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

  // Allow a quick swipe to pass without fetching every intervening movie.
  function prepare(r) {
    const v = r.video;
    if (r.timer || !v.dataset.src || v.hasAttribute('src')) return;
    r.timer = setTimeout(() => {
      r.timer = 0;
      if (blocked() || (!r.near && !r.visible)) return;
      r.hevc = supportsHEVC && !!v.dataset.hevc;
      v.preload = 'auto';
      v.src = r.hevc ? v.dataset.hevc : v.dataset.src;
      update(r);
    }, r.visible ? 60 : 160);
  }

  function update(r) {
    const v = r.video;
    const stop = blocked();
    if (stop || (!r.near && !r.visible)) {
      clearTimeout(r.timer);
      r.timer = 0;
    } else prepare(r);
    if (!r.visible || stop) {
      if (!v.paused || r.pending) v.pause();
      r.pending = null;
      // Preserve the last decoded frame across scrolling and modal transitions.
      if (reduced.matches) v.classList.remove('playing');
      if (!r.near || stop) fallback(r, false);
      return;
    }
    if (r.pending || !v.hasAttribute('src')) return;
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
      if (r.hevc && error.name === 'NotSupportedError') {
        useOriginal(r);
        return;
      }
      r.denied = true;
      fallback(r, true);
    });
  }

  // Some devices advertise HEVC but cannot decode a particular stream.
  function useOriginal(r) {
    r.hevc = false;
    r.denied = false;
    r.pending = null;
    r.video.src = r.video.dataset.src;
    update(r);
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
      if (r.visible && r.timer) {
        clearTimeout(r.timer);
        r.timer = 0;
      }
      update(r);
    }
  }, {threshold:[0,0.001]});
  for (const [link,r] of records) {
    r.video.addEventListener('playing', () => show(r));
    r.video.addEventListener('error', () => {
      if (r.hevc) useOriginal(r);
      else if (r.visible && !blocked()) fallback(r, true);
    });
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
