// stages.js — the three stages: palettes and landmarks. Dusk throughout.
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 400, sky: '#2b1d3a', skyLow: '#7a3b4f', sun: '#ffb347', sunY: 120,
    hillFar: '#4a2b4a', hillNear: '#3a2333', ground: '#5a3a26', groundTop: '#8a5a30',
    accent: '#e8b64c', landmark: 'fence', text: '#f5d9a0' },
  { name: 'BARN', from: 400, to: 900, sky: '#241627', skyLow: '#8a3b2e', sun: '#ff8c42', sunY: 150,
    hillFar: '#3d1f33', hillNear: '#2e1a26', ground: '#4a2e1e', groundTop: '#7a4a28',
    accent: '#c94f32', landmark: 'barn', text: '#f5c9a0' },
  { name: 'KITCHEN', from: 900, to: 1500, sky: '#1a1226', skyLow: '#6e2b3a', sun: '#ff6b4a', sunY: 110,
    hillFar: '#33182e', hillNear: '#261424', ground: '#3d2418', groundTop: '#6e3f22',
    accent: '#e8e0d0', landmark: 'kitchen', text: '#ffe9c9' },
];
export function stageAt(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].to) return STAGES[i];
  return STAGES[STAGES.length - 1];
}
export function stageIndex(distance) {
  for (let i = 0; i < STAGES.length; i++) if (distance < STAGES[i].to) return i;
  return STAGES.length - 1;
}
// Difficulty sawtooth: rises inside a stage, dips 15% at each stage change.
export function speedFor(distance, base) {
  const st = stageAt(distance);
  const inStage = (distance - st.from) / (st.to - st.from);
  const dip = inStage < 0.08 ? 0.85 : 1;
  return base * (1 + inStage * 0.25) * dip;
}
export function closeRateFor(distance) {
  // Farmer closes faster as stages advance; eased by clean dodges elsewhere.
  // Tuned so a decent run (dodges + corn, few dashes) reaches the 1500m gate.
  return 0.7 + stageIndex(distance) * 0.25 + Math.min(0.6, distance / 2000);
}
