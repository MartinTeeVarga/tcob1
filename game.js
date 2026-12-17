import { WIDTH, HEIGHT, STEP, controls, newRace, step } from './race.js';

const game = document.querySelector('#game');
const ctx = game.querySelector('canvas').getContext('2d');
const start = document.querySelector('#start');
const toggle = document.querySelector('#music');
const loading = document.querySelector('#loading');
const music = new Audio('assets/DST-StreetFightLoop.mp3');
music.loop = true;
music.volume = 0.5;
const boom = new Audio('assets/explosion.mp3');
let enabled = !document.cookie.split('; ').includes('tcob1-music=off');

function syncMusic() {
  toggle.setAttribute('aria-pressed', String(enabled));
  if (enabled && !document.hidden) {
    music.play().catch(() => toggle.setAttribute('aria-pressed', 'false'));
  } else music.pause();
}

toggle.onclick = () => {
  enabled = toggle.getAttribute('aria-pressed') !== 'true';
  document.cookie = 'tcob1-music=' + (enabled ? 'on' : 'off') + '; SameSite=Lax';
  syncMusic();
};

const pressed = new Set();
const keys = new Set(controls.flat());
window.addEventListener('keydown', event => {
  if (!keys.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  pressed.add(event.code);
});
window.addEventListener('keyup', event => pressed.delete(event.code));
window.addEventListener('blur', () => pressed.clear());

const images = {};
async function load(name) {
  const image = new Image();
  image.src = 'assets/' + name + '.png';
  await image.decode();
  images[name] = image;
}

function sprite(name, frame, w, h, x, y, width = w) {
  const sheet = images[name];
  const sx = frame * w % sheet.width;
  const sy = Math.floor(frame * w / sheet.width) * h;
  ctx.drawImage(sheet, sx, sy, w, h, x - width / 2, y - h / 2, width, h);
}

function draw(race) {
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const scroll = (race.finishTick ?? race.tick) * 12 % HEIGHT;
  for (const y of [scroll - HEIGHT, scroll]) {
    ctx.drawImage(images.stars2, 0, y, WIDTH, HEIGHT);
  }
  for (const rock of race.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle * Math.PI / 180);
    ctx.drawImage(images.asteroids, 0, 0, 128, 128, -rock.size / 2, -rock.size / 2, rock.size, rock.size);
    ctx.restore();
  }
  for (const ship of race.ships) {
    if (ship.crash) {
      const age = (race.tick - ship.crash.tick) / 60;
      if (age < 0.5) sprite('explosion', Math.floor(age * 50), 64, 64, ship.x, ship.y + age * 250);
      continue;
    }
    const frame = ship.id + ((race.finishTick ?? race.tick) % 2) * 4;
    sprite('ship-new', frame, 64, 64, ship.x, ship.y);
    ctx.globalAlpha = 0.3;
    sprite('energy', ship.id, 64, 16, (ship.id + 0.5) * WIDTH / 4, HEIGHT - 64, 64 * Math.max(0, ship.energy));
    ctx.globalAlpha = 1;
  }
  if (race.winner) {
    const message = 'Player ' + (race.winner.id + 1) + ' wins!';
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#258acc';
    ctx.lineWidth = 8;
    ctx.strokeText(message, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = 'white';
    ctx.fillText(message, WIDTH / 2, HEIGHT / 2);
  }
}

let race;
let last;
let elapsed;
function frame(now) {
  elapsed += Math.min(250, now - last);
  last = now;
  while (elapsed >= STEP) {
    step(race, pressed);
    if (race.ships.some(ship => ship.crash?.tick === race.tick)) {
      boom.currentTime = 0;
      boom.play().catch(() => {});
    }
    if (race.finishTick === race.tick) {
      game.classList.add('finished');
    }
    elapsed -= STEP;
  }
  draw(race);
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (race) syncMusic();
});

start.onclick = () => {
  if (!race) requestAnimationFrame(frame);
  race = newRace();
  elapsed = 0;
  last = performance.now();
  game.className = 'playing';
  toggle.hidden = false;
  syncMusic();
  draw(race);
};

try {
  await Promise.all(['stars2', 'logo', 'ship', 'ship-new', 'asteroids', 'energy', 'explosion', 'start', 'music'].map(load));
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(images.logo, 0, 0, 128, 128);
  ctx.drawImage(images.ship, WIDTH / 2 - 127.25, HEIGHT / 2 - 128, 254.5, 256);
  loading.hidden = true;
  start.hidden = false;
} catch (error) {
  loading.textContent = 'Could not load the game artwork. Please reload.';
  console.error(error);
}
