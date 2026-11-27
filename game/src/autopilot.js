// autopilot.js — a look-ahead driver that plays the real rules (seed 1).
// Used for screenshots and the self-test. No cheats: only the player verbs.
import { TURKEY_X, GROUND_Y, doJump, doDuck, doDash, doHide } from './engine.js';

export function autopilot(g) {
  if (g.state !== 'play') return;
  const ahead = 260;
  let threat = null, threatD = 1e9;
  for (const s of g.solids) {
    const d = s.x - TURKEY_X;
    if (d > -20 && d < ahead && d < threatD) { threat = s; threatD = d; }
  }
  let knifeD = 1e9, knife = null;
  for (const k of g.knives) {
    const d = k.x - TURKEY_X;
    if (d > -20 && d < ahead && d < knifeD) { knife = k; knifeD = d; }
  }
  const hayNear = g.hays.some(h => h.x < TURKEY_X + 40 && h.x + h.w > TURKEY_X - 40);
  const onGround = g.onGround;
  // Falling or landed knife ahead: jump over it (it sticks only 0.8s, 38px tall).
  // The landing marker telegraphs the spot; jump clears the blade either way.
  if (knife && knifeD < 220 && onGround) { doJump(g); return; }
  // Falling knife right above: hide if hay is near, else dash through.
  if (knife && knifeD < 130 && knife.state === 'falling') {
    if (hayNear && g.hideCd <= 0) { doHide(g); return; }
    if (g.dashCd <= 0 && onGround) { doDash(g); return; }
  }
  if (!threat) { doDuck(g, false); return; }
  if (threat.kind === 'beam') {
    // Duck under when far; jump OVER it when close (apex 225px clears the 46px beam);
    // if already airborne and it is right on top of us, dash phases it.
    if (onGround && threatD < 130) { doJump(g); return; }
    if (!onGround && threatD < 110 && g.dashCd <= 0) { doDash(g); return; }
    doDuck(g, threatD < 170);
    return;
  }
  doDuck(g, false);
  if (threat.kind === 'oven') {
    // oven: jump only once the jet is not firing; dash if too close
    if (threatD < 90 && g.dashCd <= 0 && threat.jet < 0.3) { doDash(g); return; }
    if (threatD < 190 && onGround && threat.jet < 0.3) { doJump(g); return; }
    return;
  }
  // fence / pot: jump at 170px — the floatier arc (1.0s air, 225px apex)
  // clears the whole obstacle with margin. Dash only when already airborne
  // (a jump is impossible there); dashing on the ground wastes gap.
  if (threatD < 170 && onGround) { doJump(g); return; }
  if (threatD < 70 && !onGround && g.dashCd <= 0) { doDash(g); return; }
  // Corn above: hop for it when nothing threatens (late hop stays low through the row)
  for (const c of g.corns) {
    const d = c.x - TURKEY_X;
    if (d > 0 && d < 90 && c.y < GROUND_Y - 30 && onGround && !threat) { doJump(g); return; }
  }
}
