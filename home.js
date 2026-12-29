'use strict';

const $ = (s, parent = document) => parent.querySelector(s);
const all = (s, parent = document) => [...parent.querySelectorAll(s)];
const zh = document.documentElement.lang.startsWith('zh');
const menu = $('.menu');
const nav = $('#sections');
const links = all('a', nav);
const sections = links.map(a => $(a.hash));
const locale = $('#locale');
const otherPage = locale.getAttribute('href');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.onclick = () => {
  toggleMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) links[0].focus({preventScroll:true});
};
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
$('header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) toggleMenu(false);
});

function highlight() {
  const last = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const anchor = sections.find(x => x.id === location.hash.slice(1) && x.getBoundingClientRect().top >= 60);
  const active = last ? anchor || sections.at(-1) : sections.filter(x => x.getBoundingClientRect().top <= 125).pop();
  links.forEach(link => {
    if (link.hash.slice(1) === active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const notes = all('.notebook[open]').find(d => {
    const r = d.getBoundingClientRect();
    return r.top < innerHeight * .6 && r.bottom > 90;
  });
  const feature = all('.feature').find(x => {
    const r = x.getBoundingClientRect();
    return r.top <= 140 && r.bottom >= 220;
  });
  const id = notes ? $('.chapter:not([hidden])', notes).id : feature?.id || active?.id;
  locale.href = otherPage + (id ? '#' + id : '');
}
let queued = false;
function scheduleHighlight() {
  if (!queued) requestAnimationFrame(() => { queued = false; highlight(); });
  queued = true;
}
window.addEventListener('scroll', scheduleHighlight, { passive: true });
window.addEventListener('resize', scheduleHighlight);
document.addEventListener('toggle', scheduleHighlight, true);

function select(button) {
  for (const option of button.parentElement.children) {
    const panel = document.getElementById(option.getAttribute('aria-controls'));
    const active = option === button;
    option.setAttribute('aria-pressed', String(active));
    panel.hidden = !active;
    if (!active) $('video', panel)?.pause();
  }
  scheduleHighlight();
}
for (const row of all('.switcher > .choices')) {
  const options = all('button', row);
  options.forEach(button => {
    button.onclick = () => select(button);
    button.onkeydown = event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const next = options[(options.indexOf(button) + step + options.length) % options.length];
      next.focus();
      select(next);
    };
  });
  select(options[0]);
}

// A reference rendering at six metres per second, trimmed to the 30–120 m segment.
for (const video of all('video')) {
  video.addEventListener('play', () => {
    for (const other of all('video')) if (video !== other) other.pause();
  });
  const player = video.closest('.player');
  if (!player) continue;
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'play';
  start.setAttribute('aria-label', (zh ? '播放' : 'Play ') + video.getAttribute('aria-label'));
  player.append(start);
  video.controls = false;
  function revealControls() {
    start.hidden = true;
    video.controls = true;
  }
  start.onclick = () => {
    revealControls();
    video.focus({preventScroll:true});
    video.play().catch(() => { if (video.paused) start.hidden = false; });
  };
  video.addEventListener('play', revealControls);
  video.addEventListener('ended', () => { start.hidden = false; video.controls = false; });
  const meter = $('output', player);
  if (meter) {
    const range = $('.trail-range input', player.parentElement);
    let requested = null;
    const display = distance => {
      meter.value = Math.round(distance) + ' m';
      range.setAttribute('aria-valuetext',meter.value);
    };
    function seek() {
      if (requested === null) return;
      video.currentTime = Math.min(requested, video.duration - 0.04);
      requested = null;
    }
    range.oninput = () => {
      video.pause();
      display(range.valueAsNumber);
      requested = (range.valueAsNumber - 30) / 6;
      if (video.readyState) seek();
      else if (video.preload === 'none') {
        video.preload = 'auto';
        video.load();
      }
    };
    video.addEventListener('loadedmetadata',seek);
    const position = () => {
      if (requested !== null || video.readyState === 0) return;
      range.value = 30 + video.currentTime * 6;
      display(range.valueAsNumber);
    };
    video.ontimeupdate = position;
    video.onseeking = position;
  }
}

for (const point of all('[data-fruit]')) {
  point.onclick = () => {
    for (const item of all('[data-fruit]')) {
      item.setAttribute('aria-pressed', String(item.dataset.fruit === point.dataset.fruit));
    }
  };
}
const demo = $('.demo');
demo.onclick = () => {
  demo.setAttribute('aria-pressed', String(demo.getAttribute('aria-pressed') !== 'true'));
  for (const child of demo.children) child.hidden = !child.hidden;
};

const dialog = $('dialog');
let images, current, originX;
function showPhoto(index) {
  current = (index + images.length) % images.length;
  const button = images[current];
  const title = button.textContent.trim();
  $('img', dialog).src = $('img', button).src;
  $('img', dialog).alt = title;
  $('#photo-title').textContent = title;
  $('.viewer-controls span', dialog).textContent = (current + 1) + ' / ' + images.length;
}
for (const button of all('[data-enlarge]')) {
  button.onclick = () => {
    images = all('[data-enlarge]', button.parentElement);
    showPhoto(images.indexOf(button));
    dialog.showModal();
  };
}
$('.close', dialog).onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
$('.viewer-controls button:first-child').onclick = () => showPhoto(current - 1);
$('.viewer-controls button:last-child').onclick = () => showPhoto(current + 1);
dialog.onkeydown = event => {
  if (event.key === 'ArrowRight') showPhoto(current + 1);
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
};
dialog.ontouchstart = e => { originX = e.touches[0].clientX; };
dialog.ontouchend = e => {
  const dx = e.changedTouches[0].clientX - originX;
  if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
};

function openBookmark() {
  const aliases = new Map(Object.entries({
    award:'news', hobbies:'contact', service:'community', publication:'research', publications:'research'
  }));
  const key = location.hash.slice(1);
  const el = document.getElementById(aliases.get(key) || key);
  if (!el) return;
  if (el.matches('details.row')) el.open = true;
  if (el.matches('.chapter, .feature')) {
    const details = el.closest('details') || $('details', el);
    details.open = true;
    if (el.matches('.chapter')) select($('button[aria-controls="' + el.id + '"]', details));
    (el.matches('.chapter') ? details : el).scrollIntoView({behavior:'instant'});
  } else if (aliases.has(key)) el.scrollIntoView();
  scheduleHighlight();
}
document.documentElement.classList.add('interactive');
window.addEventListener('hashchange', openBookmark);
openBookmark();
highlight();
