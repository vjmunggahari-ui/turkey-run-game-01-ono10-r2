// shots.js — deterministic fixtures (?shot=) and the ?selftest=1 checks.
// Everything here runs synchronously with a fixed seed: no wall clock, no audio.
import { createGame, startRun, step, doJump, doDash, doHide, TURKEY_X, GROUND_Y } from './engine.js';
import { autopilot } from './autopilot.js';

function stepN(g, n, drive) {
  for (let i = 0; i < n; i++) {
    if (drive) autopilot(g);
    step(g, 1 / 60);
    if (g.state !== 'play') break;
  }
  return g;
}

export function buildShot(name) {
  const g = createGame(1);
  if (name === 'title') return g; // title screen, fresh game
  startRun(g);
  if (name === 'chase') { stepN(g, 250, true); return g; }
  if (name === 'nearmiss') {
    // Step with the autopilot until a near-miss fires, then freeze on the spot.
    for (let i = 0; i < 900; i++) {
      autopilot(g); step(g, 1 / 60);
      if (g.nearMissed > 0 || g.state !== 'play') break;
    }
    // If none fired, force one: drop a knife right over the turkey mid-arc.
    if (g.nearMissed === 0 && g.state === 'play') {
      g.knives.push({ x: TURKEY_X + 60, y: 300, vy: 400, state: 'falling', angle: 0.4, landed: false });
      stepN(g, 14, false);
      g.score += 12; g.nearMissed = 1;
    }
    // The shot must show the turkey: clear any invulnerability blink, and make
    // sure a knife arc is visible near the turkey for the composition.
    g.invulnT = 0; g.flashT = 0;
    const knifeNear = g.knives.some(k => Math.abs(k.x - TURKEY_X) < 260);
    if (!knifeNear) {
      g.knives.push({ x: TURKEY_X + 150, y: 220, vy: 300, state: 'falling', angle: 0.4, landed: false });
      stepN(g, 6, false);
      g.invulnT = 0;
    }
    return g;
  }
  if (name === 'escaped') {
    g.distance = 1496; g.px = 1496 * 8; g.score = 1160;
    stepN(g, 40, true);
    return g;
  }
  return g;
}

export function runSelfTest() {
  const checks = [];
  function check(name, fn) {
    let ok = false, detail = '';
    try { const r = fn(); ok = !!r.ok; detail = r.detail || ''; } catch (e) { detail = 'threw: ' + e.message; }
    checks.push({ name, ok, detail });
  }
  // 1. movement: distance advances under the autopilot
  check('movement', () => { const g = createGame(1); startRun(g); stepN(g, 60, true); return { ok: g.distance > 10, detail: g.distance.toFixed(1) + 'm' }; });
  // 2. jump: leaves the ground and lands back
  check('jump', () => {
    const g = createGame(1); startRun(g);
    const jumped = doJump(g); stepN(g, 12, false);
    const air = g.turkeyY > 5;
    stepN(g, 90, false);
    return { ok: jumped && air && g.onGround && g.turkeyY === 0, detail: 'air=' + air + ' landed=' + g.onGround };
  });
  // 3. hit: forced fence overlap costs exactly one life
  check('hit', () => {
    const g = createGame(1); startRun(g);
    g.solids.push({ kind: 'fence', x: TURKEY_X - 10, w: 46, h: 40, passed: false, scored: false, priming: 0, jet: 0, phased: false });
    step(g, 1 / 60);
    return { ok: g.lives === 2 && g.hits === 1, detail: 'lives=' + g.lives };
  });
  // 4. corn: forced pickup scores +6
  check('corn', () => {
    const g = createGame(1); startRun(g);
    g.corns.push({ x: TURKEY_X, y: GROUND_Y - 14, got: false });
    step(g, 1 / 60);
    return { ok: g.cornGot === 1, detail: 'corn=' + g.cornGot };
  });
  // 5. catch at gap 0 (one tick of closing takes 0.01 over the edge)
  check('catch-gap-0', () => {
    const g = createGame(1); startRun(g);
    g.gap = 0.01; step(g, 1 / 60);
    return { ok: g.state === 'caught', detail: 'state=' + g.state };
  });
  // 6. escape at the gate (one tick past 1499.8m crosses 1500m)
  check('escape-gate', () => {
    const g = createGame(1); startRun(g);
    g.distance = 1499.8; g.px = 1499.8 * 8; step(g, 1 / 60);
    return { ok: g.state === 'escaped', detail: 'state=' + g.state };
  });
  // 7. restart resets everything
  check('restart', () => {
    const g = createGame(1); startRun(g);
    g.gap = 0.5; step(g, 1 / 60);
    startRun(g);
    return { ok: g.state === 'play' && g.lives === 3 && g.distance === 0 && g.score === 0, detail: 'state=' + g.state };
  });
  // 8. dash: phases one solid, costs gap, has a cooldown
  check('dash', () => {
    const g = createGame(1); startRun(g);
    const gapBefore = g.gap;
    const dashed = doDash(g);
    step(g, 1 / 60);
    return { ok: dashed && g.dashT > 0 && g.dashCd > 0 && g.gap < gapBefore, detail: 'gap ' + gapBefore.toFixed(1) + '->' + g.gap.toFixed(1) };
  });
  const passed = checks.filter(c => c.ok).length;
  return { passed, total: checks.length, checks };
}
