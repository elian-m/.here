const view = document.querySelector('#wheel-view');
const track = document.querySelector('#wheel-track');
const backButton = document.querySelector('#back-link');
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
  backButton.hidden = panes.length < 2;
}

function makeItem(entry) {
  const item = document.createElement('a');
  item.className = 'wheel-item';
  item.textContent = entry.label;

  if (entry.href) {
    item.href = entry.href;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
  } else {
    item.href = '#wheel-view';
    item.dataset.openWheel = 'placeholder';
    item.dataset.wheelTitle = entry.title || entry.label;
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
    { label: 'Company profile', title: `${title} — profile` },
    { label: 'Investment notes', title: `${title} — notes` },
    { label: 'Another placeholder', title: `${title} — more` }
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

backButton.addEventListener('click', () => {
  if (transitioning || panes.length < 2) return;
  transitioning = true;
  const leaving = panes.pop();
  const previous = panes.at(-1);
  leaving.classList.remove('is-current');
  leaving.classList.add('is-leaving');
  previous.classList.remove('is-behind');
  previous.classList.add('is-current');
  positionTrack();
  setTimeout(() => {
    leaving.remove();
    transitioning = false;
    previous.querySelector('.wheel')?.focus({ preventScroll: true });
  }, 640);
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
