// Pixel art of the game. Each letter is one pixel with a color of PALETTE.
const PALETTE = {
  h: '#2b2d42', c: '#00f0ff', C: '#00a3bd', s: '#f1c27d', S: '#d9a066', k: '#0b0b14', w: '#ffffff',
  r: '#ff2e63', R: '#c41e4a', d: '#1a1a2e', m: '#a0522d', g: '#e0b82e', b: '#d8e2ef',
  L: '#b4b8d0', M: '#868ba6', N: '#5d6180', y: '#ffb347', Y: '#fff0b8',
  u: '#4d4d80', U: '#8388bf', p: '#ffb7c5', P: '#ff7fa0', o: '#ffd166', O: '#fff3c4',
  a: '#e63946', A: '#a81f35', f: '#f7e3c4', G: '#7bd389', H: '#3f9b63', I: '#256b48',
};
const OUTLINE = '#0b0b14';

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function drawPixels(ctx, rows, x, y) {
  rows.forEach(function (row, rowIndex) {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') {
        ctx.fillStyle = PALETTE[row[i]];
        ctx.fillRect(x + i, y + rowIndex, 1, 1);
      }
    }
  });
}

// Puts a dark line around the drawing, so it can be seen on any background.
function addOutline(canvas) {
  const result = createCanvas(canvas.width + 2, canvas.height + 2);
  const ctx = result.getContext('2d');
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) {
    ctx.drawImage(canvas, x, y);
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(0, 0, result.width, result.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(canvas, 1, 1);
  return result;
}

function makeSprite(rows) {
  const canvas = createCanvas(rows[0].length, rows.length);
  drawPixels(canvas.getContext('2d'), rows, 0, 0);
  return addOutline(canvas);
}

function drawLine(ctx, x1, y1, x2, y2, color, size = 1) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(Math.round(x1 + ((x2 - x1) * i) / steps), Math.round(y1 + ((y2 - y1) * i) / steps), size, size);
  }
}

// ---------- ronin ----------

// Every part has the same size, with the feet at this point.
export const RONIN = { width: 66, height: 46, footX: 27, footY: 43 };

const HEAD = [
  '....hhhh....',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '.cccccccccc.',
  '.CCcccccccc.',
  '.hhssssssss.',
  '.hhskkksskk.',
  '.hssswkssws.',
  '..sssssssss.',
  '..Ssssmmms..',
  '...SSssss...',
];
const BODY = [
  '..rrrrrr..',
  '.rrrrrsdr.',
  '.rrrrrdrr.',
  '.RrrrrdrR.',
  '.RrrrrdrR.',
  '.RrrrdrrR.',
  '.dddddddd.',
  '.ddgddddd.',
];

function makePart(draw) {
  const canvas = createCanvas(RONIN.width, RONIN.height);
  draw(canvas.getContext('2d'));
  const outlined = addOutline(canvas);
  const result = createCanvas(RONIN.width, RONIN.height);
  result.getContext('2d').drawImage(outlined, -1, -1);
  return result;
}

function drawLeg(ctx, footX, footY, color, light) {
  const hipX = RONIN.footX - 1;
  const hipY = RONIN.footY - 11;
  for (let y = hipY; y <= footY - 2; y++) {
    const part = (y - hipY) / (footY - 2 - hipY || 1);
    const bend = Math.sin(part * Math.PI) * 2;
    const x = Math.round(hipX + (footX - hipX) * part + bend) - 2;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 5, 1);
    ctx.fillStyle = light;
    ctx.fillRect(x + 1, y, 1, 1);
  }
  ctx.fillStyle = '#f1c27d';
  ctx.fillRect(footX - 1, footY - 1, 3, 1);
  ctx.fillStyle = '#8a5a3c';
  ctx.fillRect(footX - 2, footY, 5, 1);
}

