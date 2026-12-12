const catalogue = document.querySelector('#sonic-branding');
const films = document.querySelector('.work-section');
const switches = document.querySelectorAll('.work-switch button');
const tracks = catalogue.querySelectorAll('audio');
let current, transition;
function selectWork() {
  const sonic = location.hash === '#sonic-branding';
  const next = sonic ? catalogue : films;
  if (current === next) return;
  const old = current;
  current = next;
  transition?.cancel();
  const animate = old && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show() {
    if (current !== next) return;
    films.hidden = sonic;
    catalogue.hidden = !sonic;
    if (animate) transition = next.animate([{opacity:0},{opacity:1}], {duration:420,easing:'ease-out'});
  }
  if (animate && !old.hidden) {
    transition = old.animate([{opacity:getComputedStyle(old).opacity},{opacity:0}], {duration:160,fill:'forwards'});
    transition.onfinish = () => { transition.cancel(); show(); };
  } else show();
  for (const button of switches) button.setAttribute('aria-pressed', String((button.dataset.panel === 'sonic') === sonic));
  if (!sonic) tracks.forEach(track => track.pause());
}
for (const button of switches) button.onclick = () => {
  history.pushState(null, '', button.dataset.panel === 'sonic' ? '#sonic-branding' : location.pathname);
  selectWork();
};
catalogue.addEventListener('play', event => tracks.forEach(track => {
  if (track !== event.target) track.pause();
}), true);
window.addEventListener('hashchange', selectWork);
selectWork();
for (const audio of tracks) {
  const name = audio.getAttribute('aria-label');
  const controls = document.createElement('div');
  controls.className = 'sonic-player';
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path class="play-icon" d="M6 4.7Q6 2.8 7.7 3.8L20 11Q21.7 12 20 13L7.7 20.2Q6 21.2 6 19.3Z"/>
    <path class="pause-icon" d="M8.5 4v16M15.5 4v16"/>
  </svg>`;
  const progress = document.createElement('input');
  progress.type = 'range'; progress.min = 0; progress.max = 1; progress.step = '0.001'; progress.value = 0;
  progress.disabled = true; progress.setAttribute('aria-label', name + ' playback position');
  controls.append(button, progress);
  audio.after(controls); audio.controls = false;
  let frame;
  function draw() {
    progress.value = audio.duration && !audio.ended ? audio.currentTime / audio.duration : 0;
    progress.style.setProperty('--played', (progress.valueAsNumber * 100) + '%');
    if (!audio.paused && !audio.ended) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    button.toggleAttribute('data-playing', !audio.paused);
    button.setAttribute('aria-label', (audio.paused ? 'Play ' : 'Pause ') + name);
    progress.disabled = !(audio.duration > 0);
    draw();
  }
  button.onclick = () => { if (audio.paused) audio.play().catch(() => { button.setAttribute('aria-label','Retry ' + name); }); else audio.pause(); };
  progress.oninput = () => { audio.currentTime = progress.valueAsNumber * audio.duration;
    progress.style.setProperty('--played', (progress.valueAsNumber * 100) + '%'); };
  for (const event of ['play','pause','durationchange','ended','seeked']) audio.addEventListener(event,sync);
  sync();
}
