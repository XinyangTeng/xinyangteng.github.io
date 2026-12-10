const gallery = document.querySelector('#project-gallery');
const cards = [...gallery.querySelectorAll('.card')];
const tabs = [...document.querySelectorAll('.project-index a')];
const controls = document.querySelector('.gallery-controls');
const status = controls.querySelector('.gallery-status');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let scrollFrame = 0;

function updateSelection() {
  active = cards.reduce((nearest, card, index) =>
    Math.abs(card.offsetLeft - gallery.scrollLeft) < Math.abs(cards[nearest].offsetLeft - gallery.scrollLeft)
      ? index : nearest, 0);
  tabs.forEach((tab, index) => {
    if (active === index) tab.setAttribute('aria-current', 'true');
    else tab.removeAttribute('aria-current');
  });
  status.textContent = `${active + 1} / ${cards.length}`;
  controls.querySelector('[data-step="-1"]').disabled = active === 0;
  controls.querySelector('[data-step="1"]').disabled = active === cards.length - 1;
}

function goTo(index, behavior = reducedMotion.matches ? 'instant' : 'smooth') {
  const card = cards[Math.max(0, Math.min(index, cards.length - 1))];
  gallery.scrollTo({left: card.offsetLeft, behavior});
}

for (const [index, card] of cards.entries()) {
  const summary = document.createElement('div');
  summary.className = 'project-summary';
  summary.append(...[...card.children].slice(0, 3));
  const title = summary.querySelector('h3');
  title.id = card.id + '-title';
  card.setAttribute('aria-labelledby', title.id);
  const detail = document.createElement('div');
  detail.className = 'project-detail';
  detail.id = card.id + '-detail';
  detail.append(...card.children);
  const detailTitle = document.createElement('h4');
  detailTitle.className = 'project-detail-title';
  detailTitle.textContent = title.textContent;
  const purpose = summary.querySelector('p:last-child').cloneNode(true);
  detail.prepend(detailTitle, purpose);
  const art = document.createElement('div');
  art.className = 'project-art';
  art.setAttribute('aria-hidden', 'true');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'project-toggle';
  toggle.setAttribute('aria-controls', detail.id);
  let pinned = false;
  let hovering = false;
  let dismissed = false;

  function render() {
    const open = pinned || (hovering && !dismissed);
    card.classList.toggle('is-open', open);
    detail.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '收起详情' : '查看详情';
  }
  function close() {
    pinned = false;
    dismissed = true;
    render();
  }
  card.append(art, summary, toggle, detail);
  card.addEventListener('pointerenter', event => {
    if (!finePointer.matches || event.pointerType === 'touch') return;
    hovering = true;
    dismissed = false;
    render();
  });
  card.addEventListener('pointerleave', () => {
    hovering = false;
    dismissed = false;
    if (detail.contains(document.activeElement)) pinned = true;
    card.style.removeProperty('--mag-x');
    card.style.removeProperty('--mag-y');
    render();
  });
  card.addEventListener('pointermove', event => {
    if (!hovering || reducedMotion.matches) return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--mag-x', ((event.clientX - bounds.left) / bounds.width - .5) * 22 + 'px');
    card.style.setProperty('--mag-y', ((event.clientY - bounds.top) / bounds.height - .5) * 16 + 'px');
  });
  toggle.addEventListener('click', () => {
    if (toggle.getAttribute('aria-expanded') === 'true') close();
    else {
      pinned = true;
      render();
    }
  });
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.stopPropagation();
      toggle.focus();
      close();
    }
  });
  tabs[index].addEventListener('click', event => {
    event.preventDefault();
    goTo(index);
  });
  render();
}

gallery.classList.add('gallery-ready');
gallery.tabIndex = 0;
gallery.setAttribute('aria-label', '横向项目展览，可用方向键切换');
controls.hidden = false;
gallery.addEventListener('scroll', () => {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(updateSelection);
}, {passive:true});
gallery.addEventListener('keydown', event => {
  if (event.target !== gallery) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    goTo(active + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
controls.addEventListener('click', event => {
  if (event.target.matches('[data-step]')) goTo(active + Number(event.target.dataset.step));
});
window.addEventListener('hashchange', () => {
  const index = cards.findIndex(card => '#' + card.id === location.hash);
  if (index !== -1) goTo(index);
});
const initial = cards.findIndex(card => '#' + card.id === location.hash);
if (initial !== -1) goTo(initial, 'instant');
updateSelection();

if (!reducedMotion.matches) {
  const targets = [...document.querySelectorAll('#project-gallery, #experience article, #publications article, #education article')];
  let revealFrame = 0;
  function updateReveal() {
    revealFrame = 0;
    const viewportHeight = window.innerHeight;
    for (const target of targets) {
      const {top, bottom} = target.getBoundingClientRect();
      const visibleHeight = Math.min(bottom, viewportHeight) - Math.max(top, 0);
      if (visibleHeight <= 0) target.classList.add('reveal-pending');
      else if (visibleHeight >= Math.min(75, (bottom - top) * .3)) {
        target.classList.remove('reveal-pending');
      }
    }
  }
  function scheduleReveal() {
    if (!revealFrame) revealFrame = requestAnimationFrame(updateReveal);
  }
  targets.forEach(target => {
    target.classList.add('scroll-reveal');
    const {top, bottom} = target.getBoundingClientRect();
    if (Math.min(bottom, innerHeight) - Math.max(top, 0) < Math.min(75, (bottom - top) * .3)) {
      target.classList.add('reveal-pending');
    }
  });
  window.addEventListener('scroll', scheduleReveal, {passive:true});
  window.addEventListener('resize', scheduleReveal);
  scheduleReveal();
}
