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
  function pause(record) {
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
    if (!video.src) video.src = video.dataset.src;
    video.muted = true;
    let result;
    try { result = video.play(); } catch { return; }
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
    });
  }
  function sync() {
    syncRemote();
    if (blocked()) { desired.clear(); records.forEach(pause); return; }
    desired = new Set(visible);
    records.forEach(record => desired.has(record) ? play(record) : pause(record));
  }
  const remote = [...document.querySelectorAll('.remote-preview')];
  const nearby = new Set();
  function syncRemote() {
    for (const slot of remote) {
      if (blocked() || !nearby.has(slot)) { if (slot.firstChild) slot.replaceChildren(); continue; }
      if (slot.firstChild) continue;
      const frame = document.createElement('iframe');
      frame.tabIndex = -1;
      frame.title = 'Film preview';
      frame.allow = 'autoplay';
      frame.src = 'https://player.vimeo.com/video/' + slot.dataset.vimeo + '?background=1&autoplay=1&loop=1&muted=1&playsinline=1';
      slot.append(frame);
    }
  }
  if (remote.length) {
    const remoteObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) nearby.add(entry.target);
        else nearby.delete(entry.target);
      }
      syncRemote();
    });
    remote.forEach(slot => remoteObserver.observe(slot));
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
    record.video.addEventListener('error', () => pause(record));
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  dialogs.forEach(dialog => dialog.addEventListener('close', sync));
  if ('MutationObserver' in window) {
    const changes = new MutationObserver(sync);
    dialogs.forEach(dialog => changes.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
  }
})();
