// Background of the game: three moments of the day, each one with five layers.
import { createCanvas } from './sprites.js';

export const GROUND_Y = 150;
const HEIGHT = 180;
const TILE = 480;

const MOMENTS = [
  { // sunset
    sky: ['#120d2b', '#1f1140', '#3b1656', '#691d62', '#9c2668', '#d03a66', '#f5605f', '#ff8c5a', '#ffb562', '#ffd98a'],
    stars: 20, disc: { y: 96, size: 38, colors: ['#fff0b8', '#ffd166', '#ff9a5a', '#ff5c74'], stripes: true },
    far: '#7a2a68', snow: '#ffd3c4', mid: '#4a1c56', near: '#2b1440', blossom: ['#ff7fa0', '#ffb7c5', '#d94f7c'], trunk: '#2a1233',
    ground: ['#ff8fab', '#5b2350', '#431a41', '#331434'],
  },
  { // night
    sky: ['#04050d', '#070920', '#0a0e30', '#0f1540', '#151c50', '#1c2560', '#26306f', '#323c7c', '#414a88', '#525a94'],
    stars: 90, disc: { y: 52, size: 20, colors: ['#ffffff', '#f3f1ff', '#dcdcf5', '#c9cbec'], stripes: false },
    far: '#242c66', snow: '#a9b2e8', mid: '#161b47', near: '#0d1030', blossom: ['#c86a9a', '#f0a3c0', '#8a4478'], trunk: '#0e0f2a',
    ground: ['#00c4d1', '#1c2350', '#141a3e', '#0e122d'],
  },
  { // dawn
    sky: ['#253a78', '#3a4c92', '#5762a8', '#7a78ba', '#a08cc6', '#c79fcb', '#e8b3c9', '#f9c8c8', '#ffdccb', '#ffeed8'],
    stars: 6, disc: { y: 108, size: 26, colors: ['#ffffff', '#fff6e0', '#ffe9b8', '#ffd59a'], stripes: false },
    far: '#8a7fc0', snow: '#ffffff', mid: '#5b5b9e', near: '#3b3a72', blossom: ['#ff9fb8', '#ffd3de', '#e2739a'], trunk: '#4a2f50',
    ground: ['#b8f2c8', '#4d7a78', '#3c625f', '#2d4c50'],
  },
];

// Always the same "random" numbers, so the background does not change each time.
function createRandom(seed) {
  let value = seed;
  return function () {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function drawDisc(ctx, centerX, disc) {
  for (let y = -disc.size; y <= disc.size; y++) {
    const half = Math.round(Math.sqrt(disc.size * disc.size - y * y));
    const part = (y + disc.size) / (disc.size * 2);
    if (disc.stripes && y > 0 && y % 8 < 1 + Math.floor(y / 9)) {
      continue;
    }
    ctx.fillStyle = disc.colors[Math.min(3, Math.floor(part * 4))];
    ctx.fillRect(centerX - half, disc.y + y, half * 2, 1);
  }
}

function makeSky(moment, width) {
  const canvas = createCanvas(width, HEIGHT);
  const ctx = canvas.getContext('2d');
  const band = GROUND_Y / moment.sky.length;
  moment.sky.forEach(function (color, i) {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.round(i * band), width, HEIGHT);
    // mixes the first lines of each color with the one above
    ctx.fillStyle = moment.sky[Math.max(0, i - 1)];
    for (let y = 0; y < 4; y++) {
      for (let x = y % 2; x < width; x += y < 2 ? 2 : 4) {
        ctx.fillRect(x, Math.round(i * band) + y, 1, 1);
      }
    }
  });
  const random = createRandom(7);
  for (let i = 0; i < moment.stars; i++) {
    ctx.fillStyle = random() > 0.7 ? '#7df6ff' : '#ffffff';
    ctx.globalAlpha = 0.4 + random() * 0.6;
    ctx.fillRect(Math.floor(random() * width), Math.floor(random() * 80), 1, 1);
  }
  ctx.globalAlpha = 1;
  drawDisc(ctx, Math.round(width * 0.7), moment.disc);
  return canvas;
}

function makeMountain(moment) {
  const canvas = createCanvas(TILE, HEIGHT);
  const ctx = canvas.getContext('2d');
  const top = 66;
  for (let y = top; y < GROUND_Y; y++) {
    const depth = y - top;
    const half = Math.round(9 + depth * 1.05 + depth * depth * 0.008);
    ctx.fillStyle = moment.far;
    ctx.fillRect(150 - half, y, half * 2, 1);
    if (depth < 22) {
      ctx.fillStyle = moment.snow;
      for (let x = -half; x < half; x++) {
        const edge = 13 + ((x * 7) % 5) + (Math.abs(x) % 6 < 3 ? 5 : 0);
        if (depth < edge) {
          ctx.fillRect(150 + x, y, 1, 1);
        }
      }
    }
  }
  ctx.fillStyle = moment.far;
  for (let x = 0; x < TILE; x++) {
    const height = 14 + Math.sin((x / TILE) * Math.PI * 6) * 6 + Math.sin((x / TILE) * Math.PI * 14) * 3;
    ctx.fillRect(x, Math.round(GROUND_Y - height), 1, HEIGHT);
  }
  return canvas;
}

function drawPagoda(ctx, x, color) {
  ctx.fillStyle = color;
  for (let floor = 0; floor < 4; floor++) {
    const y = GROUND_Y - 30 - floor * 13;
    const half = 17 - floor * 3;
    ctx.fillRect(x - half, y, half * 2, 2);
    ctx.fillRect(x - half - 2, y - 1, 3, 2);
    ctx.fillRect(x + half - 1, y - 1, 3, 2);
    ctx.fillRect(x - half + 3, y - 2, half * 2 - 6, 2);
    ctx.fillRect(x - half + 5, y + 2, half * 2 - 10, 10);
  }
  ctx.fillRect(x - 1, GROUND_Y - 84, 2, 16);
}

function makeHills(moment) {
  const canvas = createCanvas(TILE, HEIGHT);
  const ctx = canvas.getContext('2d');
  drawPagoda(ctx, 330, moment.mid);
  ctx.fillStyle = moment.mid;
  for (let x = 0; x < TILE; x++) {
    const height = 22 + Math.sin((x / TILE) * Math.PI * 4 + 1) * 8 + Math.sin((x / TILE) * Math.PI * 10) * 4;
    ctx.fillRect(x, Math.round(GROUND_Y - height), 1, HEIGHT);
  }
  const random = createRandom(21);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(random() * (TILE - 20)) + 10;
    const size = 9 + Math.floor(random() * 9);
    for (let row = 0; row < size; row++) {
      const half = Math.floor((row % 5) + row / 4);
      ctx.fillRect(x - half, GROUND_Y - 24 - size + row, half * 2 + 1, 1);
    }
  }
  return canvas;
}

