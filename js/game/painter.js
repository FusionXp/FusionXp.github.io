// Draws the world on the canvas, with the small effects: pieces, petals in the wind and points.
import { BAMBOO_HEIGHT, createSprites, RONIN, STUMP_HEIGHT } from './sprites.js';
import { createScenery, drawMoment, GROUND_Y } from './scenery.js';
import { PLAYER_X, MAX_HEARTS, SLASH_SECONDS } from './world.js';

const MOMENT_SECONDS = 28;
const CHANGE_SECONDS = 4;
const DIGIT_ROWS = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], '+': ['000', '010', '111', '010', '000'],
};

function drawNumber(ctx, text, x, y, color) {
  ctx.fillStyle = color;
  [...text].forEach(function (letter, index) {
    DIGIT_ROWS[letter].forEach(function (row, rowIndex) {
      for (let i = 0; i < 3; i++) {
        if (row[i] === '1') ctx.fillRect(x + index * 4 + i, y + rowIndex, 1, 1);
      }
    });
  });
}

export function createPainter(canvas, width, isCalm) {
  const ctx = canvas.getContext('2d');
  const sprites = createSprites();
  const moments = createScenery(width);
  const wind = Array.from({ length: isCalm ? 6 : 16 }, () => ({
    x: Math.random() * width, y: Math.random() * GROUND_Y, speed: 12 + Math.random() * 22, phase: Math.random() * 6,
  }));
  let pieces = [];
  let points = [];
  let shake = 0;

  function burst(x, y, colors, count, power) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.4 + Math.random());
      pieces.push({
        x, y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed - 30,
        life: 0.35 + Math.random() * 0.35, color: colors[i % colors.length], size: Math.random() > 0.6 ? 2 : 1,
      });
    }
  }

  function showEvent(event) {
    if (event.name === 'points') points.push({ x: event.x, y: event.y - 8, text: `+${event.points}`, life: 0.7 });
    if (event.name === 'petal' || event.name === 'touch') burst(event.x, event.y, ['#ffb7c5', '#ff7fa0', '#ffffff'], 7, 60);
    if (event.name === 'gold') burst(event.x, event.y, ['#ffd166', '#fff3c4'], 16, 85);
    if (event.name === 'clang') burst(event.x, event.y, ['#fff3c4', '#ffd166'], 8, 80);
    if (event.name === 'jump' || event.name === 'land') burst(PLAYER_X - 4, (event.y ?? GROUND_Y) - 1, ['#ffffff', '#c9cbec'], 5, 28);
    if (event.name === 'cut' && event.kind === 'bamboo') burst(event.x, GROUND_Y - 20, ['#7bd389', '#a8e6a3', '#256b48'], 14, 80);
    if (event.name === 'cut' && event.kind === 'crow') burst(event.x, event.y - 4, ['#4d4d80', '#8388bf'], 14, 75);
    if (event.name === 'cut' && event.kind === 'daruma') burst(event.x, event.y - 7, ['#e63946', '#f7e3c4', '#ffd166'], 18, 85);
    if (event.name === 'hurt' || event.name === 'over') {
      burst(event.x, event.y, ['#ff2e63', '#ffffff'], 18, 90);
      shake = isCalm ? 0 : 0.3;
    }
  }

  function drawRonin(world) {
    const { player } = world;
    if (world.safeTime > 0 && Math.floor(world.safeTime * 12) % 2 === 0) return;

    const step = Math.floor(world.distance / 6.5) % 8;
    let legs = sprites.ronin.run[step];
    if (!player.onGround) legs = player.speedY < 0 ? sprites.ronin.jump : sprites.ronin.fall;
    const lift = player.onGround ? [0, 1, 0, -1][step % 4] : 0;
    const x = PLAYER_X - RONIN.footX;
    const y = Math.round(player.y) - RONIN.footY - 1;

    // ends of the headband, moved by the wind
    for (let i = 0; i < 11; i++) {
      const wave = Math.sin(world.distance / 9 - i * 0.7) * (i / 5) - player.speedY * i * 0.0012;
      ctx.fillStyle = i % 4 === 3 ? '#00a3bd' : '#00f0ff';
      ctx.fillRect(PLAYER_X - 7 - i, Math.round(player.y - 25 + lift + wave), 1, 2);
      if (i < 8) ctx.fillRect(PLAYER_X - 6 - i, Math.round(player.y - 22 + lift + wave * 1.4 + i / 3), 1, 1);
    }
    ctx.drawImage(legs, x, y);
    if (world.slashTime < 0) {
      ctx.drawImage(sprites.ronin.ready, x, y + lift);
      return;
    }
    const part = world.slashTime / SLASH_SECONDS;
    const frame = part < 0.15 ? 0 : part < 0.62 ? 1 : 2;
    ctx.drawImage(sprites.ronin.slash[frame], x, y + lift);
    if (sprites.ronin.trail[frame]) ctx.drawImage(sprites.ronin.trail[frame], x, y + lift);
  }

  function drawObstacle(world, obstacle, seconds) {
    const x = Math.round(obstacle.x);
    const y = Math.round(obstacle.y);
    if (obstacle.kind === 'lantern') {
      ctx.globalAlpha = 0.16 + Math.sin(world.time * 5) * 0.04;
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 12, y - 24, 24, 14);
      ctx.fillRect(x - 9, y - 27, 18, 20);
      ctx.globalAlpha = 1;
      ctx.drawImage(sprites.lantern, x - 9, y - 25);
    }
    if (obstacle.kind === 'crow' && !obstacle.broken) ctx.drawImage(sprites.crow[Math.floor(world.time * 9) % 2], x - 10, y - 9);
    if (obstacle.kind === 'daruma' && !obstacle.broken) ctx.drawImage(sprites.daruma, x - 9, y - 16);
    if (obstacle.kind === 'bamboo') {
      const top = BAMBOO_HEIGHT - STUMP_HEIGHT;
      if (!obstacle.broken) {
        ctx.drawImage(sprites.bamboo, x - 11, y - BAMBOO_HEIGHT - 1);
        return;
      }
      ctx.drawImage(sprites.bamboo, 0, top, 23, STUMP_HEIGHT + 2, x - 11, y - STUMP_HEIGHT - 1, 23, STUMP_HEIGHT + 2);
      obstacle.fall = (obstacle.fall ?? 0) + seconds;
      if (obstacle.fall < 0.6) {
        ctx.save();
        ctx.translate(x + obstacle.fall * 60, y - STUMP_HEIGHT - obstacle.fall * 40 + obstacle.fall * obstacle.fall * 180);
        ctx.rotate(obstacle.fall * 2.4);
        ctx.drawImage(sprites.bamboo, 0, 0, 23, top, -11, -top, 23, top);
        ctx.restore();
      }
    }
  }

  function drawEffects(world, seconds) {
    for (const petal of wind) {
      petal.x -= (petal.speed + world.speed * 0.35) * seconds;
      petal.y += 9 * seconds;
      if (petal.x < -4 || petal.y > GROUND_Y) {
        petal.x = width + Math.random() * 40;
        petal.y = Math.random() * GROUND_Y * 0.9;
      }
      ctx.fillStyle = '#ffc9d6';
      ctx.fillRect(Math.round(petal.x), Math.round(petal.y + Math.sin(world.time * 2 + petal.phase) * 3), 2, 1);
    }
    for (const piece of pieces) {
      piece.life -= seconds;
      piece.speedY += 260 * seconds;
      piece.x += (piece.speedX - world.speed * 0.4) * seconds;
      piece.y += piece.speedY * seconds;
      ctx.fillStyle = piece.color;
      ctx.fillRect(Math.round(piece.x), Math.round(piece.y), piece.size, piece.size);
    }
    pieces = pieces.filter((piece) => piece.life > 0);
    for (const point of points) {
      point.life -= seconds;
      point.y -= 26 * seconds;
      drawNumber(ctx, point.text, Math.round(point.x) + 1, Math.round(point.y) + 1, '#0b0b14');
      drawNumber(ctx, point.text, Math.round(point.x), Math.round(point.y), '#fff3c4');
    }
    points = points.filter((point) => point.life > 0);
  }

  function draw(world, seconds, showHearts) {
    const moment = world.time / MOMENT_SECONDS;
    const current = Math.floor(moment) % moments.length;
    const secondsLeft = (1 - (moment % 1)) * MOMENT_SECONDS;
    shake = Math.max(0, shake - seconds);

    ctx.save();
    if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 8 * shake * 3), Math.round((Math.random() - 0.5) * 6 * shake * 3));
    drawMoment(ctx, moments[current], world.distance, width);
    if (secondsLeft < CHANGE_SECONDS) {
      ctx.globalAlpha = 1 - secondsLeft / CHANGE_SECONDS;
      drawMoment(ctx, moments[(current + 1) % moments.length], world.distance, width);
      ctx.globalAlpha = 1;
    }
    // a dark layer over the background, so the things on the road stand out
    ctx.fillStyle = 'rgba(11, 11, 20, 0.22)';
    ctx.fillRect(0, 0, width, GROUND_Y);
    world.obstacles.forEach((obstacle) => drawObstacle(world, obstacle, seconds));
    for (const petal of world.petals) {
      const images = petal.gold ? sprites.gold : sprites.petal;
      const image = images[Math.floor(world.time * 5 + petal.phase) % images.length];
      ctx.drawImage(image, Math.round(petal.x) - 4, Math.round(petal.y + Math.sin(world.time * 3 + petal.phase) * 3) - 4);
    }
    drawRonin(world);
    drawEffects(world, seconds);
    ctx.restore();

    if (showHearts) {
      for (let i = 0; i < MAX_HEARTS; i++) {
        ctx.drawImage(i < world.hearts ? sprites.heart : sprites.emptyHeart, 6 + i * 11, 6);
      }
    }
  }

  return { draw, showEvent };
}
