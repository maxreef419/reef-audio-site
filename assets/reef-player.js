(() => {
  'use strict';
  const dialog = document.querySelector('#film-viewer');
  if (!dialog) return;
  const screen = dialog.querySelector('.viewer-screen');
  const links = [...document.querySelectorAll('[data-film]')];
  const close = dialog.querySelector('.viewer-close');
  let origin = null;
  let previousOverflow = '';
  let keyboardReturn = false;

  links.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) return;
    origin = link;
    keyboardReturn = event.detail === 0;
    dialog.classList.toggle('pointer-open', !keyboardReturn);
    link.classList.toggle('pointer-return', !keyboardReturn);
    const client = link.querySelector('h3').textContent;
    const campaign = link.querySelector('.caption p').textContent;
    dialog.querySelector('#viewer-title').textContent = client;
    dialog.querySelector('#viewer-campaign').textContent = campaign;
    const credit = link.querySelector('.project-credit')?.textContent || '';
    const role = dialog.querySelector('#viewer-role');
    role.textContent = credit;
    role.hidden = !credit;
    const local = link.dataset.local;
    const frame = document.createElement(local ? 'video' : 'iframe');
    if (local) {
      frame.controls = true;
      frame.autoplay = true;
      frame.playsInline = true;
      frame.src = link.href;
    } else {
      const privacyHash = new URL(link.href).pathname.match(/^\/\d+\/([a-z0-9]+)\/?$/i)?.[1];
      const params = new URLSearchParams({
        ...(privacyHash ? { h: privacyHash } : {}),
        autoplay: '1',
        title: '0',
        byline: '0',
        portrait: '0',
        dnt: '1'
      });
      frame.title = `${client} — ${campaign}`;
      frame.src = `https://player.vimeo.com/video/${link.dataset.film}?${params}`;
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
    }
    screen.replaceChildren(frame);
    document.querySelectorAll('.film-preview').forEach(video => video.pause());
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    close.focus({ preventScroll: true });
  }));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    screen.replaceChildren();
    document.body.style.overflow = previousOverflow;
    if (origin) {
      origin.classList.toggle('pointer-return', !keyboardReturn);
      origin.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', event => {
    if (!['Tab', 'Escape', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    links.forEach(link => link.classList.remove('pointer-return'));
    if (dialog.open) {
      keyboardReturn = true;
      dialog.classList.remove('pointer-open');
    }
  }, true);
})();
