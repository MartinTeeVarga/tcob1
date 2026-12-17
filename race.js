// Logical pixels at the jam game's reference size and 60 Hz.
export const WIDTH = 450;
export const HEIGHT = 720;
export const STEP = 1000 / 60;
export const controls = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS'],
  ['KeyJ', 'KeyL', 'KeyI', 'KeyK'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
  ['Numpad1', 'Numpad3', 'Numpad5', 'Numpad2'],
];
const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const drain = 0.0004;

export function newRace() {
  return {
    tick: 0, winner: null, rocks: [], speed: 250, delay: 1800, wait: 5000,
    ships: controls.map((keys, id) => ({
      id, keys, human: false, energy: 1, crash: null,
      x: (id + 0.5) * WIDTH / 4, y: HEIGHT / 2, vx: 0, vy: 0,
      target: HEIGHT * 0.75 + Math.random() * 50, radius: 32, bounce: 0.5,
    })),
  };
}

function move(body) {
  body.dx = body.vx / 60;
  body.dy = body.vy / 60;
  body.x += body.dx;
  body.y += body.dy;
  body.left = body.right = false;
}

function moveShip(ship) {
  ship.oldX = ship.x;
  ship.oldY = ship.y;
  move(ship);
  if (ship.x < ship.radius || ship.x > WIDTH - ship.radius) {
    ship.x = Math.max(ship.radius, Math.min(WIDTH - ship.radius, ship.x));
    ship.vx = 0;
  }
  if (ship.y < ship.radius || ship.y > HEIGHT - ship.radius) {
    ship.y = Math.max(ship.radius, Math.min(HEIGHT - ship.radius, ship.y));
    ship.vy *= -ship.bounce;
  }
}

// Sweep one axis at a time. A ship cannot pass a neighbor whose box
// overlaps on the other axis, even if it traverses a whole ship in one tick.
function separate(ships, axis, previous, cross, limit) {
  const horizontal = axis === 'x';
  const velocity = horizontal ? 'vx' : 'vy';
  const ordered = [...ships].sort((a, b) => a[previous] - b[previous]);
  const pairs = [];
  for (const [i, a] of ordered.entries()) {
    a.ceiling = limit - a.radius;
    for (const b of ordered.slice(i + 1)) {
      const gap = a.radius + b.radius;
      if (Math.abs(a[cross] - b[cross]) >= gap) continue;
      pairs.push({ a, b, gap });
      const depth = a[axis] + gap - b[axis];
      if (depth <= 0) continue;
      a[axis] -= depth / 2;
      b[axis] += depth / 2;
      if (a[velocity] > b[velocity]) {
        const avg = (a[velocity] + b[velocity]) / 2;
        const rebound = horizontal ? 0 : (a[velocity] - b[velocity]) * a.bounce / 2;
        a[velocity] = avg - rebound;
        b[velocity] = avg + rebound;
      }
    }
  }

  // Reserve space back from the far wall, then push forward. This resolves
  // entire chains exactly, including contacts created by an earlier push.
  for (let i = pairs.length - 1; i >= 0; i--) {
    const { a, b, gap } = pairs[i];
    a.ceiling = Math.min(a.ceiling, b.ceiling - gap);
  }
  for (const ship of ordered) {
    ship[axis] = Math.max(ship.radius, Math.min(ship.ceiling, ship[axis]));
  }
  for (const { a, b, gap } of pairs) {
    if (b[axis] <= a[axis] + gap) {
      b[axis] = a[axis] + gap;
      // Addition can round down when crossing a power of two.
      if (b[axis] - a[axis] < gap) b[axis] += Number.EPSILON * b[axis];
      if (horizontal) a.right = b.left = true;
    }
  }
}

function separateShips(ships) {
  separate(ships, 'x', 'oldX', 'oldY', WIDTH);
  separate(ships, 'y', 'oldY', 'x', HEIGHT);
}