function makeLegs(front, back) {
  return makePart(function (ctx) {
    drawLeg(ctx, RONIN.footX + back[0], RONIN.footY + back[1], '#262a4a', '#262a4a');
    drawLeg(ctx, RONIN.footX + front[0], RONIN.footY + front[1], '#3d4270', '#5a60a0');
  });
}

function makeRunLegs() {
  const frames = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const foot = function (turn) {
      return [Math.round(Math.cos(turn) * 7), -Math.max(0, Math.round(Math.sin(turn) * -4))];
    };
    frames.push(makeLegs(foot(angle), foot(angle + Math.PI)));
  }
  return frames;
}

function makeUpper(drawArm) {
  return makePart(function (ctx) {
    drawPixels(ctx, BODY, RONIN.footX - 6, RONIN.footY - 18);
    drawPixels(ctx, HEAD, RONIN.footX - 6, RONIN.footY - 29);
    drawArm(ctx, RONIN.footX, RONIN.footY);
  });
}

function drawSword(ctx, handX, handY, endX, endY) {
  drawLine(ctx, handX, handY + 1, endX, endY + 1, '#8fa3bf');
  drawLine(ctx, handX, handY, endX, endY, '#ffffff');
  ctx.fillStyle = '#e0b82e';
  ctx.fillRect(handX - 1, handY - 1, 2, 4);
  ctx.fillStyle = '#f1c27d';
  ctx.fillRect(handX - (endX > handX ? 3 : -1), handY, 2, 2);
}

