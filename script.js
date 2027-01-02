const view = document.querySelector('#wheel-view');
const track = document.querySelector('#wheel-track');
const panes = [...track.querySelectorAll('.wheel-pane')];
const rowHeight = 28;
const defaultPad = 94;
let animationFrame = 0;
let transitioning = false;

function itemsIn(pane) {
  return [...pane.querySelectorAll('.wheel-item')];
}

function updateWheel(pane) {
  const list = pane.querySelector('.wheel-list');
  const items = itemsIn(pane);
  if (!list || !items.length) return;

  const center = list.scrollTop + list.clientHeight / 2;
  const listTop = list.getBoundingClientRect().top;
  let closestIndex = 0;
  let closestDistance = Infinity;

  items.forEach((item, index) => {
    const itemCenter = item.getBoundingClientRect().top - listTop + list.scrollTop + item.offsetHeight / 2;
    const distance = Math.abs(itemCenter - center);
    if (distance < closestDistance) {
      closestIndex = index;
      closestDistance = distance;
    }
    item.classList.toggle('is-near', distance > 1 && distance <= 44);
    item.classList.remove('is-active');
  });

  items[closestIndex].classList.add('is-active');
  list.setAttribute('aria-label', `Wheel links. Focused item ${closestIndex + 1} of ${items.length}.`);
}

function scheduleWheelUpdate(pane) {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(() => {
    animationFrame = 0;
    updateWheel(pane);
  });
}

function centerOffset() {
  const paneWidth = panes[0].getBoundingClientRect().width;
  const overlap = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pane-overlap')) || 92;
  return (view.clientWidth - paneWidth) / 2 - (panes.length - 1) * (paneWidth - overlap);
}

function positionTrack() {
  track.style.transform = `translateX(${centerOffset()}px)`;
}

function makeItem(entry) {
  const item = document.createElement(entry.href || entry.opensWheel ? 'a' : 'span');
  item.className = 'wheel-item';
  item.textContent = entry.label;

  if (entry.href) {
    item.href = entry.href;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
  } else if (entry.opensWheel) {
    item.href = '#wheel-view';
    item.dataset.openWheel = entry.opensWheel;
    item.dataset.wheelTitle = entry.title || entry.label;
  } else {
    item.setAttribute('role', 'listitem');
  }
  return item;
}

function makePane(title, entries, caption = title) {
  const pane = document.createElement('section');
  pane.className = 'wheel-pane is-entering';
  pane.setAttribute('aria-label', `${title} wheel`);

  const heading = document.createElement('p');
  heading.className = 'wheel-caption';
  heading.textContent = caption;

  const wheel = document.createElement('div');
  wheel.className = 'wheel';
  wheel.tabIndex = 0;
  wheel.setAttribute('aria-label', `${title} scrolling wheel`);

  const list = document.createElement('div');
  list.className = 'wheel-list';
  list.setAttribute('role', 'list');
  const initialIndex = Math.floor((entries.length - 1) / 2);
  list.style.setProperty('--wheel-pad-top', `${Math.max(0, defaultPad - initialIndex * rowHeight)}px`);
  entries.forEach((entry) => list.append(makeItem(entry)));
  wheel.append(list);
  pane.append(heading, wheel);
  list.addEventListener('scroll', () => scheduleWheelUpdate(pane), { passive: true });

  wheel.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = itemsIn(pane);
    const activeIndex = Math.max(0, items.findIndex((item) => item.classList.contains('is-active')));
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? items.length - 1
        : Math.max(0, Math.min(items.length - 1, activeIndex + (event.key === 'ArrowDown' ? 1 : -1)));
    const item = items[nextIndex];
    const itemTop = item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    list.scrollTo({
      top: itemTop - (list.clientHeight - item.offsetHeight) / 2,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  });

  return pane;
}

function placeholderEntries(title) {
  return [
    { label: 'Company profile' },
    { label: 'Investment notes' },
    { label: 'Another placeholder' }
  ];
}

function entriesFor(key, title) {
  if (key === 'websites') {
    return [
      { label: 'Dragonfly-Eye', href: 'https://www.dragonfly-eye.online/' },
      { label: 'Ludwig Wittgenstein drawings by Jorinde Voigt', href: 'https://messerwerferin.wordpress.com/2012/03/28/ludwig-wittgenstein-drawings-by-jorinde-voigt/' }
    ];
  }
  return placeholderEntries(title);
}

