// Settings
const ROUTES = ['home', 'story', 'skills', 'projects', 'services', 'journey', 'dreams', 'contact'];
const OLD_ROUTES = new Map([
  ['inicio', 'home'],
  ['historia', 'story'],
  ['habilidades', 'skills'],
  ['proyectos', 'projects'],
  ['servicios', 'services'],
  ['camino', 'journey'],
  ['suenos', 'dreams'],
  ['contacto', 'contact'],
]);

const NAV_BACKGROUND_AFTER = 50;
const BACK_TO_TOP_AFTER = 600;
const TYPING_START_MS = 800;
const TYPING_SPEED_MS = 50;
const COUNTER_STEP_MS = 250;
const PETAL_COUNT = 20;
const TOAST_MS = 4000;
const DRAFT_KEY = 'quote-draft';

const PHRASES = {
  es: 'Estudiante, programador y creador de juegos y apps.',
  ja: '学生、プログラマー、そしてゲームとアプリのクリエイター。',
};

const MESSAGES = {
  routeNotFound: {
    es: 'Esa sección no existe. Te llevé al inicio.',
    ja: 'そのページは見つかりません。トップに戻りました。',
  },
};

// Page elements
const hero = document.getElementById('home');
const nav = document.getElementById('site-nav');
const progressBar = document.getElementById('progress-bar');
const backToTop = document.getElementById('back-to-top');
const langToggle = document.getElementById('lang-toggle');
const typedText = document.getElementById('typed-text');
const modal = document.getElementById('modal');
const quoteForm = modal.querySelector('.quote-form');
const serviceSelect = document.getElementById('service-select');
const thanks = document.getElementById('thanks');
const toast = document.getElementById('toast');
const navLinks = document.querySelectorAll('#site-nav ul a');

let language = 'es';
let typedCount = 0;
let toastTimer = null;
let lastFocused = null;

// Routes: only known sections are valid
function showToast(key) {
  toast.textContent = MESSAGES[key][language];
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove('show');
  }, TOAST_MS);
}

function readRoute() {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch (error) {
    return '?';
  }
}

function checkRoute() {
  const route = readRoute();
  if (route === '') {
    return;
  }
  if (OLD_ROUTES.has(route)) {
    const newRoute = OLD_ROUTES.get(route);
    history.replaceState(null, '', '#' + newRoute);
    document.getElementById(newRoute).scrollIntoView();
    return;
  }
  if (!ROUTES.includes(route)) {
    history.replaceState(null, '', location.pathname);
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast('routeNotFound');
  }
}

window.addEventListener('hashchange', checkRoute);

document.getElementById('logo').addEventListener('click', function (event) {
  event.preventDefault();
  history.replaceState(null, '', location.pathname);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

backToTop.addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Active section in the menu
function setActiveLink(id) {
  navLinks.forEach(function (link) {
    if (link.getAttribute('href') === '#' + id) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'true');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

const sectionObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      setActiveLink(entry.target.id);
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });

ROUTES.forEach(function (id) {
  sectionObserver.observe(document.getElementById(id));
});

// Language
function setLanguage(newLanguage) {
  language = newLanguage;

  document.querySelectorAll('[data-ja]').forEach(function (element) {
    if (!element.dataset.es) {
      element.dataset.es = element.innerHTML;
    }
    element.innerHTML = language === 'ja' ? element.dataset.ja : element.dataset.es;
  });

  document.querySelectorAll('[data-ja-ph]').forEach(function (element) {
    if (!element.dataset.esPh) {
      element.dataset.esPh = element.placeholder;
    }
    element.placeholder = language === 'ja' ? element.dataset.jaPh : element.dataset.esPh;
  });

  langToggle.textContent = language === 'ja' ? 'ES' : '日本語';
  document.documentElement.lang = language === 'ja' ? 'ja' : 'es';
  document.body.classList.toggle('japanese', language === 'ja');

  if (typedCount > 0) {
    typedCount = PHRASES[language].length;
    typedText.textContent = PHRASES[language];
  }

  try {
    localStorage.setItem('language', language);
  } catch (error) {
    // storage is blocked, the language just will not be remembered
  }
}

langToggle.addEventListener('click', function () {
  setLanguage(language === 'es' ? 'ja' : 'es');
});

try {
  if (localStorage.getItem('language') === 'ja') {
    setLanguage('ja');
  }
} catch (error) {
  // storage is blocked
}

// Typing effect in the hero
function typeNext() {
  const phrase = PHRASES[language];
  if (typedCount < phrase.length) {
    typedText.textContent += phrase[typedCount];
    typedCount++;
    setTimeout(typeNext, TYPING_SPEED_MS);
  }
}

setTimeout(typeNext, TYPING_START_MS);

// Falling petals
for (let i = 0; i < PETAL_COUNT; i++) {
  const petal = document.createElement('div');
  petal.className = 'petal';
  petal.setAttribute('aria-hidden', 'true');
  petal.style.left = Math.random() * 100 + '%';
  petal.style.animationDuration = 6 + Math.random() * 6 + 's';
  petal.style.animationDelay = Math.random() * 8 + 's';
  hero.appendChild(petal);
}

// Reveal on scroll, skill bars and counters
function countUp(element) {
  const end = Number(element.dataset.end);
  let current = 0;
  const timer = setInterval(function () {
    current++;
    element.textContent = current;
    if (current >= end) {
      clearInterval(timer);
    }
  }, COUNTER_STEP_MS);
}

const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) {
      return;
    }
    entry.target.classList.add('visible');

    entry.target.querySelectorAll('.bar-fill').forEach(function (bar) {
      bar.style.width = bar.dataset.width;
    });

    const counter = entry.target.querySelector('.counter');
    if (counter) {
      countUp(counter);
    }

    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.2 });

