// Rules of the game: movement, what appears on the road and what happens when things touch.
// It does not draw anything and does not know about the page.
import { GROUND_Y } from './scenery.js';

export const PLAYER_X = 58;
export const MAX_HEARTS = 3;
export const SLASH_SECONDS = 0.24;
const START_SPEED = 118;
const MAX_SPEED = 235;
const SPEED_UP = 1.35;
const GRAVITY = 980;
const JUMP_SPEED = 320;
const SECOND_JUMP_SPEED = 270;
const INPUT_MEMORY = 0.12;
const SLASH_WAIT = 0.28;
const COMBO_SECONDS = 2.6;
const SAFE_SECONDS = 1.5;
const POINTS_PER_SECOND = 8;

// The part of each thing that hurts. "cut" means that the sword breaks it.
const KINDS = {
  lantern: { width: 11, height: 21, cut: false },
  bamboo: { width: 13, height: 68, cut: true, points: 20 },
  crow: { width: 13, height: 7, cut: true, points: 30 },
  daruma: { width: 12, height: 13, cut: true, points: 40 },
};

const PETAL_SHAPES = [
  { places: [[0, 40], [13, 52], [26, 58], [39, 52], [52, 40]] },
  { places: [[0, 16], [14, 16], [28, 16], [42, 16]] },
  { places: [[0, 18], [13, 28], [26, 38], [39, 48]] },
  { places: [[0, 50], [13, 58], [0, 66], [13, 74]] },
  { places: [[0, 22], [12, 30], [12, 14], [24, 22]] },
];

export function createWorld(width) {
  return {
    width,
    time: 0,
    distance: 0,
    speed: START_SPEED,
    score: 0,
    combo: 0,
    comboTime: 0,
    hearts: MAX_HEARTS,
    safeTime: 0,
    slashTime: -1,
    slashWait: 0,
    slashMemory: 0,
    jumpMemory: 0,
    jumpsLeft: 2,
    player: { y: GROUND_Y, speedY: 0, onGround: true },
    obstacles: [],
    petals: [],
    nextObstacle: 1.6,
    obstacleCount: 0,
    events: [],
  };
}

export function getMultiplier(world) {
  return Math.min(5, 1 + Math.floor(world.combo / 5));
}

export function pressJump(world) {
  world.jumpMemory = INPUT_MEMORY;
}

// Letting go early makes the jump shorter.
export function releaseJump(world) {
  if (world.player.speedY < -140) {
    world.player.speedY = -140;
  }
}