function openWheel(title, key) {
  if (transitioning) return;
  const previous = panes.at(-1);
  previous.classList.remove('is-current');
  previous.classList.add('is-behind');

  const caption = key === 'websites' ? 'websites i like' : title;
  const pane = makePane(title, entriesFor(key, title), caption);
  track.append(pane);
  panes.push(pane);
  updateWheel(pane);
  transitioning = true;
  track.getBoundingClientRect();
  requestAnimationFrame(() => {
    pane.classList.remove('is-entering');
    pane.classList.add('is-current');
    positionTrack();
    setTimeout(() => {
      transitioning = false;
      pane.querySelector('.wheel')?.focus({ preventScroll: true });
    }, 640);
  });
}

track.addEventListener('click', (event) => {
  const item = event.target.closest('.wheel-item');
  if (!item || !track.contains(item) || !item.dataset.openWheel) return;
  event.preventDefault();
  openWheel(item.dataset.wheelTitle || item.textContent.trim(), item.dataset.openWheel);
});

function returnToMain() {
  if (transitioning || panes.length < 2) return false;
  transitioning = true;
  const root = panes[0];
  const leaving = panes.slice(1);
  leaving.forEach((pane) => {
    pane.classList.remove('is-current', 'is-behind');
    pane.classList.add('is-leaving');
    pane.setAttribute('aria-hidden', 'true');
  });
  root.classList.remove('is-behind', 'is-leaving');
  root.classList.add('is-current');
  root.removeAttribute('aria-hidden');
  panes.splice(1);
  positionTrack();
  setTimeout(() => {
    leaving.forEach((pane) => pane.remove());
    transitioning = false;
    root.querySelector('.wheel')?.focus({ preventScroll: true });
  }, 640);
  return true;
}

let pointerStart = null;
let mouseStart = null;
let suppressClick = false;

function isRightSwipe(start, event) {
  const deltaX = event.clientX - start.x;
  const deltaY = event.clientY - start.y;
  return deltaX > 64 && deltaX > Math.abs(deltaY) * 1.25;
}

view.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' || event.button !== 0) return;
  pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});

window.addEventListener('pointermove', (event) => {
  if (!pointerStart || pointerStart.id !== event.pointerId || !isRightSwipe(pointerStart, event)) return;
  if (!returnToMain()) return;
  pointerStart = null;
  suppressClick = true;
  event.preventDefault();
}, { passive: false });

window.addEventListener('pointerup', (event) => {
  if (!pointerStart || pointerStart.id !== event.pointerId) return;
  const shouldReturn = isRightSwipe(pointerStart, event);
  pointerStart = null;
  if (shouldReturn) suppressClick = returnToMain();
});

window.addEventListener('pointercancel', () => { pointerStart = null; });

view.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  mouseStart = { x: event.clientX, y: event.clientY };
});

window.addEventListener('mousemove', (event) => {
  if (!mouseStart || !isRightSwipe(mouseStart, event)) return;
  if (!returnToMain()) return;
  mouseStart = null;
  suppressClick = true;
  event.preventDefault();
});

window.addEventListener('mouseup', (event) => {
  if (!mouseStart) return;
  const shouldReturn = isRightSwipe(mouseStart, event);
  mouseStart = null;
  if (shouldReturn) suppressClick = returnToMain();
});

view.addEventListener('click', (event) => {
  if (!suppressClick) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  suppressClick = false;
}, true);

view.addEventListener('wheel', (event) => {
  if (event.deltaX > 52 && event.deltaX > Math.abs(event.deltaY) * 1.15 && returnToMain()) {
    event.preventDefault();
  }
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') returnToMain();
});

track.addEventListener('scroll', () => {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(() => {
    animationFrame = 0;
    panes.forEach(updateWheel);
  });
}, { passive: true });

panes.forEach((pane) => {
  pane.querySelector('.wheel-list')?.addEventListener('scroll', () => scheduleWheelUpdate(pane), { passive: true });
  updateWheel(pane);
});
positionTrack();
window.addEventListener('resize', positionTrack);
