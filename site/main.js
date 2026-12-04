'use strict';

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const mobile = window.matchMedia('(max-width: 1180px)');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

navigation.classList.add('enhanced');
menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !mobile.matches) return;
  setMenu(false);
  const target = document.querySelector(link.hash);
  if (!target) return;
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});
mobile.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

const gallery = document.querySelector('#gallery-rail');
const filters = document.querySelector('.filters');
const galleryStatus = document.querySelector('#gallery-status');
const galleryEmpty = document.querySelector('#gallery-empty');
const galleryControls = document.querySelector('.gallery-controls');
const galleryPrev = galleryControls.querySelector('.gallery-prev');
const galleryNext = galleryControls.querySelector('.gallery-next');
const lightbox = document.querySelector('#lightbox');
const lightImage = lightbox.querySelector('img');
const lightStatus = document.querySelector('#light-status');
const lightPrev = lightbox.querySelector('.light-prev');
const lightNext = lightbox.querySelector('.light-next');
const close = lightbox.querySelector('.light-close');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let displayed = photos;
let active = 0;
let trigger;
let swipeStart;

function photoUrl(id, small = false) {
  return `assets/photos/${String(id).padStart(2, '0')}${small ? '-preview' : '-full'}.webp`;
}

function makeTile([id, , description, previewWidth, width, height], index) {
  const button = document.createElement('button');
  const img = document.createElement('img');
  button.type = 'button';
  button.className = 'gallery-image';
  button.tabIndex = -1;
  button.setAttribute('aria-label', `Увеличить фото: ${description}`);
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.draggable = false;
  img.src = photoUrl(id, true);
  img.width = width;
  img.height = height;
  if (previewWidth < width) {
    img.srcset = `${photoUrl(id, true)} ${previewWidth}w, ${photoUrl(id)} ${width}w`;
    img.sizes = '(max-width: 700px) 82vw, (max-width: 1466px) 42vw, 620px';
  }
  button.append(img);
  button.addEventListener('click', () => {
    trigger = button;
    active = index;
    showPhoto();
    lightbox.showModal();
    close.focus();
  });
  return button;
}

function updateGalleryControls() {
  const remaining = gallery.scrollWidth - gallery.clientWidth - gallery.scrollLeft;
  galleryControls.hidden = gallery.scrollWidth <= gallery.clientWidth + 2;
  galleryPrev.disabled = gallery.scrollLeft <= 2;
  galleryNext.disabled = remaining <= 2;
}

function renderGallery(category = 'all') {
  displayed = category === 'all' ? photos : photos.filter(([, type]) => type === category);
  gallery.replaceChildren(...displayed.map(makeTile));
  gallery.hidden = displayed.length === 0;
  galleryEmpty.hidden = displayed.length > 0;
  gallery.scrollTo({ left: 0, behavior: 'instant' });
  galleryStatus.textContent = displayed.length
    ? `Фотографий в категории: ${displayed.length}. Стрелки вправо и влево листают ленту. Enter открывает выбранный кадр.`
    : '';
  updateGalleryControls();
}

function moveGallery(direction) {
  const [first, second] = gallery.children;
  if (!second) return;
  const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
  gallery.scrollBy({ left: step * direction, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
}

for (const [key, label] of Object.entries(categories)) {
  const filter = document.createElement('button');
  filter.type = 'button';
  filter.className = 'filter';
  filter.textContent = label;
  filter.setAttribute('aria-pressed', String(key === 'all'));
  filter.addEventListener('click', () => {
    filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    filter.setAttribute('aria-pressed', 'true');
    renderGallery(key);
  });
  filters.append(filter);
}

galleryPrev.addEventListener('click', () => moveGallery(-1));
galleryNext.addEventListener('click', () => moveGallery(1));
gallery.addEventListener('scroll', updateGalleryControls, { passive: true });
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveGallery(event.key === 'ArrowLeft' ? -1 : 1);
  }
  if (event.target === gallery && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    const left = gallery.getBoundingClientRect().left;
    [...gallery.children].find(tile => tile.getBoundingClientRect().left >= left - 3)?.click();
  }
});
new ResizeObserver(updateGalleryControls).observe(gallery);
renderGallery();

function showPhoto() {
  const [id, , description] = displayed[active];
  lightImage.src = photoUrl(id);
  lightImage.alt = description;
  lightStatus.textContent = `${description} · ${active + 1} из ${displayed.length}`;
  lightPrev.disabled = lightNext.disabled = displayed.length < 2;
}

