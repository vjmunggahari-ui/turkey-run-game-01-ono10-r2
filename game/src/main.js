// main.js — boot, fixed-step loop, input, screens, ?shot= / ?selftest= modes.
import { createGame, startRun, step, doJump, doDuck, doDash, doHide, VIEW_W, VIEW_H, ESCAPE_M } from './engine.js';
import { drawWorld, drawHUD, drawTitle, drawEnd } from './render.js';
import { stepFx, spawnBurst, spawnDust, spawnPop } from './fx.js';
import { autopilot } from './autopilot.js';
import { makeAudio } from './audio.js';
import { buildShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const audio = makeAudio();
let g = createGame(1);
let prevEvent = '', prevState = 'title', prevY = 0, raf = 0, last = 0, acc = 0;

function fireEvents() {
  if (g.lastEvent !== prevEvent) {
    const e = g.lastEvent; prevEvent = e;
    if (e === 'hit') { audio.sfx.hit(); spawnBurst(g, 300, 560, '#c98d4a', 26, 260); spawnBurst(g, 300, 560, '#ffffff', 10, 180); }
    if (e === 'corn') { audio.sfx.corn(); spawnPop(g, 300, 520, '+6', '#e8b64c'); }
    if (e === 'near-miss') { audio.sfx.nearMiss(); spawnPop(g, 300, 500, '+12 NEAR MISS', '#ffe9a0'); }
    if (e === 'hide-dodge') { audio.sfx.corn(); spawnPop(g, 300, 500, '+12 HAY DODGE', '#9fe8a0'); }
    if (e === 'dash') audio.sfx.dash();
    if (e === 'hide') audio.sfx.hide();
  }
  if (g.state !== prevState) {
    if (g.state === 'caught') audio.sfx.caught();
    if (g.state === 'escaped') audio.sfx.escaped();
    prevState = g.state;
  }
  if (prevY > 0 && g.turkeyY === 0 && g.onGround) { audio.sfx.land(); spawnDust(g, 300, 620, 6); }
  prevY = g.turkeyY;
}
function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (g.state === 'title') drawTitle(ctx, g);
  else if (g.state === 'play') { drawWorld(ctx, g); drawHUD(ctx, g); }
  else drawEnd(ctx, g);
}
function frame(ts) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts; acc += dt;
  while (acc >= 1 / 60) { step(g, 1 / 60); stepFx(g, 1 / 60); fireEvents(); acc -= 1 / 60; }
  render();
}
function start() {
  audio.ensure(); audio.sfx.click();
  startRun(g); prevEvent = ''; prevState = 'play';
}
function onKey(e) {
  if (e.repeat) return;
  const k = e.key;
  if (g.state === 'title' || g.state === 'caught' || g.state === 'escaped') {
    if (k === 'Enter' || k === ' ') { e.preventDefault(); start(); }
    return;
  }
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); if (doJump(g)) audio.sfx.jump(); }
  if (k === 'ArrowDown' || k === 's' || k === 'S') doDuck(g, true);
  if (k === 'Shift' || k === 'd' || k === 'D') doDash(g);
  if (k === 'h' || k === 'H') doHide(g);
  if (k === 'm' || k === 'M') audio.toggleMute();
}
function onKeyUp(e) {
  const k = e.key;
  if (k === 'ArrowDown' || k === 's' || k === 'S') doDuck(g, false);
}
function bindButtons() {
  const map = { btnJump: () => { if (doJump(g)) audio.sfx.jump(); }, btnDuck: () => doDuck(g, true), btnDash: () => doDash(g), btnHide: () => doHide(g) };
  for (const id of Object.keys(map)) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener('pointerdown', ev => { ev.preventDefault(); map[id](); });
    if (id === 'btnDuck') el.addEventListener('pointerup', () => doDuck(g, false));
  }
  if ('ontouchstart' in window) document.getElementById('touch').style.display = 'flex';
}
canvas.addEventListener('click', () => {
  if (g.state !== 'play') start();
});
window.addEventListener('keydown', onKey);
window.addEventListener('keyup', onKeyUp);
bindButtons();

// Deterministic modes (no rAF loop, no audio): screenshots and the self-test.
const shot = params.get('shot');
const selftest = params.get('selftest');
if (shot) {
  g = buildShot(shot);
  render();
  document.title = 'SHOT ' + shot;
} else if (selftest) {
  const res = runSelfTest();
  const el = document.getElementById('selftest-results');
  el.textContent = JSON.stringify(res);
  document.title = 'SELFTEST ' + res.passed + '/' + res.total;
  render();
} else {
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
