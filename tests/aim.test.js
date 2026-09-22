'use strict';
// regression: near the map edge the aim froze for as long as the player stayed there, while the dead zone that
// stops aiming by walking circles around a centered cursor must keep working
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

// one frame of camera, cursor and player the way Game.updatePlaying runs them, with the player placed by hand
function rig() {
  const { run } = load();
  const G = run('Game'), I = run('Input');
  const VW = run('VIEW_W'), VH = run('VIEW_H');
  G.startRun();
  const p = G.player;
  const frame = (x, y, mx, my) => {
    I.mouse.x = VW / 2 + mx;
    I.mouse.y = VH / 2 + my;
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    G.updateCamera(1 / 60);
    G.mouseWorld.x = G.cam.x + I.mouse.x - VW / 2;
    G.mouseWorld.y = G.cam.y + I.mouse.y - VH / 2;
    p.update(1 / 60, G);
  };
  return { G, p, frame, size: run('World.size') };
}

const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

for (const [label, where] of [['right edge', s => [s - 80, s / 2]], ['corner', () => [80, 80]]]) {
  test(`the aim follows the cursor at the ${label}`, () => {
    const { G, p, frame, size } = rig();
    const [x, y] = where(size);
    G.cam.x = x; G.cam.y = y;
    for (let f = 0; f < 120; f++) frame(x, y, -300, 0);
    // two seconds at the edge, then the cursor goes up: the aim has to follow within a few frames
    let followed = false;
    for (let f = 0; f < 5 && !followed; f++) {
      frame(x, y, 0, -300);
      followed = angleGap(p.aim, Math.atan2(G.mouseWorld.y - p.y, G.mouseWorld.x - p.x)) < 0.2;
    }
    assert.ok(followed, 'aim stuck, camera lag ' + Math.round(G.cam.lag));
  });
}

test('walking circles around a centered cursor still does not turn the aim', () => {
  const { G, p, frame, size } = rig();
  const cx = size / 2, cy = size / 2, r = 50, speed = 250;
  G.cam.x = cx + r; G.cam.y = cy;
  frame(cx + r, cy, 300, 0);
  const aim = p.aim;
  // four seconds of small circles with the cursor parked on the screen center
  for (let f = 1; f <= 240; f++) {
    const a = (f / 60) * (speed / r);
    frame(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0, 0);
  }
  assert.equal(p.aim, aim);
});