document.querySelectorAll('.reveal').forEach(function (element) {
  if (element.dataset.delay) {
    element.style.transitionDelay = element.dataset.delay;
  }
  revealObserver.observe(element);
});

// Project cards
document.querySelectorAll('.card').forEach(function (card) {
  card.addEventListener('click', function () {
    card.classList.toggle('flipped');
  });
});

// Quote window
function getFocusable() {
  return modal.querySelectorAll('button, a[href], input:not(.honeypot), select, textarea');
}

function openModal(service) {
  lastFocused = document.activeElement;
  serviceSelect.value = service;
  modal.classList.add('open');
  document.body.classList.add('no-scroll');
  modal.querySelector('.modal-close').focus();
}

function closeModal() {
  modal.classList.remove('open');
  document.body.classList.remove('no-scroll');
  if (lastFocused) {
    lastFocused.focus();
  }
}

document.querySelectorAll('[data-service]').forEach(function (button) {
  button.addEventListener('click', function () {
    openModal(button.dataset.service);
  });
});

modal.querySelector('.modal-close').addEventListener('click', closeModal);

modal.addEventListener('click', function (event) {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener('keydown', function (event) {
  if (!modal.classList.contains('open')) {
    return;
  }
  if (event.key === 'Escape') {
    closeModal();
    return;
  }
  if (event.key === 'Tab') {
    const items = getFocusable();
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

// Keep the form draft if the page is reloaded by mistake
function saveDraft() {
  const draft = {};
  new FormData(quoteForm).forEach(function (value, name) {
    if (!name.startsWith('_')) {
      draft[name] = value;
    }
  });
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch (error) {
    // storage is blocked
  }
}

function loadDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    if (!draft) {
      return;
    }
    Object.keys(draft).forEach(function (name) {
      const field = quoteForm.elements[name];
      if (field && typeof draft[name] === 'string') {
        field.value = draft[name];
      }
    });
  } catch (error) {
    // no draft or broken data
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    // storage is blocked
  }
}

quoteForm.addEventListener('input', saveDraft);
loadDraft();

// The form service sends the visitor back with ?sent=yes
const params = new URLSearchParams(location.search);
if (params.get('sent') === 'yes') {
  clearDraft();
  quoteForm.reset();
  thanks.classList.add('show');
  openModal('');
  history.replaceState(null, '', location.pathname + location.hash);
}

// Scroll: progress bar, menu background, back to top button
let waiting = false;

function updateOnScroll() {
  const scrolled = window.scrollY;
  const total = document.body.scrollHeight - window.innerHeight;

  progressBar.style.width = (total > 0 ? (scrolled / total) * 100 : 0) + '%';
  nav.classList.toggle('scrolled', scrolled > NAV_BACKGROUND_AFTER);
  backToTop.classList.toggle('show', scrolled > BACK_TO_TOP_AFTER);

  if (total > 0 && scrolled >= total - 2) {
    setActiveLink('contact');
  }
}

window.addEventListener('scroll', function () {
  if (waiting) {
    return;
  }
  waiting = true;
  requestAnimationFrame(function () {
    updateOnScroll();
    waiting = false;
  });
}, { passive: true });

updateOnScroll();
checkRoute();