// Match Arcade's horizontal-first separation, 4px overlap tolerance and equal masses.
function collideRock(a, b) {
  const span = a.radius + b.radius;
  const x = span - Math.abs(a.x - b.x);
  const y = span - Math.abs(a.y - b.y);
  if (x <= 0 || y <= 0) return;
  if (x <= Math.abs(a.dx) + Math.abs(b.dx) + 4 && (b.x - a.x) * (a.dx - b.dx) > 0) {
    const sign = Math.sign(b.x - a.x);
    a.x -= sign * x / 2;
    b.x += sign * x / 2;
    a.vx = b.vx = (a.vx + b.vx) / 2;
    if (sign > 0) a.right = b.left = true;
    else a.left = b.right = true;
  } else if (y <= Math.abs(a.dy) + Math.abs(b.dy) + 4 && (b.y - a.y) * (a.dy - b.dy) > 0) {
    const sign = Math.sign(b.y - a.y);
    a.y -= sign * y / 2;
    b.y += sign * y / 2;
    const average = (a.vy + b.vy) / 2;
    const difference = (b.vy - a.vy) / 2;
    a.vy = average + difference * a.bounce;
    b.vy = average - difference * b.bounce;
    return sign < 0 ? 'top' : 'bottom';
  }
}

function thrust(ship, x, y) {
  ship.vx += x * STEP;
  ship.vy += y * STEP;
  ship.energy -= drain * STEP;
}

function steer(ship, rocks, pressed) {
  if (ship.energy > drain) {
    ship.keys.forEach((code, i) => {
      if (pressed.has(code)) {
        ship.human = true;
        thrust(ship, ...directions[i]);
      }
    });
    if (!ship.human) {
      if (ship.y <= ship.target - 50 && ship.vy < 100) thrust(ship, 0, 1);
      if (ship.y >= ship.target + 50 && ship.vy > -100) thrust(ship, 0, -1);
      // Dodge the nearest incoming asteroid in this lane.
      let rock;
      for (const candidate of rocks) {
        if (candidate.y > ship.y || Math.abs(ship.x - candidate.x) > ship.radius + candidate.size / 2) continue;
        if (!rock || candidate.y > rock.y) rock = candidate;
      }
      if (rock) {
        if (rock.x < WIDTH / 2) {
          if (ship.right) thrust(ship, 0, -1);
          else thrust(ship, 1, 0);
        } else {
          if (ship.left) thrust(ship, 0, 1);
          else thrust(ship, -1, 0);
        }
      }
    }
  }
  ship.energy = Math.min(1, ship.energy + 0.00012 * STEP);
}

function updateRocks(race) {
  race.rocks = race.rocks.filter(rock => rock.y <= HEIGHT + rock.size);
  for (const rock of race.rocks) {
    rock.vy++;
    rock.angle += rock.spin;
  }

  race.wait -= STEP;
  if (race.wait > 1e-8) return;
  const size = 64 + Math.random() * 64;
  race.speed = Math.min(650, race.speed + 15);
  race.rocks.push({
    size, radius: size * 0.4, bounce: 0,
    x: WIDTH * Math.random(), y: -size, vx: 0, vy: race.speed,
    angle: Math.random() * 360, spin: Math.random() - 0.5,
  });
  race.wait += race.delay;
  race.delay = Math.max(450, race.delay - 100);
}

export function step(race, pressed) {
  race.tick++;
  if (race.winner) return;
  const alive = race.ships.filter(ship => !ship.crash);
  race.rocks.forEach(move);
  alive.forEach(moveShip);
  separateShips(alive);
  let remaining = alive.length;
  for (const ship of alive) {
    for (const rock of race.rocks) {
      if (collideRock(ship, rock) !== 'top') continue;
      ship.crash = { tick: race.tick };
      if (--remaining === 1) {
        race.winner = alive.find(other => !other.crash);
        race.finishTick = race.tick;
        race.rocks = [];
        return;
      }
      break;
    }
  }
  const survivors = alive.filter(ship => !ship.crash);
  // Wing impacts can push a ship into another ship or a wall.
  if (race.rocks.length) separateShips(survivors);
  updateRocks(race);
  for (const ship of survivors) steer(ship, race.rocks, pressed);
}