export function pressSlash(world) {
  world.slashMemory = INPUT_MEMORY;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function addPetals(world, x, bottom = 0, shape = pick(PETAL_SHAPES)) {
  const goldIndex = Math.random() < 0.12 ? Math.floor(Math.random() * shape.places.length) : -1;
  shape.places.forEach(function ([placeX, placeY], index) {
    world.petals.push({ x: x + placeX, y: GROUND_Y - placeY - bottom, phase: Math.random() * 6, gold: index === goldIndex });
  });
}

function chooseKind(world) {
  if (world.obstacleCount < 2) {
    return ['lantern', 'bamboo'][world.obstacleCount];
  }
  const kinds = ['lantern', 'lantern', 'bamboo', 'bamboo'];
  if (world.time > 12) kinds.push('crow', 'crow');
  if (world.time > 24) kinds.push('daruma', 'daruma');
  return pick(kinds);
}

function addObstacle(world) {
  const kind = chooseKind(world);
  const x = world.width + 20;
  world.obstacles.push({
    kind,
    x,
    y: kind === 'crow' ? GROUND_Y - pick([12, 24, 46]) : GROUND_Y,
    phase: Math.random() * 6,
    broken: false,
    hit: false,
  });
  world.obstacleCount++;
  world.events.push({ name: 'appears', kind, isFirst: world.obstacleCount <= 2 });

  const seconds = Math.max(0.95, 1.75 - world.time * 0.008) + Math.random() * 0.7;
  world.nextObstacle = seconds;
  if (kind === 'lantern' && Math.random() < 0.55) {
    addPetals(world, x - 20, 0, PETAL_SHAPES[0]);
  } else if (Math.random() < 0.8) {
    const gap = seconds * world.speed;
    addPetals(world, x + gap / 2 - 10);
  }
}

function addPoints(world, points, x, y) {
  const total = points * getMultiplier(world);
  world.score += total;
  world.combo++;
  world.comboTime = COMBO_SECONDS;
  world.events.push({ name: 'points', points: total, x, y });
}

function touches(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function getObstacleBox(obstacle) {
  const { width, height } = KINDS[obstacle.kind];
  return { left: obstacle.x - width / 2, right: obstacle.x + width / 2, top: obstacle.y - height, bottom: obstacle.y };
}

function updatePlayer(world, seconds) {
  const { player } = world;
  if (world.jumpMemory > 0 && world.jumpsLeft > 0) {
    player.speedY = -(player.onGround ? JUMP_SPEED : SECOND_JUMP_SPEED);
    world.events.push({ name: 'jump', y: player.y, inAir: !player.onGround });
    player.onGround = false;
    world.jumpsLeft--;
    world.jumpMemory = 0;
  }
  player.speedY += GRAVITY * seconds;
  player.y += player.speedY * seconds;
  if (player.y >= GROUND_Y) {
    if (!player.onGround) world.events.push({ name: 'land' });
    player.y = GROUND_Y;
    player.speedY = 0;
    player.onGround = true;
    world.jumpsLeft = 2;
  }
}

function updateSlash(world, seconds) {
  world.slashWait -= seconds;
  if (world.slashMemory > 0 && world.slashWait <= 0) {
    world.slashTime = 0;
    world.slashWait = SLASH_WAIT;
    world.slashMemory = 0;
    world.events.push({ name: 'slash' });
  } else if (world.slashTime >= 0) {
    world.slashTime += seconds;
    if (world.slashTime > SLASH_SECONDS) world.slashTime = -1;
  }
}

function updateObstacles(world, seconds) {
  const { player } = world;
  const body = { left: PLAYER_X - 5, right: PLAYER_X + 5, top: player.y - 25, bottom: player.y - 1 };
  const sword = { left: PLAYER_X, right: PLAYER_X + 36, top: player.y - 42, bottom: player.y + 4 };
  const isSlashing = world.slashTime >= 0 && world.slashTime < 0.18;

  for (const obstacle of world.obstacles) {
    obstacle.x -= world.speed * seconds;
    if (obstacle.kind === 'crow') obstacle.x -= 30 * seconds;
    if (obstacle.kind === 'daruma') {
      obstacle.x -= 45 * seconds;
      obstacle.y = GROUND_Y - Math.abs(Math.sin(world.time * 6 + obstacle.phase)) * 13;
    }
    if (obstacle.broken || obstacle.hit) continue;

    const box = getObstacleBox(obstacle);
    if (isSlashing && touches(sword, box)) {
      if (KINDS[obstacle.kind].cut) {
        obstacle.broken = true;
        world.events.push({ name: 'cut', kind: obstacle.kind, x: obstacle.x, y: obstacle.y });
        addPoints(world, KINDS[obstacle.kind].points, obstacle.x, box.top);
        continue;
      }
      if (!obstacle.sparked) {
        obstacle.sparked = true;
        world.events.push({ name: 'clang', x: obstacle.x - 6, y: obstacle.y - 14 });
      }
    }
    if (world.safeTime <= 0 && touches(body, box)) {
      obstacle.hit = true;
      world.hearts--;
      world.combo = 0;
      world.safeTime = SAFE_SECONDS;
      world.events.push({ name: world.hearts > 0 ? 'hurt' : 'over', x: PLAYER_X, y: player.y - 14 });
    }
  }
  world.obstacles = world.obstacles.filter((obstacle) => obstacle.x > -40);

  for (const petal of world.petals) {
    petal.x -= world.speed * seconds;
    const x = petal.x;
    const y = petal.y + Math.sin(world.time * 3 + petal.phase) * 3;
    const box = { left: x - 5, right: x + 5, top: y - 5, bottom: y + 5 };
    if (isSlashing && touches(sword, box)) {
      petal.done = true;
      if (petal.gold && world.hearts < MAX_HEARTS) world.hearts++;
      world.events.push({ name: petal.gold ? 'gold' : 'petal', x, y, combo: world.combo });
      addPoints(world, petal.gold ? 50 : 10, x, y);
    } else if (touches(body, box)) {
      petal.done = true;
      world.score += 3;
      world.events.push({ name: 'touch', x, y });
    }
  }
  world.petals = world.petals.filter((petal) => !petal.done && petal.x > -10);
}

export function updateWorld(world, seconds) {
  world.time += seconds;
  world.speed = Math.min(MAX_SPEED, START_SPEED + world.time * SPEED_UP);
  world.distance += world.speed * seconds;
  world.score += POINTS_PER_SECOND * seconds;
  world.safeTime -= seconds;
  world.jumpMemory -= seconds;
  world.slashMemory -= seconds;
  world.comboTime -= seconds;
  if (world.comboTime <= 0) world.combo = 0;

  world.nextObstacle -= seconds;
  if (world.nextObstacle <= 0) addObstacle(world);

  updatePlayer(world, seconds);
  updateSlash(world, seconds);
  updateObstacles(world, seconds);
}
