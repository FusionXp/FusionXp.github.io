// Language of the page. Spanish is the text written in the HTML.
// English and Japanese are in the data-en and data-ja attributes.
const LANGUAGE_KEY = 'language';
const languageButtons = document.querySelectorAll('[data-lang]');
const languages = Array.from(languageButtons, function (button) {
  return button.dataset.lang;
});

// Attributes that also have a translation: data-en-ph, data-ja-label...
const TRANSLATED_ATTRIBUTES = [
  { name: 'placeholder', suffix: 'Ph' },
  { name: 'aria-label', suffix: 'Label' },
  { name: 'alt', suffix: 'Alt' },
];

let language = 'es';

function translateTexts() {
  document.querySelectorAll('[data-en], [data-ja]').forEach(function (element) {
    if (!element.dataset.es) {
      element.dataset.es = element.innerHTML;
    }
    element.innerHTML = element.dataset[language] || element.dataset.es;
  });
}

function translateAttributes() {
  TRANSLATED_ATTRIBUTES.forEach(function (attribute) {
    const selector = '[data-en-' + attribute.suffix.toLowerCase() + ']';
    document.querySelectorAll(selector).forEach(function (element) {
      const original = 'es' + attribute.suffix;
      if (!element.dataset[original]) {
        element.dataset[original] = element.getAttribute(attribute.name);
      }
      element.setAttribute(attribute.name, element.dataset[language + attribute.suffix] || element.dataset[original]);
    });
  });
}

function setLanguage(newLanguage) {
  language = newLanguage;
  translateTexts();
  translateAttributes();

  document.documentElement.lang = language;
  document.body.classList.toggle('japanese', language === 'ja');
  languageButtons.forEach(function (button) {
    button.setAttribute('aria-pressed', button.dataset.lang === language ? 'true' : 'false');
  });
  document.dispatchEvent(new CustomEvent('language-changed'));
}

function readSavedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch (error) {
    return null; // storage is blocked
  }
}

function saveLanguage() {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch (error) {
    // storage is blocked, the language just will not be remembered
  }
}

// Order: the link (?lang=en), the last choice, the language of the browser.
function findFirstLanguage() {
  const fromLink = new URLSearchParams(location.search).get('lang');
  if (languages.includes(fromLink)) {
    return fromLink;
  }
  const saved = readSavedLanguage();
  if (languages.includes(saved)) {
    return saved;
  }
  const fromBrowser = navigator.language.slice(0, 2).toLowerCase();
  return languages.includes(fromBrowser) ? fromBrowser : 'en';
}

languageButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    setLanguage(button.dataset.lang);
    saveLanguage();
    if (location.search) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  });
});

setLanguage(findFirstLanguage());
