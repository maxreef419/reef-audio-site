(() => {
  const viewport = document.querySelector('[data-clients-viewport]');
  if (!viewport || !viewport.animate) return;
  const list = viewport.querySelector('ul');
  const track = document.createElement('div');
  track.className = 'client-loop';
  const copy = list.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.append(list, copy);
  viewport.replaceChildren(track);
  viewport.querySelectorAll('img').forEach(img => { img.loading = 'eager'; img.draggable = false; });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const speed = 0.056;
  let motion, period, drag;
  function configure() {
    const phase = motion && period ? (motion.currentTime % period) / period : 0;
    motion?.cancel();
    motion = null;
    viewport.classList.toggle('client-loop-active', !reduced.matches);
    if (reduced.matches || !list.offsetWidth) return;
    viewport.scrollLeft = 0;
    period = list.getBoundingClientRect().width / speed;
    motion = track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],
      {duration:period,iterations:Infinity,easing:'linear'});
    motion.currentTime = phase * period;
  }
  function shift(pixels) {
    motion.currentTime = ((motion.currentTime + pixels / speed) % period + period) % period;
  }
  viewport.addEventListener('pointerdown', event => {
    if (!motion || !event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, horizontal:false};
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!motion || event.pointerId !== drag?.id) return;
    const dx = drag.x - event.clientX;
    if (!drag.horizontal && Math.abs(dx) < Math.max(4, Math.abs(event.clientY - drag.y))) return;
    drag.horizontal = true;
    shift(dx);
    drag.x = event.clientX;
  });
  viewport.addEventListener('lostpointercapture', () => { drag = null; });
  viewport.addEventListener('wheel', event => {
    if (motion && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      shift(event.deltaX);
    }
  }, {passive:false});
  viewport.addEventListener('keydown', event => {
    if (!motion || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    shift(event.key === 'ArrowRight' ? 140 : -140);
  });
  new ResizeObserver(configure).observe(list);
  reduced.addEventListener('change', configure);
  configure();
})();
