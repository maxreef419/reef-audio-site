(() => {
  const controls = document.querySelector('.project-filters');
  const section = controls.closest('.work-section');
  const cards = [...section.querySelectorAll('.project')];
  const spreads = [...section.querySelectorAll('.film-spread')];
  const message = section.querySelector('.filter-empty');
  const more = section.querySelector('.more-work-row');
  // Pair the visible films in source order. Only phone landscape reads these values.
  function layoutPairs(visible) {
    for (let i = 0; i < visible.length; i += 2) {
      const pair = visible.slice(i, i + 2);
      const tall = i % 4 === 2;
      if (pair.length === 2 && pair[0].dataset.width === (tall ? '2' : '1')) pair.reverse();
      pair.forEach((card, j) => {
        card.style.setProperty('--pair-order', i + j);
        card.style.setProperty('--pair-width', j === Number(tall) ? 2 : 1);
        card.style.setProperty('--pair-height', tall ? 2 : 1);
      });
    }
  }
  let original;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const category = button.textContent;
    if (!original) original = new Map([...cards, ...spreads].map(el => [el, el.hidden]));
    const all = category === 'All';
    section.classList.toggle('filtered-work', !all);
    for (const card of cards) {
      const tags = [...card.querySelectorAll('.roles span')];
      card.hidden = all ? original.get(card) : !tags.some(tag => tag.textContent === category);
    }
    for (const spread of spreads) spread.hidden = all ? original.get(spread) : !spread.querySelector('.project:not([hidden])');
    if (!all) layoutPairs(cards.filter(card => !card.hidden));
    if (more) more.hidden = !all;
    message.hidden = all || cards.some(card => !card.hidden);
    message.textContent = message.hidden ? '' : 'No projects tagged ' + category.toLowerCase() + ' yet.';
    for (const item of controls.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button));
    if (all) original = null;
  });
})();
