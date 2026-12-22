const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function isEnglish() {
  return document.documentElement.lang === 'en';
}

// ---------- the storm of the cover ----------

const storm = document.getElementById('storm');
const pauseButton = document.getElementById('pause');

function showPauseText() {
  const action = storm.paused ? 'play' : 'stop';
  pauseButton.textContent = isEnglish() ? pauseButton.dataset[action + 'En'] : pauseButton.dataset[action];
}

function playVideo(video) {
  // the browser can say no, for example when it is saving battery
  video.play().catch(function () {});
}

pauseButton.hidden = false;
pauseButton.addEventListener('click', function () {
  if (storm.paused) playVideo(storm);
  else storm.pause();
});
storm.addEventListener('play', showPauseText);
storm.addEventListener('pause', showPauseText);
if (!calmQuery.matches) playVideo(storm);

// The opening shows one big button first, and the controls of the browser after it.
const intro = document.getElementById('intro');
const playButton = document.getElementById('play');
intro.controls = false;
playButton.hidden = false;
playButton.addEventListener('click', function () {
  playButton.hidden = true;
  intro.controls = true;
  playVideo(intro);
  intro.focus();
});

// The cat moves only while it is on the screen.
const cat = document.getElementById('cat');
if (!calmQuery.matches) {
  new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) playVideo(cat);
    else cat.pause();
  }, { threshold: 0.3 }).observe(cat);
}

// ---------- the page of the journal ----------

const journal = document.getElementById('journal');
const words = document.getElementById('words');
const level = document.getElementById('level');
const reset = document.getElementById('reset');

function writeJournal() {
  const text = isEnglish() ? words.dataset.textEn : words.dataset.text;
  words.replaceChildren();
  text.split('|').forEach(function (line) {
    const paragraph = document.createElement('p');
    line.split(' ').forEach(function (word) {
      const span = document.createElement('span');
      span.textContent = word;
      paragraph.append(span, ' ');
    });
    words.append(paragraph);
  });
  level.value = 0;
  moveWater();
  reset.disabled = true;
}

// A word that got wet stays erased, even if the water goes down.
function moveWater() {
  const value = Number(level.value);
  journal.style.setProperty('--level', value / 100);
  const box = journal.getBoundingClientRect();
  const waterLine = box.bottom - box.height * (value / 100);
  if (value === 0) return;
  words.querySelectorAll('span:not(.erased)').forEach(function (word) {
    if (word.getBoundingClientRect().bottom > waterLine) {
      word.classList.add('erased');
      reset.disabled = false;
    }
  });
}

level.addEventListener('input', moveWater);
reset.addEventListener('click', function () {
  writeJournal();
  level.focus();
});

document.addEventListener('language-changed', function () {
  writeJournal();
  showPauseText();
});

writeJournal();
showPauseText();
