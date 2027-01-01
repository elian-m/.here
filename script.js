const wheel = document.querySelector('#investment-wheel');
const list = document.querySelector('.wheel-list');
const items = [...document.querySelectorAll('.wheel-item')];
let frame = 0;

function updateWheel() {
  frame = 0;
  const center = list.scrollTop + list.clientHeight / 2;
  const listTop = list.getBoundingClientRect().top;
  let closest = 0;
  let closestDistance = Infinity;

  items.forEach((item, index) => {
    const itemCenter = item.getBoundingClientRect().top - listTop + list.scrollTop + item.offsetHeight / 2;
    const distance = Math.abs(itemCenter - center);
    if (distance < closestDistance) {
      closest = index;
      closestDistance = distance;
    }
    item.classList.toggle('is-near', distance > 1 && distance <= 44);
    item.classList.remove('is-active');
  });

  items[closest].classList.add('is-active');
  wheel.setAttribute('aria-label', `Scrolling investment placeholders. Focused item ${closest + 1} of ${items.length}.`);
}

function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateWheel);
}

list.addEventListener('scroll', scheduleUpdate, { passive: true });

wheel.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();

  const active = items.findIndex((item) => item.classList.contains('is-active'));
  const next = event.key === 'Home' ? 0
    : event.key === 'End' ? items.length - 1
      : Math.max(0, Math.min(items.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)));
  const item = items[next];
  const itemTop = item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
  list.scrollTo({
    top: itemTop - (list.clientHeight - item.offsetHeight) / 2,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
  scheduleUpdate();
});

const initialItem = items[Math.floor(items.length / 2)];
const initialItemTop = initialItem.getBoundingClientRect().top - list.getBoundingClientRect().top;
list.scrollTop = initialItemTop - (list.clientHeight - initialItem.offsetHeight) / 2;
updateWheel();
