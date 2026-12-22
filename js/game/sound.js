// All the sounds are made with code, there are no audio files.
const SOUND_KEY = 'ronin-sound';
// In-sen, a Japanese scale: D, E flat, G, A, C.
const SCALE = [293.66, 311.13, 392, 440, 523.25, 587.33, 622.25, 783.99, 880, 1046.5];
const MELODY = [5, -1, 3, -1, 2, -1, 3, 4, 5, -1, -1, -1, 3, -1, -1, -1, 2, -1, 1, -1, 0, -1, 1, 2, 3, -1, -1, -1, 0, -1, -1, -1];
const DRUMS = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0];
const STEP_SECONDS = 0.15;

function readSetting() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function createSound() {
  let context = null;
  let volume = null;
  let noise = null;
  let isOn = readSetting();
  let musicTimer = null;
  let nextStep = 0;
  let nextTime = 0;

  function start() {
    if (context) {
      context.resume();
      return;
    }
    if (!window.AudioContext) {
      return;
    }
    context = new AudioContext();
    volume = context.createGain();
    volume.gain.value = isOn ? 0.35 : 0;
    volume.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
  }

  function createFade(time, seconds, level) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + seconds);
    gain.connect(volume);
    return gain;
  }

  function playTone(type, from, to, seconds, level, time = context.currentTime) {
    const tone = context.createOscillator();
    tone.type = type;
    tone.frequency.setValueAtTime(from, time);
    tone.frequency.exponentialRampToValueAtTime(to, time + seconds);
    tone.connect(createFade(time, seconds, level));
    tone.start(time);
    tone.stop(time + seconds);
  }

  function playNoise(frequency, seconds, level) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(createFade(context.currentTime, seconds, level));
    source.start();
    source.stop(context.currentTime + seconds);
  }

  const effects = {
    jump: () => playTone('square', 260, 520, 0.13, 0.14),
    slash: () => playNoise(3200, 0.12, 0.5),
    petal: (combo) => {
      const note = SCALE[Math.min(SCALE.length - 1, combo % SCALE.length)];
      playTone('triangle', note * 2, note * 2, 0.22, 0.4);
    },
    gold: () => [5, 7, 9].forEach((note, i) => playTone('triangle', SCALE[note] * 2, SCALE[note] * 2, 0.3, 0.35, context.currentTime + i * 0.07)),
    cut: () => {
      playNoise(1200, 0.16, 0.7);
      playTone('square', 180, 60, 0.12, 0.2);
    },
    clang: () => playTone('square', 1400, 1100, 0.08, 0.1),
    hurt: () => playTone('sawtooth', 320, 70, 0.35, 0.3),
    over: () => [5, 3, 1, 0].forEach((note, i) => playTone('triangle', SCALE[note], SCALE[note], 0.5, 0.45, context.currentTime + i * 0.18)),
  };

  function playMusicStep(step, time) {
    const note = MELODY[step % MELODY.length];
    if (note >= 0) {
      playTone('triangle', SCALE[note], SCALE[note], 0.55, 0.16, time);
    }
    if (DRUMS[step % DRUMS.length]) {
      playTone('sine', 120, 45, 0.22, 0.4, time);
    }
  }

  function startMusic() {
    if (!context || musicTimer) {
      return;
    }
    nextTime = context.currentTime + 0.05;
    musicTimer = setInterval(function () {
      while (nextTime < context.currentTime + 0.3) {
        playMusicStep(nextStep, nextTime);
        nextStep++;
        nextTime += STEP_SECONDS;
      }
    }, 100);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  function toggle() {
    isOn = !isOn;
    if (volume) {
      volume.gain.value = isOn ? 0.35 : 0;
    }
    try {
      localStorage.setItem(SOUND_KEY, isOn ? 'on' : 'off');
    } catch {
      // storage is blocked
    }
  }

  return {
    start,
    startMusic,
    stopMusic,
    toggle,
    isOn: () => isOn,
    play(name, value) {
      if (context && isOn) {
        effects[name](value);
      }
    },
  };
}
