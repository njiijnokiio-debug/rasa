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

const gallery = document.querySelector('#gallery-grid');
const filters = document.querySelector('.filters');
const galleryStatus = document.querySelector('#gallery-status');
const more = document.querySelector('#more-photos');
const lightbox = document.querySelector('#lightbox');
const lightImage = lightbox.querySelector('img');
const lightCaption = lightbox.querySelector('figcaption');
const prev = lightbox.querySelector('.light-prev');
const next = lightbox.querySelector('.light-next');
const close = lightbox.querySelector('.light-close');
const batch = 9;
let category = 'all';
let limit = batch;
let displayed = photos;
let active = 0;
let trigger;

function photoUrl(id, small = false) {
  return `assets/photos/${String(id).padStart(2, '0')}${small ? '-small' : ''}.webp`;
}

function makeTile([id, , caption], index) {
  const button = document.createElement('button');
  const media = document.createElement('span');
  const label = document.createElement('span');
  const expand = document.createElement('span');
  const img = document.createElement('img');
  button.type = 'button';
  button.className = 'gallery-image';
  const featured = index === 0 && displayed.length >= 3;
  button.classList.toggle('gallery-image-featured', featured);
  media.className = 'gallery-media';
  label.className = 'gallery-caption';
  label.textContent = caption;
  expand.className = 'gallery-expand';
  expand.setAttribute('aria-hidden', 'true');
  button.setAttribute('aria-label', `Увеличить фото: ${caption}`);
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = photoUrl(id, !featured);
  media.append(img, expand);
  button.append(media, label);
  button.addEventListener('click', () => {
    trigger = button;
    active = index;
    showPhoto();
    lightbox.showModal();
    close.focus();
  });
  return button;
}

function renderGallery() {
  displayed = category === 'all' ? photos : photos.filter(([, type]) => type === category);
  gallery.replaceChildren(...displayed.slice(0, limit).map(makeTile));
  if (!displayed.length) {
    const empty = document.createElement('p');
    empty.className = 'gallery-empty';
    empty.textContent = 'Фотографии педагогов появятся здесь.';
    gallery.append(empty);
  }
  updateGalleryFooter();
}

function updateGalleryFooter() {
  more.hidden = limit >= displayed.length;
  galleryStatus.textContent = displayed.length
    ? `Показано ${Math.min(limit, displayed.length)} из ${displayed.length}`
    : '';
}

for (const [key, label] of Object.entries(categories)) {
  const filter = document.createElement('button');
  filter.type = 'button';
  filter.className = 'filter';
  filter.textContent = label;
  filter.setAttribute('aria-pressed', String(key === category));
  filter.addEventListener('click', () => {
    filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    filter.setAttribute('aria-pressed', 'true');
    category = key;
    limit = batch;
    renderGallery();
  });
  filters.append(filter);
}
more.addEventListener('click', () => {
  const firstAdded = limit;
  limit += batch;
  displayed.slice(firstAdded, limit).forEach((photo, index) => {
    gallery.append(makeTile(photo, firstAdded + index));
  });
  updateGalleryFooter();
  gallery.children[firstAdded]?.focus();
});
renderGallery();

function showPhoto() {
  const [id, , caption] = displayed[active];
  lightImage.src = photoUrl(id);
  lightImage.alt = caption;
  lightCaption.textContent = `${caption} · ${active + 1} из ${displayed.length}`;
  prev.disabled = next.disabled = displayed.length < 2;
}

function stepPhoto(direction) {
  active = (active + direction + displayed.length) % displayed.length;
  showPhoto();
}

close.addEventListener('click', () => lightbox.close());
prev.addEventListener('click', () => stepPhoto(-1));
next.addEventListener('click', () => stepPhoto(1));
lightbox.addEventListener('click', event => {
  if (event.target === lightbox || event.target.classList.contains('lightbox-layout')) lightbox.close();
});
lightbox.addEventListener('close', () => trigger?.focus());
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

if (teachers.length) {
  const template = document.querySelector('#teacher-template');
  const cards = teachers.map(teacher => {
    const card = template.content.cloneNode(true);
    for (const field of card.querySelectorAll('[data-field]')) {
      field.textContent = teacher[field.dataset.field] ?? '';
    }
    const portrait = card.querySelector('img');
    portrait.src = teacher.photo;
    portrait.alt = teacher.name;
    return card;
  });
  document.querySelector('.teacher-grid').replaceChildren(...cards);
}

const form = document.querySelector('#request-form');
const submit = form.querySelector('[type="submit"]');
const unavailable = document.querySelector('#form-unavailable');
const status = form.querySelector('.form-status');
const telegram = document.querySelector('#telegram-link');
const mobileAction = document.querySelector('.mobile-action');
const contactObserver = new IntersectionObserver(([entry]) => {
  mobileAction.classList.toggle('is-away', entry.isIntersecting);
}, { threshold: 0.1 });
contactObserver.observe(document.querySelector('#application'));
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