function drawTorii(ctx, x, color) {
  ctx.fillStyle = color;
  const top = GROUND_Y - 62;
  ctx.fillRect(x - 31, top, 62, 4);
  ctx.fillRect(x - 34, top - 2, 7, 3);
  ctx.fillRect(x + 27, top - 2, 7, 3);
  ctx.fillRect(x - 25, top + 14, 50, 3);
  ctx.fillRect(x - 2, top + 4, 4, 10);
  ctx.fillRect(x - 20, top + 4, 5, 60);
  ctx.fillRect(x + 15, top + 4, 5, 60);
}

function drawTree(ctx, x, size, moment, random) {
  ctx.fillStyle = moment.trunk;
  for (let y = 0; y < size; y++) {
    const sway = Math.round(Math.sin(y / 9) * 3);
    ctx.fillRect(x + sway - 2, GROUND_Y - y, 5 - Math.floor((y / size) * 2), 1);
  }
  for (let i = 0; i < size * 5; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random());
    const petalX = x + Math.cos(angle) * distance * size * 0.62;
    const petalY = GROUND_Y - size - 2 + Math.sin(angle) * distance * size * 0.4;
    ctx.fillStyle = moment.blossom[petalY > GROUND_Y - size + 4 ? 2 : random() > 0.6 ? 1 : 0];
    ctx.fillRect(Math.round(petalX), Math.round(petalY), 4, 3);
  }
}

function makeTrees(moment) {
  const canvas = createCanvas(TILE, HEIGHT);
  const ctx = canvas.getContext('2d');
  const random = createRandom(99);
  drawTorii(ctx, 250, '#ff2e63');
  drawTree(ctx, 60, 52, moment, random);
  drawTree(ctx, 150, 38, moment, random);
  drawTree(ctx, 352, 58, moment, random);
  drawTree(ctx, 430, 40, moment, random);
  ctx.fillStyle = moment.near;
  for (let x = 0; x < TILE; x++) {
    const height = 5 + Math.sin((x / TILE) * Math.PI * 16) * 2 + (x % 7 < 2 ? 2 : 0);
    ctx.fillRect(x, Math.round(GROUND_Y - height), 1, HEIGHT);
  }
  return canvas;
}

function makeGround(moment) {
  const canvas = createCanvas(TILE, HEIGHT);
  const ctx = canvas.getContext('2d');
  const [edge, top, middle, bottom] = moment.ground;
  ctx.fillStyle = top;
  ctx.fillRect(0, GROUND_Y, TILE, 30);
  ctx.fillStyle = middle;
  ctx.fillRect(0, GROUND_Y + 11, TILE, 20);
  ctx.fillStyle = edge;
  ctx.fillRect(0, GROUND_Y, TILE, 1);
  const random = createRandom(5);
  for (let row = 0; row < 3; row++) {
    const y = GROUND_Y + 2 + row * 9;
    ctx.fillStyle = bottom;
    ctx.fillRect(0, y + 8, TILE, 1);
    for (let x = row * 12; x < TILE; x += 24 + row * 6) {
      ctx.fillRect(x, y, 1, 8);
    }
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = moment.blossom[i % 3];
    ctx.fillRect(Math.floor(random() * TILE), GROUND_Y + 2 + Math.floor(random() * 26), 2, 1);
  }
  return canvas;
}

export function createScenery(width) {
  return MOMENTS.map(function (moment) {
    return [
      { image: makeSky(moment, width), speed: 0 },
      { image: makeMountain(moment), speed: 0.04 },
      { image: makeHills(moment), speed: 0.16 },
      { image: makeTrees(moment), speed: 0.45 },
      { image: makeGround(moment), speed: 1 },
    ];
  });
}

export function drawMoment(ctx, layers, distance, width) {
  layers.forEach(function (layer) {
    if (layer.speed === 0) {
      ctx.drawImage(layer.image, 0, 0);
      return;
    }
    const start = -Math.floor((distance * layer.speed) % TILE);
    for (let x = start; x < width; x += TILE) {
      ctx.drawImage(layer.image, x, 0);
    }
  });
}
