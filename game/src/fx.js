// fx.js — pooled particles, trauma shake, floating score pops. Visual only:
// shake moves the camera offset, hit-stop scales time; neither moves bodies.
export function spawnBurst(g, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    if (g.particles.length > 120) return;
    const a = g.rng() * 6.2832, v = (0.4 + g.rng() * 0.6) * (speed || 220);
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5 + g.rng() * 0.4, max: 0.9, color, size: 2 + Math.floor(g.rng() * 3) });
  }
}
export function spawnDust(g, x, y, n) {
  for (let i = 0; i < n; i++) {
    if (g.particles.length > 120) return;
    g.particles.push({ x: x + (g.rng() - 0.5) * 20, y: y - g.rng() * 4, vx: -40 - g.rng() * 60, vy: -20 - g.rng() * 40, life: 0.4 + g.rng() * 0.3, max: 0.7, color: '#c9b18a', size: 2 });
  }
}
export function spawnPop(g, x, y, text, color) {
  g.pops.push({ x, y, text, color: color || '#ffe9a0', life: 0.9, max: 0.9 });
}
export function stepFx(g, dt) {
  // Trauma shake: shake = trauma^2, summed sines (no per-frame random buzz).
  const s = g.trauma * g.trauma;
  g.shakeX = Math.round(12 * s * Math.sin(g.t * 51));
  g.shakeY = Math.round(8 * s * Math.sin(g.t * 69 + 1.3));
  for (const p of g.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
    if (p.y > 620) { p.y = 620; p.vy *= -0.4; }
  }
  g.particles = g.particles.filter(p => p.life > 0);
  for (const p of g.pops) { p.life -= dt; p.y -= 34 * dt; }
  g.pops = g.pops.filter(p => p.life > 0);
}
export function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}
export function drawPops(ctx, g) {
  ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
