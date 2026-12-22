// The game box: buttons, keys, touch, score and the loop that moves everything.
import { createPainter } from './painter.js';
import { createSound } from './sound.js';
import { fillText, getTexts, RANKS } from './texts.js';
import { createWorld, getMultiplier, pressJump, pressSlash, releaseJump, updateWorld } from './world.js';

const HEIGHT = 180;
const WIDE = 320;
const NARROW = 240;
const NARROW_BELOW = 440;
const RECORD_KEY = 'ronin-record';
const RESTART_WAIT_MS = 700;
const GAME_LINK = 'https://fusionxp.github.io/#play';
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const SLASH_KEYS = ['KeyX', 'KeyJ', 'ArrowRight'];
const PAUSE_KEYS = ['KeyP', 'Escape'];

function readRecord() {
  try {
    const record = Number(localStorage.getItem(RECORD_KEY));
    return Number.isSafeInteger(record) && record > 0 ? record : 0;
  } catch {
    return 0;
  }
}

function saveRecord(record) {
  try {
    localStorage.setItem(RECORD_KEY, String(record));
  } catch {
    // storage is blocked, the record lasts until the page is closed
  }
}

function create(tag, className, parent) {
  const element = document.createElement(tag);
  element.className = className;
  parent.append(element);
  return element;
}

function createButton(className, parent) {
  const button = create('button', className, parent);
  button.type = 'button';
  return button;
}

// Builds the box. All the texts are written later by showTexts().
function createView(root) {
  root.replaceChildren();
  const screen = create('div', 'game-screen', root);
  const canvas = create('canvas', 'game-canvas', screen);
  canvas.tabIndex = -1;
  canvas.setAttribute('role', 'img');

  const bar = create('div', 'game-bar', screen);
  const combo = create('span', 'game-combo', bar);
  const score = create('span', 'game-score', bar);
  const record = create('span', 'game-record', bar);
  const pause = createButton('game-icon', bar);
  const sound = createButton('game-icon', bar);
  const hint = create('p', 'game-hint', screen);

  const start = create('div', 'game-panel', screen);
  create('p', 'game-kanji', start).textContent = '桜浪人';
  create('h3', 'game-title', start).textContent = 'SAKURA RONIN';
  const play = createButton('btn pink', start);
  const goal = create('p', 'game-goal', start);
  const keys = create('p', 'game-keys', start);
  const touch = create('p', 'game-touch-text', start);

  const paused = create('div', 'game-panel', screen);
  const pausedTitle = create('h3', 'game-title', paused);
  const resume = createButton('btn', paused);

  const over = create('div', 'game-panel', screen);
  const rankKanji = create('p', 'game-kanji', over);
  const rankName = create('p', 'game-rank', over);
  const finalScore = create('p', 'game-final', over);
  const finalRecord = create('p', 'game-final-record', over);
  const nextRank = create('p', 'game-goal', over);
  const buttons = create('div', 'game-buttons', over);
  const again = createButton('btn pink', buttons);
  const share = createButton('btn', buttons);

  const pads = create('div', 'game-pads', root);
  pads.setAttribute('aria-hidden', 'true');
  const jumpPad = create('div', 'game-pad', pads);
  const slashPad = create('div', 'game-pad', pads);
  const live = create('p', 'game-live', root);
  live.setAttribute('role', 'status');

  return {
    screen, canvas, combo, score, record, pause, sound, hint, start, play, goal, keys, touch, paused, pausedTitle, resume,
    over, rankKanji, rankName, finalScore, finalRecord, nextRank, again, share, jumpPad, slashPad, live,
  };
}