// The white and blue trail of the sword.
function makeTrail(startAngle, endAngle, thickness) {
  const canvas = createCanvas(RONIN.width, RONIN.height);
  const ctx = canvas.getContext('2d');
  const centerX = RONIN.footX + 4;
  const centerY = RONIN.footY - 15;
  for (let y = 0; y < RONIN.height; y++) {
    for (let x = 0; x < RONIN.width; x++) {
      const outside = Math.hypot(x - centerX, y - centerY);
      const inside = Math.hypot(x - centerX + thickness, y - centerY);
      const angle = Math.atan2(y - centerY, x - centerX);
      if (outside < 30 && inside > 29 && angle > startAngle && angle < endAngle) {
        ctx.fillStyle = outside > 27 ? '#ffffff' : '#7df6ff';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

function makeRonin() {
  return {
    run: makeRunLegs(),
    jump: makeLegs([5, -4], [-4, -1]),
    fall: makeLegs([5, 0], [-6, -3]),
    ready: makeUpper(function (ctx, x, y) {
      drawLine(ctx, x - 5, y - 16, x - 9, y - 12, '#c41e4a', 3);
      drawSword(ctx, x - 11, y - 11, x - 25, y - 15);
    }),
    slash: [
      makeUpper(function (ctx, x, y) {
        drawLine(ctx, x + 1, y - 17, x + 5, y - 22, '#c41e4a', 3);
        drawSword(ctx, x + 8, y - 24, x - 4, y - 37);
      }),
      makeUpper(function (ctx, x, y) {
        drawLine(ctx, x + 1, y - 16, x + 8, y - 16, '#c41e4a', 3);
        drawSword(ctx, x + 13, y - 15, x + 28, y - 16);
      }),
      makeUpper(function (ctx, x, y) {
        drawLine(ctx, x + 1, y - 16, x + 7, y - 12, '#c41e4a', 3);
        drawSword(ctx, x + 12, y - 10, x + 24, y - 3);
      }),
    ],
    trail: [null, makeTrail(-1.5, 0.35, 7), makeTrail(-0.6, 0.75, 4)],
  };
}

// ---------- things on the road ----------

const LANTERN = [
  '........L........',
  '.......LMN.......',
  '......LLMNN......',
  '....LLLMMMNNN....',
  '..LLLLMMMMMNNNN..',
  '.LLLMMMMMMMMMNNN.',
  '..NNNNNNNNNNNNN..',
  '....LMyyyyyMN....',
  '....LMyYYYyMN....',
  '....LMyYYYyMN....',
  '....LMyyyyyMN....',
  '...LLMMMMMMMNN...',
  '..LLLMMMMMMMNNN..',
  '....NNNNNNNNN....',
  '......LMMMN......',
  '......LMMMN......',
  '......LMMMN......',
  '......LMMNN......',
  '......LMMMN......',
  '......LMMMN......',
  '.....LLMMMNN.....',
  '...LLLMMMMMNNN...',
  '..LLLMMMMMMMNNN..',
  '..NNNNNNNNNNNNN..',
];
const CROW_UP = [
  '..........UU......',
  '........UUuu......',
  '.......Uuuuu......',
  '..uu..Uuuuuu......',
  '.uruuuuuuuuuuu....',
  'yyuuuuuuuuuuuuuu..',
  '..uuuuuuuuuuuu.uuu',
  '....uuuuuuuu......',
  '......N..N........',
];
const CROW_DOWN = [
  '..uu..............',
  '.uruuuUUUuuuuu....',
  'yyuuuUuuuuuuuuuu..',
  '..uuuUuuuuuuuu.uuu',
  '....uUuuuuuu......',
  '......Uuuuu.......',
  '.......Uuuu.......',
  '........UUu.......',
];
const DARUMA = [
  '.....aaaaaa.....',
  '...aaaaaaaaaa...',
  '..aaaaaaaaaaaa..',
  '.aaaffffffffaaa.',
  '.aaffkkffkkffaa.',
  'aaffkffffffkffaa',
  'aaffwwwffwwwffaa',
  'aaffwkwffwwwffaa',
  'aaafffffffffffaa',
  'aaaafffaafffaaaa',
  'aaaaaffffffaaaaA',
  '.aaoaaaaaaaaoaA.',
  '.aaaooaooaooaAA.',
  '..aaaaaaaaaaAA..',
  '...AAAAAAAAAA...',
];
const PETAL = [
  ['.ppp...', 'pwwpp..', 'pwppPp.', 'pppPppp', '.pPpppp', '..ppppp', '....pp.'],
  ['...ppp.', '..ppwwp', '.pPppwp', 'pppPppp', 'ppppPp.', 'ppppp..', '.pp....'],
  ['.......', '..ppp..', '.pwwppp', 'pwpPPpp', '.pppppp', '..ppp..', '.......'],
];

function swapToGold(rows) {
  return rows.map(function (row) {
    return row.replaceAll('p', 'o').replaceAll('P', 'g').replaceAll('w', 'O');
  });
}

function makeBamboo(height) {
  const canvas = createCanvas(21, height);
  const ctx = canvas.getContext('2d');
  [[3, 6], [9, 0], [15, 10]].forEach(function ([x, top]) {
    for (let y = top; y < height; y++) {
      const isNode = (y + x) % 11 === 0;
      ['#a8e6a3', '#7bd389', '#3f9b63'].forEach(function (color, i) {
        ctx.fillStyle = isNode ? '#256b48' : color;
        ctx.fillRect(x + i, y, 1, 1);
      });
    }
    ctx.fillStyle = '#7bd389';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x - 2 + i, top + 4 - i, 2, 1);
      ctx.fillRect(x + 3 + (i % 2), top + 12 + i, 3, 1);
    }
  });
  return addOutline(canvas);
}

const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const EMPTY_HEART = HEART.map(function (row) {
  return row.replaceAll('r', 'h').replaceAll('w', 'h');
});

export const BAMBOO_HEIGHT = 70;
export const STUMP_HEIGHT = 16;

export function createSprites() {
  return {
    ronin: makeRonin(),
    lantern: makeSprite(LANTERN),
    crow: [makeSprite(CROW_UP), makeSprite(CROW_DOWN)],
    daruma: makeSprite(DARUMA),
    bamboo: makeBamboo(BAMBOO_HEIGHT),
    petal: PETAL.map(makeSprite),
    gold: PETAL.map(swapToGold).map(makeSprite),
    heart: makeSprite(HEART),
    emptyHeart: makeSprite(EMPTY_HEART),
  };
}
