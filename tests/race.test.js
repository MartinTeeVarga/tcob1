import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRace, step, WIDTH, HEIGHT } from '../race.js';

const idle = new Set();

test('after five seconds, spawns accelerate independently of earlier rocks', () => {
  const race = newRace();
  for (let i = 0; i < 299; i++) step(race, idle);
  assert.equal(race.rocks.length, 0);
  step(race, idle);
  assert.equal(race.rocks[0].vy, 265);
  for (let i = 0; i < 107; i++) step(race, idle);
  assert.equal(race.rocks.length, 1);
  step(race, idle);
  assert.equal(race.rocks.length, 2);
  assert.equal(race.rocks[1].vy, 280);
  assert.ok(Math.abs(race.wait - 1700) < 1e-6);
  const second = race.rocks[1];
  race.rocks[0].y = 900;
  step(race, idle);
  assert.deepEqual(race.rocks, [second]);
  for (let i = 0; i < 101; i++) step(race, idle);
  assert.equal(race.rocks.length, 2);
  assert.ok(Math.abs(race.wait - 1600) < 1e-6);
});

test('all four players can take control, spend energy and coast while recharging', () => {
  const race = newRace();
  step(race, new Set(['KeyW', 'KeyI', 'ArrowUp', 'Numpad5']));
  const energy = race.ships[0].energy;
  assert.ok(energy < 1);
  step(race, idle);
  for (const ship of race.ships) {
    assert.ok(ship.human);
    assert.ok(ship.y < 360);
    assert.ok(ship.energy > energy);
  }
  assert.ok(newRace().ships.every(ship => !ship.human && ship.energy === 1));
});

function rock(x, y) {
  return { x, y, size: 100, radius: 40, vx: 0, vy: 300, bounce: 0, angle: 0, spin: 0 };
}

test('wing contact pushes the asteroid without killing the ship', () => {
  const race = newRace();
  const [ship] = race.ships;
  ship.vx = 180;
  race.rocks = [rock(ship.x + 74, ship.y)];
  step(race, idle);
  assert.equal(ship.crash, null);
  assert.equal(race.rocks[0].vx, 90);
});

test('head-on contact leaves a winner even when the last two ships are in range', () => {
  const race = newRace();
  const [first, second, third, fourth] = race.ships;
  third.crash = fourth.crash = { tick: 0 };
  race.rocks = [rock(0, 0), rock((first.x + second.x) / 2, first.y - 74)];
  step(race, idle);
  assert.ok(first.crash);
  assert.equal(race.winner, second);
  assert.equal(race.rocks.length, 0);
  step(race, new Set(['KeyI']));
  assert.equal(second.crash, null);
  assert.equal(second.vy, 0);
});

function checkShips(race) {
  const ships = race.ships.filter(ship => !ship.crash);
  for (const [i, a] of ships.entries()) {
    assert.ok(a.x >= a.radius && a.x <= WIDTH - a.radius);
    assert.ok(a.y >= a.radius && a.y <= HEIGHT - a.radius);
    for (const b of ships.slice(i + 1)) {
      assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= a.radius + b.radius,
        'ships ' + a.id + ' and ' + b.id + ' overlap at tick ' + race.tick);
    }
  }
}

test('four ships stay separated under sustained pressure in every corner', () => {
  for (const x of [32, WIDTH - 32]) {
    for (const y of [32, HEIGHT - 32]) {
      const race = newRace();
      const held = new Set();
      for (const ship of race.ships) {
        ship.x = x;
        ship.y = y;
        held.add(ship.keys[x === 32 ? 0 : 1]);
        held.add(ship.keys[y === 32 ? 2 : 3]);
      }
      for (let i = 0; i < 280; i++) {
        step(race, held);
        checkShips(race);
      }
    }
  }
});

test('fast ships cannot pass through each other on either axis', () => {
  for (const axis of ['x', 'y']) {
    const race = newRace();
    const [a, b] = race.ships;
    a.x = b.x = 60;
    a[axis] = 100;
    b[axis] = 200;
    a['v' + axis] = 6000;
    b['v' + axis] = -6000;
    step(race, idle);
    checkShips(race);
    assert.ok(a[axis] < b[axis]);
  }
});

test('two asteroids can eliminate different ships on the same tick', () => {
  const race = newRace();
  const [a, , , b] = race.ships;
  race.rocks = [rock(a.x, a.y - 74), rock(b.x, b.y - 74)];
  step(race, idle);
  assert.ok(a.crash && b.crash);
  assert.equal(race.winner, null);
});

test('a wing impact cannot push a ship through its neighbor', () => {
  const race = newRace();
  const [a, b] = race.ships;
  a.x = 65;
  b.x = 129;
  const asteroid = rock(b.x + 74, b.y);
  asteroid.vx = -360;
  race.rocks = [asteroid];
  step(race, idle);
  checkShips(race);
  assert.ok(a.x < 65);
});

test('late game keeps spawning at a bounded interval', () => {
  const race = newRace();
  for (let i = 0; i < 50; i++) {
    race.rocks = [];
    race.wait = 0;
    step(race, idle);
  }
  assert.equal(race.delay, 450);
  assert.equal(race.speed, 650);
});
