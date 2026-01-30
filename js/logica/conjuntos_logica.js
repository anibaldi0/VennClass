// vennclass/js/logica/conjuntos_logica.js

// Pure logic: no DOM, no SVG creation.
// Input coordinates are in SVG viewBox units.

export function isPointInCircle(px, py, cx, cy, r) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function getMembership2(px, py, geometry) {
  // geometry:
  // {
  //   universe: { x, y, width, height },
  //   A: { cx, cy, r },
  //   B: { cx, cy, r }
  // }

  const inU =
    px >= geometry.universe.x &&
    px <= geometry.universe.x + geometry.universe.width &&
    py >= geometry.universe.y &&
    py <= geometry.universe.y + geometry.universe.height;

  const inA = isPointInCircle(px, py, geometry.A.cx, geometry.A.cy, geometry.A.r);
  const inB = isPointInCircle(px, py, geometry.B.cx, geometry.B.cy, geometry.B.r);

  return { inU, inA, inB };
}

export function membershipLabel2(m) {
  if (!m.inU) return "outside Univ";
  if (m.inA && m.inB) return "A n B";
  if (m.inA) return "A";
  if (m.inB) return "B";
  return "Univ only";
}