function stepPhoto(direction) {
  if (displayed.length < 2) return;
  active = (active + direction + displayed.length) % displayed.length;
  showPhoto();
}

close.addEventListener('click', () => lightbox.close());
lightPrev.addEventListener('click', () => stepPhoto(-1));
lightNext.addEventListener('click', () => stepPhoto(1));
lightbox.addEventListener('click', event => {
  if (event.target === lightbox || event.target.classList.contains('lightbox-layout')) lightbox.close();
});
lightbox.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
lightbox.addEventListener('touchstart', event => {
  swipeStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
lightbox.addEventListener('touchcancel', () => { swipeStart = null; });
lightbox.addEventListener('touchend', event => {
  if (!swipeStart) return;
  const end = event.changedTouches[0];
  const horizontal = end.clientX - swipeStart.clientX;
  const vertical = end.clientY - swipeStart.clientY;
  swipeStart = null;
  if (Math.abs(horizontal) > 48 && Math.abs(horizontal) > Math.abs(vertical) * 1.4) {
    stepPhoto(horizontal < 0 ? 1 : -1);
  }
}, { passive: true });

if (teachers.length) {
  const template = document.querySelector('#teacher-template');
  const cards = teachers.map(teacher => {
    const card = template.content.cloneNode(true);
    for (const field of card.querySelectorAll('[data-field]')) {
      field.textContent = teacher[field.dataset.field] ?? '';
    }
    const frame = card.querySelector('.teacher-portrait');
    const portrait = frame.querySelector('img');
    const [, , , previewWidth, width, height] = photos.find(([id]) => id === teacher.photo);
    frame.dataset.portrait = teacher.portrait;
    portrait.src = photoUrl(teacher.photo, true);
    portrait.width = width;
    portrait.height = height;
    if (previewWidth < width) {
      portrait.srcset = `${photoUrl(teacher.photo, true)} ${previewWidth}w, ${photoUrl(teacher.photo)} ${width}w`;
      portrait.sizes = '(max-width: 720px) 90vw, (max-width: 1050px) 40vw, 24vw';
    }
    return card;
  });
  document.querySelector('.teacher-grid').replaceChildren(...cards);
}

const form = document.querySelector('#request-form');
const submit = form.querySelector('[type="submit"]');
const unavailable = document.querySelector('#form-unavailable');
const status = form.querySelector('.form-status');
const telegram = document.querySelector('#telegram-link');
const phone = form.elements.phone;
const name = form.elements.name;

function isHttps(value, host) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (!host || url.hostname === host);
  } catch {
    return false;
  }
}

if (isHttps(settings.telegramUrl, 't.me')) {
  telegram.href = settings.telegramUrl;
  telegram.hidden = false;
}
if (isHttps(settings.formEndpoint)) {
  submit.disabled = false;
  unavailable.hidden = true;
}

document.querySelectorAll('[data-purpose]').forEach(link => {
  link.addEventListener('click', () => {
    form.elements.purpose.value = link.dataset.purpose;
  });
});

for (const input of [phone, name]) {
  input.addEventListener('input', () => input.setCustomValidity(''));
}

function setStatus(message, failed = false) {
  status.textContent = message;
  status.hidden = !message;
  status.dataset.error = String(failed);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;

  const digits = phone.value.replace(/\D/g, '');
  const validPhone = /^\+?[\d\s().-]+$/.test(phone.value.trim()) && digits.length >= 10 && digits.length <= 15;
  phone.setCustomValidity(validPhone ? '' : 'Введите номер телефона из 10–15 цифр.');
  name.setCustomValidity(name.value.trim().length >= 2 ? '' : 'Введите имя родителя.');
  if (!form.reportValidity()) return;

  const payload = Object.fromEntries(new FormData(form));
  payload.consent = form.elements.consent.checked;
  submit.disabled = true;
  form.setAttribute('aria-busy', 'true');
  setStatus('Отправляем заявку…');
  try {
    const response = await fetch(settings.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok || !(await response.json()).ok) throw new Error('Submission failed');
    form.reset();
    setStatus('Спасибо! Ваша заявка отправлена. Мы свяжемся с вами в ближайшее время.');
  } catch {
    setStatus('Не удалось отправить заявку. Попробуйте ещё раз или позвоните нам.', true);
  } finally {
    form.removeAttribute('aria-busy');
    submit.disabled = false;
    status.focus({ preventScroll: true });
  }
});

if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('on-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('main .section-head, main .section-copy, .mission .centered')
    .forEach(element => observer.observe(element));
}