export function mountGame(root) {
  const view = createView(root);
  const sound = createSound();
  const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let mode = 'start';
  let width = WIDE;
  let world = null;
  let painter = null;
  let record = readRecord();
  let isNewRecord = false;
  let isVisible = false;
  let frameId = 0;
  let lastTime = 0;
  let freeze = 0;
  let hintTimer = null;
  let shownScore = -1;
  let shownCombo = -1;

  // ---------- texts ----------

  function getRankIndex(score) {
    return RANKS.findLastIndex((rank) => score >= rank.points);
  }

  function showRank(texts) {
    const score = Math.floor(world.score);
    const index = getRankIndex(score);
    const next = RANKS[index + 1];
    view.rankKanji.textContent = RANKS[index].kanji;
    view.rankName.textContent = `${RANKS[index].reading} · ${texts.ranks[index]}`;
    view.finalScore.textContent = score;
    view.finalRecord.textContent = isNewRecord ? texts.newRecord : `${texts.record}: ${record}`;
    view.finalRecord.classList.toggle('is-new', isNewRecord);
    view.nextRank.textContent = next ? fillText(texts.next, { points: next.points - score, rank: next.kanji }) : texts.top;
  }

  function showTexts() {
    const texts = getTexts();
    view.canvas.setAttribute('aria-label', texts.game);
    view.play.textContent = texts.play;
    view.goal.textContent = texts.goal;
    view.keys.textContent = texts.keys;
    view.touch.textContent = texts.touch;
    view.pausedTitle.textContent = texts.paused;
    view.resume.textContent = texts.resume;
    view.again.textContent = texts.again;
    view.share.textContent = texts.share;
    view.jumpPad.textContent = texts.jump;
    view.slashPad.textContent = texts.slash;
    view.record.textContent = `${texts.record} ${record}`;
    view.pause.textContent = 'II';
    view.pause.setAttribute('aria-label', texts.pause);
    view.sound.textContent = '♪';
    view.sound.setAttribute('aria-label', sound.isOn() ? texts.soundOff : texts.soundOn);
    view.sound.classList.toggle('is-off', !sound.isOn());
    if (mode === 'over') showRank(texts);
  }

  function showHint(text) {
    clearTimeout(hintTimer);
    view.hint.textContent = text;
    view.hint.classList.add('show');
    hintTimer = setTimeout(() => view.hint.classList.remove('show'), 1700);
  }

  function updateBar() {
    const score = Math.floor(world.score);
    if (score !== shownScore) {
      shownScore = score;
      view.score.textContent = String(score).padStart(5, '0');
    }
    const combo = world.combo > 1 ? world.combo : 0;
    if (combo !== shownCombo) {
      shownCombo = combo;
      const multiplier = getMultiplier(world);
      view.combo.textContent = combo ? `${combo} combo${multiplier > 1 ? ` ×${multiplier}` : ''}` : '';
    }
  }

  // ---------- modes: start, playing, paused, over ----------

  function setMode(newMode) {
    mode = newMode;
    root.dataset.mode = mode;
    view.start.hidden = mode !== 'start';
    view.paused.hidden = mode !== 'paused';
    view.over.hidden = mode !== 'over';
    if (mode === 'playing') sound.startMusic();
    else sound.stopMusic();
    requestFrame();
  }

  function startGame() {
    sound.start();
    setSize();
    world = createWorld(width);
    freeze = 0;
    isNewRecord = false;
    view.live.textContent = '';
    setMode('playing');
    view.canvas.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'center' });
  }

  function pauseGame() {
    if (mode !== 'playing') return;
    setMode('paused');
    view.resume.focus({ preventScroll: true });
  }

  function resumeGame() {
    setMode('playing');
    view.canvas.focus({ preventScroll: true });
  }

  function endGame() {
    const texts = getTexts();
    const score = Math.floor(world.score);
    isNewRecord = score > record;
    if (isNewRecord) {
      record = score;
      saveRecord(record);
    }
    view.hint.classList.remove('show');
    setMode('over');
    showTexts();
    view.live.textContent = fillText(texts.result, { score, rank: texts.ranks[getRankIndex(score)] });
    // the player may still be pressing keys, so the button waits a little
    view.again.disabled = true;
    setTimeout(function () {
      view.again.disabled = false;
      if (mode === 'over' && isVisible) view.again.focus({ preventScroll: true });
    }, RESTART_WAIT_MS);
  }

  async function shareScore() {
    const texts = getTexts();
    const score = Math.floor(world.score);
    const rank = RANKS[getRankIndex(score)];
    const text = fillText(texts.shareText, { score, rank: `${rank.kanji} (${texts.ranks[getRankIndex(score)]})` });
    try {
      if (navigator.share) {
        await navigator.share({ text, url: GAME_LINK });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${GAME_LINK}`);
      view.share.textContent = texts.copied;
      setTimeout(showTexts, 2500);
    } catch {
      // the person closed the share window
    }
  }

  // ---------- loop ----------

  function handleEvents() {
    const texts = getTexts();
    for (const event of world.events) {
      painter.showEvent(event);
      if (event.name === 'jump') sound.play('jump');
      if (event.name === 'slash') sound.play('slash');
      if (event.name === 'petal') sound.play('petal', event.combo);
      if (event.name === 'gold') sound.play('gold');
      if (event.name === 'clang') sound.play('clang');
      if (event.name === 'cut') {
        sound.play('cut');
        freeze = 0.05;
      }
      if (event.name === 'hurt' || event.name === 'over') {
        sound.play(event.name);
        freeze = 0.12;
      }
      if (event.name === 'appears' && event.isFirst) {
        showHint(event.kind === 'lantern' ? texts.hintLantern : texts.hintBamboo);
      }
    }
    const isOver = world.events.some((event) => event.name === 'over');
    world.events = [];
    if (isOver) endGame();
  }

  // Before playing, the ronin runs alone behind the title.
  function updateDemo(seconds) {
    world.time += seconds;
    world.distance += 60 * seconds;
  }

  function frame(time) {
    frameId = 0;
    const seconds = Math.min(0.034, (time - lastTime) / 1000 || 0);
    lastTime = time;
    if (freeze > 0) {
      freeze -= seconds;
    } else if (mode === 'playing') {
      updateWorld(world, seconds);
      handleEvents();
    } else if (mode === 'start') {
      updateDemo(seconds);
    }
    painter.draw(world, mode === 'paused' ? 0 : seconds, mode !== 'start');
    updateBar();
    requestFrame();
  }

  function requestFrame() {
    const isMoving = mode === 'playing' || mode === 'over' || (mode === 'start' && !calmQuery.matches);
    if (!frameId && isVisible && isMoving) {
      frameId = requestAnimationFrame(frame);
    }
  }

  // Phones get a narrower world, so everything looks bigger.
  function setSize() {
    const newWidth = root.clientWidth < NARROW_BELOW ? NARROW : WIDE;
    if (painter && newWidth === width) return;
    width = newWidth;
    view.canvas.width = width;
    view.canvas.height = HEIGHT;
    root.classList.toggle('is-narrow', width === NARROW);
    painter = createPainter(view.canvas, width, calmQuery.matches);
  }

  // ---------- controls ----------

  function handleKeyDown(event) {
    if (mode !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, button')) return;
    const isJump = JUMP_KEYS.includes(event.code);
    const isSlash = SLASH_KEYS.includes(event.code);
    const isPause = PAUSE_KEYS.includes(event.code);
    if (!isJump && !isSlash && !isPause) return;
    event.preventDefault();
    if (event.repeat) return;
    if (isJump) pressJump(world);
    if (isSlash) pressSlash(world);
    if (isPause) pauseGame();
  }

  function handleKeyUp(event) {
    if (mode === 'playing' && JUMP_KEYS.includes(event.code)) releaseJump(world);
  }

  function handlePointerDown(event) {
    if (mode !== 'playing') return;
    event.preventDefault();
    const box = view.canvas.getBoundingClientRect();
    const isLeftSide = event.clientX - box.left < box.width / 2;
    if (event.pointerType !== 'mouse' && isLeftSide) pressJump(world);
    else pressSlash(world);
  }

  function handleRelease() {
    if (mode === 'playing') releaseJump(world);
  }

  view.play.addEventListener('click', startGame);
  view.again.addEventListener('click', startGame);
  view.resume.addEventListener('click', resumeGame);
  view.pause.addEventListener('click', pauseGame);
  view.share.addEventListener('click', shareScore);
  view.sound.addEventListener('click', function () {
    sound.toggle();
    showTexts();
    if (mode === 'playing') view.canvas.focus({ preventScroll: true });
  });
  view.canvas.addEventListener('pointerdown', handlePointerDown);
  view.canvas.addEventListener('pointerup', handleRelease);
  view.jumpPad.addEventListener('pointerdown', () => mode === 'playing' && pressJump(world));
  view.jumpPad.addEventListener('pointerup', handleRelease);
  view.slashPad.addEventListener('pointerdown', () => mode === 'playing' && pressSlash(world));
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', pauseGame);
  document.addEventListener('visibilitychange', () => document.hidden && pauseGame());
  document.addEventListener('language-changed', showTexts);

  // It only works while it is on the screen.
  new IntersectionObserver(function (entries) {
    isVisible = entries.at(-1).isIntersecting;
    if (!isVisible) pauseGame();
    requestFrame();
  }, { threshold: 0.3 }).observe(view.screen);

  new ResizeObserver(function () {
    if (mode !== 'start') return;
    setSize();
    world = createWorld(width);
    painter.draw(world, 0, false);
  }).observe(root);

  setSize();
  world = createWorld(width);
  showTexts();
  updateBar();
  setMode('start');
  painter.draw(world, 0, false);

  return { getMode: () => mode, getWorld: () => world };
}
