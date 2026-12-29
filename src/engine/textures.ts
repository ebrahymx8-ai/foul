/**
 * ============================================================================
 *  OFFSCREEN 2D CANVAS PROCEDURAL TEXTURES
 *  - Top-down baked Saudi Tamees flatbread (sesame + nigella seeds + blisters)
 *  - Data-driven procedural top-down culinary dish painter (zero hardcoded IDs)
 *  - Brushed stainless-steel bowls, ceramic plates, cups & ramekins
 *  - Real photo plate compositor + soft ambient drop shadow sprite
 * ============================================================================
 */

import type { DishSlot, DishVessel, DishVisualSpec, MenuItem } from '../data/menuConfig';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates an overhead baked Saudi Tamees flatbread (تميس دائري بسمسم وحبة سوداء)
 */
export function createFlatbreadCanvas(size = 1024): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const baseR = size * 0.455;
  const rng = createRng(481516);

  function traceOrganicBread(scaleFactor: number): void {
    const steps = 160;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        0.016 * Math.sin(a * 3 + 0.5) +
        0.011 * Math.cos(a * 5 - 1.1) +
        0.007 * Math.sin(a * 9 + 2.2) +
        0.004 * Math.cos(a * 14 + 0.3);
      const r = baseR * scaleFactor * wobble;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  ctx.save();
  traceOrganicBread(1.012);
  ctx.fillStyle = 'rgba(56, 26, 7, 0.24)';
  ctx.filter = `blur(${Math.round(size * 0.008)}px)`;
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceOrganicBread(1.0);
  ctx.clip();

  const baseGrad = ctx.createRadialGradient(
    cx - size * 0.05,
    cy - size * 0.06,
    size * 0.04,
    cx,
    cy,
    baseR * 1.04
  );
  baseGrad.addColorStop(0.0, '#f0ca82');
  baseGrad.addColorStop(0.42, '#e6b765');
  baseGrad.addColorStop(0.72, '#d99c47');
  baseGrad.addColorStop(0.86, '#c4792d');
  baseGrad.addColorStop(0.95, '#9e531b');
  baseGrad.addColorStop(1.0, '#72350e');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Baked heat mottling
  for (let i = 0; i < 65; i++) {
    const dist = Math.sqrt(rng()) * baseR * 0.92;
    const ang = rng() * Math.PI * 2;
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist;
    const rad = size * (0.04 + rng() * 0.09);
    const isWarm = rng() > 0.38;
    const patch = ctx.createRadialGradient(px, py, 0, px, py, rad);
    if (isWarm) {
      patch.addColorStop(0, `rgba(176, 98, 28, ${(0.06 + rng() * 0.1).toFixed(3)})`);
      patch.addColorStop(1, 'rgba(176, 98, 28, 0)');
    } else {
      patch.addColorStop(0, `rgba(255, 232, 182, ${(0.05 + rng() * 0.09).toFixed(3)})`);
      patch.addColorStop(1, 'rgba(255, 232, 182, 0)');
    }
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Puffed crust bevel
  ctx.save();
  traceOrganicBread(0.88);
  ctx.strokeStyle = 'rgba(130, 66, 18, 0.24)';
  ctx.lineWidth = size * 0.038;
  ctx.filter = `blur(${Math.round(size * 0.014)}px)`;
  ctx.stroke();

  traceOrganicBread(0.925);
  ctx.strokeStyle = 'rgba(255, 224, 165, 0.30)';
  ctx.lineWidth = size * 0.024;
  ctx.filter = `blur(${Math.round(size * 0.01)}px)`;
  ctx.stroke();
  ctx.restore();

  // Classic docked dimples
  const dimpleRings = [
    { r: 0.14, count: 7 },
    { r: 0.29, count: 14 },
    { r: 0.45, count: 22 },
    { r: 0.61, count: 30 },
    { r: 0.74, count: 36 },
  ];
  for (const ring of dimpleRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + (rng() - 0.5) * 0.16;
      const dist = baseR * (ring.r + (rng() - 0.5) * 0.045);
      const dx = cx + Math.cos(a) * dist;
      const dy = cy + Math.sin(a) * dist;
      const rx = size * (0.012 + rng() * 0.008);
      const ry = size * (0.007 + rng() * 0.005);
      const rot = a + (rng() - 0.5) * 0.7;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(116, 61, 18, ${(0.18 + rng() * 0.14).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 229, 174, 0.24)';
      ctx.lineWidth = size * 0.0022;
      ctx.beginPath();
      ctx.ellipse(rx * 0.12, ry * 0.16, rx * 0.9, ry * 0.85, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Caramelized oven blisters
  for (let i = 0; i < 82; i++) {
    const nearCrust = rng() < 0.68;
    const dist = nearCrust
      ? baseR * (0.76 + rng() * 0.21)
      : Math.sqrt(rng()) * baseR * 0.75;
    const ang = rng() * Math.PI * 2;
    const bx = cx + Math.cos(ang) * dist;
    const by = cy + Math.sin(ang) * dist;
    const rx = size * (nearCrust ? 0.014 + rng() * 0.022 : 0.008 + rng() * 0.014);
    const ry = rx * (0.55 + rng() * 0.45);
    const rot = ang + (rng() - 0.5) * 1.1;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    const blisterGrad = ctx.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.1, 0, 0, rx);
    const darkAlpha = nearCrust ? 0.34 + rng() * 0.28 : 0.18 + rng() * 0.2;
    blisterGrad.addColorStop(0.0, `rgba(68, 28, 8, ${darkAlpha.toFixed(3)})`);
    blisterGrad.addColorStop(0.55, `rgba(118, 52, 14, ${(darkAlpha * 0.72).toFixed(3)})`);
    blisterGrad.addColorStop(1.0, 'rgba(155, 80, 24, 0)');
    ctx.fillStyle = blisterGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Toasted sesame seeds
  for (let i = 0; i < 360; i++) {
    const dist = Math.sqrt(rng()) * baseR * 0.91;
    const ang = rng() * Math.PI * 2;
    const sx = cx + Math.cos(ang) * dist;
    const sy = cy + Math.sin(ang) * dist;
    const len = size * (0.0052 + rng() * 0.0024);
    const wid = len * 0.48;
    const rot = rng() * Math.PI * 2;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(72, 36, 10, 0.32)';
    ctx.beginPath();
    ctx.ellipse(size * 0.001, size * 0.0012, len, wid, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rng() > 0.35 ? '#f8e6bd' : '#edd096';
    ctx.beginPath();
    ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 238, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.2, -wid * 0.2, len * 0.38, wid * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Black nigella seeds
  for (let i = 0; i < 195; i++) {
    const dist = Math.sqrt(rng()) * baseR * 0.9;
    const ang = rng() * Math.PI * 2;
    const sx = cx + Math.cos(ang) * dist;
    const sy = cy + Math.sin(ang) * dist;
    const len = size * (0.0046 + rng() * 0.0022);
    const wid = len * 0.44;
    const rot = rng() * Math.PI * 2;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    ctx.fillStyle = '#1b1613';
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.quadraticCurveTo(0, wid * 1.15, -len * 0.85, 0);
    ctx.quadraticCurveTo(0, -wid * 1.15, len, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Directional overhead light & bevel
  const lightGrad = ctx.createRadialGradient(
    cx - baseR * 0.32,
    cy - baseR * 0.32,
    baseR * 0.05,
    cx,
    cy,
    baseR * 1.05
  );
  lightGrad.addColorStop(0.0, 'rgba(255, 244, 214, 0.14)');
  lightGrad.addColorStop(0.58, 'rgba(255, 240, 200, 0.0)');
  lightGrad.addColorStop(0.88, 'rgba(72, 30, 6, 0.16)');
  lightGrad.addColorStop(1.0, 'rgba(42, 16, 4, 0.38)');
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.restore();
  return canvas;
}

/**
 * Draws the outer vessel frame (stainless steel bowl, ceramic plate, cup with handle, glass, or ramekin)
 */
function drawVesselFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  vessel: DishVessel
): void {
  ctx.save();

  // Optional cup handle extending gracefully from right edge
  if (vessel === 'cup') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.roundRect(outerR * 0.84, -outerR * 0.14, outerR * 0.24, outerR * 0.28, outerR * 0.12);
    const hGrad = ctx.createLinearGradient(outerR * 0.84, -outerR * 0.14, outerR * 1.08, outerR * 0.14);
    hGrad.addColorStop(0, '#f8faf8');
    hGrad.addColorStop(1, '#c8d0ca');
    ctx.fillStyle = hGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 32, 24, 0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  const isSteel = vessel === 'steel-bowl' || vessel === 'ramekin';
  const isGlass = vessel === 'glass-cup';

  const rimGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  if (isSteel) {
    rimGrad.addColorStop(0.0, '#f6f9fa');
    rimGrad.addColorStop(0.18, '#cfd7db');
    rimGrad.addColorStop(0.42, '#869097');
    rimGrad.addColorStop(0.62, '#eef3f5');
    rimGrad.addColorStop(0.84, '#9da7ad');
    rimGrad.addColorStop(1.0, '#626c73');
  } else if (isGlass) {
    rimGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    rimGrad.addColorStop(0.35, 'rgba(220, 236, 238, 0.72)');
    rimGrad.addColorStop(0.7, 'rgba(186, 206, 210, 0.82)');
    rimGrad.addColorStop(1.0, 'rgba(245, 252, 255, 0.94)');
  } else {
    // Classic white ceramic/porcelain plate or cup
    rimGrad.addColorStop(0.0, '#ffffff');
    rimGrad.addColorStop(0.35, '#f2f4f1');
    rimGrad.addColorStop(0.75, '#dadfd9');
    rimGrad.addColorStop(1.0, '#bcc4bd');
  }

  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Stainless steel specular arcs
  if (isSteel) {
    for (const angle of [-Math.PI * 0.74, Math.PI * 0.26]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const sheen = ctx.createLinearGradient(-outerR * 0.35, -outerR, outerR * 0.35, -outerR);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.52)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = sheen;
      ctx.lineWidth = (outerR - innerR) * 0.88;
      ctx.beginPath();
      ctx.arc(0, 0, (outerR + innerR) * 0.5, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
      ctx.restore();
    }
  } else if (vessel === 'ceramic-plate') {
    // Subtle traditional thin gold/green hairline accent on porcelain rim
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - (outerR - innerR) * 0.38, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(28, 107, 61, 0.22)';
    ctx.lineWidth = Math.max(1.5, outerR * 0.012);
    ctx.stroke();
  }

  // Outer edge crisp definition
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = isSteel ? 'rgba(26, 34, 38, 0.38)' : 'rgba(20, 34, 24, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner lip shadow bevel
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = isSteel ? 'rgba(24, 30, 34, 0.48)' : 'rgba(20, 30, 22, 0.18)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

/**
 * Paints rich, appetizing top-down procedural culinary content inside the dish interior
 * driven purely by DishVisualSpec (no hardcoded dish IDs or menu names).
 */
function paintCulinaryInterior(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  spec: DishVisualSpec
): void {
  const rng = createRng(spec.seed);

  // Helper: fill radial gradient base
  const fillBase = (innerHex: string, outerHex: string) => {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.22, r * 0.08, cx, cy, r * 1.05);
    g.addColorStop(0, innerHex);
    g.addColorStop(1, outerHex);
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  };

  // Helper: scatter small chopped herbs/garnish
  const scatterHerbs = (count: number, radiusMax: number, color: string, scale = 1) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const d = Math.sqrt(rng()) * r * radiusMax;
      const a = rng() * Math.PI * 2;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (0.022 + rng() * 0.025) * scale, r * (0.011 + rng() * 0.014) * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // Helper: glossy oil/ghee swirl ribbon
  const drawOilSwirl = (color: string, widthFrac = 0.045) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = r * widthFrac;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const ang = t * Math.PI * 3.2 + 0.5;
      const rad = r * (0.08 + t * 0.52);
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };

  switch (spec.kind) {
    case 'foul': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Simmered fava bean texture blobs
      for (let i = 0; i < 110; i++) {
        const d = Math.sqrt(rng()) * r * 0.92;
        const a = rng() * Math.PI * 2;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        const rx = r * (0.042 + rng() * 0.048);
        const ry = rx * (0.58 + rng() * 0.35);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle =
          rng() > 0.45
            ? 'rgba(72, 34, 14, 0.44)'
            : 'rgba(182, 114, 58, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Glossy ghee / olive oil / tahini drizzle
      drawOilSwirl('rgba(232, 174, 48, 0.55)', 0.055);
      drawOilSwirl(spec.accentColor, 0.028);
      // Center chopped tomato & parsley garnish cluster
      for (let i = 0; i < 24; i++) {
        const d = Math.sqrt(rng()) * r * 0.36;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle = rng() > 0.28 ? '#d63b24' : '#f2784b';
        ctx.fillRect(
          cx + Math.cos(a) * d - r * 0.022,
          cy + Math.sin(a) * d - r * 0.022,
          r * (0.032 + rng() * 0.026),
          r * (0.028 + rng() * 0.024)
        );
      }
      scatterHerbs(28, 0.44, '#368a38', 1.1);
      scatterHerbs(14, 0.72, '#2d7a32', 0.85);
      break;
    }

    case 'lentils': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Creamy spiced lentil grain
      for (let i = 0; i < 160; i++) {
        const d = Math.sqrt(rng()) * r * 0.94;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle =
          rng() > 0.5
            ? 'rgba(148, 72, 12, 0.24)'
            : 'rgba(255, 220, 124, 0.30)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.015 + rng() * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
      // Melted golden ghee pool in center
      const pool = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r * 0.48);
      pool.addColorStop(0, 'rgba(255, 218, 92, 0.72)');
      pool.addColorStop(0.55, 'rgba(230, 152, 24, 0.36)');
      pool.addColorStop(1, 'rgba(230, 152, 24, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Crispy caramelized onions & herbs
      scatterHerbs(18, 0.5, '#7a3512', 1.25);
      scatterHerbs(26, 0.55, '#3b9138', 1.0);
      scatterHerbs(8, 0.42, '#d1301b', 0.8);
      break;
    }

    case 'masoub':
    case 'areekah': {
      fillBase(spec.primaryColor, spec.kind === 'areekah' ? '#633312' : '#b87624');
      // Crumbled bread/banana or date base texture
      for (let i = 0; i < 120; i++) {
        const d = Math.sqrt(rng()) * r * 0.94;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(92, 48, 14, 0.32)' : 'rgba(248, 208, 128, 0.38)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.02 + rng() * 0.04), 0, Math.PI * 2);
        ctx.fill();
      }
      // Thick creamy qishta crown
      ctx.save();
      ctx.beginPath();
      const creamR = spec.kind === 'masoub' ? r * 0.78 : r * 0.68;
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const wob = 1 + 0.07 * Math.sin(a * 5) + 0.04 * Math.cos(a * 9);
        const x = cx + Math.cos(a) * creamR * wob;
        const y = cy + Math.sin(a) * creamR * wob;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const creamGrad = ctx.createRadialGradient(cx - r * 0.14, cy - r * 0.14, r * 0.05, cx, cy, creamR);
      creamGrad.addColorStop(0, '#ffffff');
      creamGrad.addColorStop(0.75, spec.secondaryColor);
      creamGrad.addColorStop(1, '#e8dcc0');
      ctx.fillStyle = creamGrad;
      ctx.fill();
      ctx.restore();

      // Golden honey rivers & grated cheddar ribbons
      drawOilSwirl('rgba(224, 146, 16, 0.76)', 0.052);
      if (spec.kind === 'masoub') {
        // Grated cheddar cheese flecks
        scatterHerbs(34, 0.72, '#f5ba38', 1.2);
      } else {
        // Crushed roasted nuts & date ring
        scatterHerbs(28, 0.62, '#9e6226', 1.15);
      }
      // Black nigella seeds (حبة سوداء)
      scatterHerbs(48, 0.72, '#1a1512', 0.45);
      break;
    }

    case 'kebdah': {
      fillBase('#f2ece1', '#dcd3c4');
      // Sizzling seared lamb liver strips + onion + green pepper rings
      for (let i = 0; i < 42; i++) {
        const d = Math.sqrt(rng()) * r * 0.74;
        const a = rng() * Math.PI * 2;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI * 2);
        const w = r * (0.14 + rng() * 0.12);
        const h = r * (0.065 + rng() * 0.045);
        ctx.fillStyle = rng() > 0.35 ? spec.primaryColor : spec.secondaryColor;
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
        ctx.fill();
        // Glossy sear highlight
        ctx.fillStyle = 'rgba(255, 224, 185, 0.18)';
        ctx.fillRect(-w * 0.3, -h * 0.28, w * 0.55, h * 0.22);
        ctx.restore();
      }
      // Sliced green bell pepper & caramelized onion arcs
      for (let i = 0; i < 16; i++) {
        const d = Math.sqrt(rng()) * r * 0.68;
        const a = rng() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.strokeStyle = rng() > 0.45 ? spec.accentColor : '#f2dfbd';
        ctx.lineWidth = r * 0.036;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.09, 0, Math.PI * 0.85);
        ctx.stroke();
        ctx.restore();
      }
      // Fresh lemon wedge on the side
      ctx.save();
      ctx.translate(cx + r * 0.46, cy + r * 0.42);
      ctx.rotate(0.75);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#f2d335';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.19, 0.12, Math.PI - 0.12);
      ctx.closePath();
      ctx.fillStyle = '#fff39c';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'shakshouka': {
      fillBase('#db4e27', spec.primaryColor);
      // Chunky spiced tomato base
      for (let i = 0; i < 60; i++) {
        const d = Math.sqrt(rng()) * r * 0.88;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle = rng() > 0.45 ? 'rgba(164, 34, 14, 0.44)' : 'rgba(242, 108, 52, 0.42)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.04 + rng() * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }
      // Marbled golden & white folded eggs
      for (let i = 0; i < 28; i++) {
        const d = Math.sqrt(rng()) * r * 0.72;
        const a = rng() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle = rng() > 0.35 ? spec.secondaryColor : '#fff7dc';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (0.09 + rng() * 0.08), r * (0.05 + rng() * 0.05), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      scatterHerbs(34, 0.75, spec.accentColor, 1.15);
      break;
    }

    case 'lahsa': {
      fillBase(spec.primaryColor, '#d6972b');
      // Soft spiced egg folds
      for (let i = 0; i < 40; i++) {
        const d = Math.sqrt(rng()) * r * 0.84;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle = rng() > 0.4 ? 'rgba(245, 208, 86, 0.55)' : 'rgba(206, 128, 30, 0.36)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.06 + rng() * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }
      // Generous melted white cream cheese swirls
      ctx.save();
      ctx.strokeStyle = spec.secondaryColor;
      ctx.lineWidth = r * 0.13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t <= 1; t += 0.025) {
        const a = t * Math.PI * 3.8;
        const rad = r * (0.05 + t * 0.54);
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      scatterHerbs(20, 0.65, spec.accentColor, 0.9);
      scatterHerbs(22, 0.65, '#3b8f3a', 0.95);
      break;
    }

    case 'mutabbaq-savory':
    case 'mutabbaq-sweet': {
      fillBase('#faf8f2', '#e8e4d8');
      // Griddled golden Mutabbaq cut into 4x4 crispy squares
      const gridHalf = r * 0.62;
      const cell = (gridHalf * 2) / 3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.18);
      for (let gx = 0; gx < 3; gx++) {
        for (let gy = 0; gy < 3; gy++) {
          const x = -gridHalf + gx * cell + 3;
          const y = -gridHalf + gy * cell + 3;
          const w = cell - 6;
          const sqGrad = ctx.createLinearGradient(x, y, x + w, y + w);
          sqGrad.addColorStop(0, '#efc169');
          sqGrad.addColorStop(0.55, spec.primaryColor);
          sqGrad.addColorStop(1, '#b87429');
          ctx.fillStyle = sqGrad;
          ctx.beginPath();
          ctx.roundRect(x, y, w, w, r * 0.045);
          ctx.fill();

          // Griddle char blisters
          for (let b = 0; b < 4; b++) {
            ctx.fillStyle = 'rgba(115, 56, 14, 0.28)';
            ctx.beginPath();
            ctx.ellipse(
              x + w * (0.2 + rng() * 0.6),
              y + w * (0.2 + rng() * 0.6),
              w * (0.12 + rng() * 0.12),
              w * (0.08 + rng() * 0.08),
              rng() * Math.PI,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      }
      ctx.restore();

      if (spec.kind === 'mutabbaq-savory') {
        // Side lime wedge & green jalapeño slices
        ctx.save();
        ctx.translate(cx + r * 0.56, cy - r * 0.44);
        ctx.fillStyle = '#89b82a';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d4eb6a';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Honey & powdered cream drizzle for sweet Mutabbaq
        drawOilSwirl('rgba(232, 152, 18, 0.72)', 0.04);
        scatterHerbs(24, 0.65, '#ffffff', 0.7);
      }
      break;
    }

    case 'beans-stew': {
      fillBase('#c94324', spec.primaryColor);
      // White beans nestled in spiced tomato sauce
      for (let i = 0; i < 48; i++) {
        const d = Math.sqrt(rng()) * r * 0.82;
        const a = rng() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle = spec.secondaryColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.095, r * 0.058, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 34, 16, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      scatterHerbs(18, 0.65, spec.accentColor, 1.0);
      break;
    }

    case 'tea-milk': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Silky frothy milk tea swirl
      const foam = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.15, r * 0.04, cx, cy, r * 0.78);
      foam.addColorStop(0, 'rgba(255, 244, 224, 0.45)');
      foam.addColorStop(0.7, 'rgba(255, 244, 224, 0.05)');
      foam.addColorStop(1, 'rgba(110, 56, 18, 0.18)');
      ctx.fillStyle = foam;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      // Tiny cardamom specks & foam bubbles around edge
      for (let i = 0; i < 22; i++) {
        const a = rng() * Math.PI * 2;
        const d = r * (0.68 + rng() * 0.22);
        ctx.fillStyle = 'rgba(255, 248, 232, 0.45)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.02 + rng() * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
      scatterHerbs(12, 0.55, '#5c3312', 0.45);
      break;
    }

    case 'tea-red': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Translucent ruby tea glare
      const shine = ctx.createRadialGradient(cx - r * 0.26, cy - r * 0.28, r * 0.02, cx - r * 0.1, cy - r * 0.1, r * 0.72);
      shine.addColorStop(0, 'rgba(255, 195, 130, 0.42)');
      shine.addColorStop(1, 'rgba(255, 195, 130, 0)');
      ctx.fillStyle = shine;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      // Two bright floating green mint leaves
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(cx + (i === 0 ? -r * 0.16 : r * 0.18), cy + (i === 0 ? -r * 0.06 : r * 0.12));
        ctx.rotate(i === 0 ? -0.6 : 0.9);
        ctx.fillStyle = spec.accentColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.24, r * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(205, 255, 198, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.18, 0);
        ctx.lineTo(r * 0.18, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'coffee': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Golden saffron Saudi coffee clarity & delicate cardamom foam ring
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 238, 170, 0.35)';
      ctx.lineWidth = r * 0.06;
      ctx.stroke();
      const glare = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, 0, cx - r * 0.2, cy - r * 0.2, r * 0.55);
      glare.addColorStop(0, 'rgba(255, 250, 214, 0.48)');
      glare.addColorStop(1, 'rgba(255, 250, 214, 0)');
      ctx.fillStyle = glare;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      scatterHerbs(14, 0.6, '#5c4110', 0.4);
      break;
    }

    case 'juice': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      // Citrus pulp texture & frothy rim
      for (let i = 0; i < 45; i++) {
        const d = Math.sqrt(rng()) * r * 0.88;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle = 'rgba(255, 230, 140, 0.35)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.015 + rng() * 0.025), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 240, 185, 0.45)';
      ctx.lineWidth = r * 0.07;
      ctx.stroke();
      break;
    }

    case 'cheese-bread': {
      fillBase('#f7f4ec', '#e2ddd0');
      // Folded golden cheese-filled tamees triangles
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * r * 0.14, cy + Math.sin(a) * r * 0.14);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.08);
        ctx.lineTo(r * 0.62, -r * 0.32);
        ctx.lineTo(r * 0.56, r * 0.34);
        ctx.closePath();
        ctx.fillStyle = spec.primaryColor;
        ctx.fill();
        ctx.strokeStyle = spec.accentColor;
        ctx.lineWidth = r * 0.03;
        ctx.stroke();
        // Melted yellow cheese peeking along edge
        ctx.fillStyle = spec.secondaryColor;
        ctx.beginPath();
        ctx.ellipse(r * 0.34, 0, r * 0.14, r * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      scatterHerbs(28, 0.65, '#f9e8c0', 0.45);
      scatterHerbs(14, 0.65, '#1d1814', 0.38);
      break;
    }

    case 'sauce-red': {
      fillBase(spec.secondaryColor, spec.primaryColor);
      for (let i = 0; i < 65; i++) {
        const d = Math.sqrt(rng()) * r * 0.88;
        const a = rng() * Math.PI * 2;
        ctx.fillStyle = rng() > 0.4 ? 'rgba(135, 16, 10, 0.38)' : 'rgba(255, 145, 76, 0.36)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (0.02 + rng() * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      scatterHerbs(16, 0.55, spec.accentColor, 0.9);
      scatterHerbs(18, 0.72, '#ffe08a', 0.45);
      break;
    }

    case 'sauce-tahini': {
      fillBase('#f2e6cc', spec.primaryColor);
      drawOilSwirl('rgba(164, 138, 36, 0.58)', 0.065);
      // Center sumac/paprika + parsley dot
      ctx.fillStyle = '#a82a20';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      scatterHerbs(10, 0.35, '#3b8c3b', 0.85);
      break;
    }

    case 'greens-pickles': {
      fillBase('#f4f2eb', '#dfe2da');
      // Fresh green rocca leaves
      for (let i = 0; i < 16; i++) {
        const d = Math.sqrt(rng()) * r * 0.64;
        const a = rng() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle = rng() > 0.4 ? spec.primaryColor : '#4ca346';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.22, r * 0.095, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Pickled magenta turnip slices & yellow peppers
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const d = r * (0.28 + rng() * 0.3);
        ctx.fillStyle = i % 2 === 0 ? spec.secondaryColor : spec.accentColor;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp red onion ring
      ctx.strokeStyle = '#91295c';
      ctx.lineWidth = r * 0.055;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
}

/**
 * Fallback clean circular dashed/tinted plate when an item has neither `image` nor `visual`.
 */
export function createPlaceholderPlateCanvas(slot: DishSlot, size = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const outerR = size * 0.455;
  const vessel: DishVessel = slot === 'hero' ? 'steel-bowl' : slot === 'outerRight' ? 'cup' : 'ceramic-plate';
  const rimThickness = slot === 'hero' ? size * 0.048 : size * 0.042;
  const innerR = outerR - rimThickness;

  drawVesselFrame(ctx, cx, cy, outerR, innerR, vessel);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const fillGrad = ctx.createRadialGradient(cx - innerR * 0.2, cy - innerR * 0.2, innerR * 0.05, cx, cy, innerR);
  fillGrad.addColorStop(0, 'rgba(30, 58, 40, 0.92)');
  fillGrad.addColorStop(1, 'rgba(16, 36, 24, 0.96)');
  ctx.fillStyle = fillGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.76, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(247, 201, 41, 0.56)';
  ctx.lineWidth = Math.max(3, size * 0.0085);
  ctx.setLineDash([size * 0.032, size * 0.024]);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

/**
 * Generates a complete procedural top-down dish plate canvas from MenuItem config.
 */
export function createDishPlateCanvas(item: MenuItem, size = 512): HTMLCanvasElement {
  if (!item.visual) {
    return createPlaceholderPlateCanvas(item.slot, size);
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const vessel = item.visual.vessel;
  const outerR = vessel === 'cup' ? size * 0.415 : size * 0.458;
  const rimThickness =
    vessel === 'steel-bowl'
      ? size * 0.048
      : vessel === 'ceramic-plate'
        ? size * 0.058
        : vessel === 'glass-cup'
          ? size * 0.036
          : size * 0.044;
  const innerR = outerR - rimThickness;

  // 1. Vessel rim
  drawVesselFrame(ctx, cx, cy, outerR, innerR, vessel);

  // 2. Clipped culinary dish interior
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  paintCulinaryInterior(ctx, cx, cy, innerR, item.visual);

  // Soft overhead lighting highlight + inner vessel shadow for realistic depth
  const sheen = ctx.createRadialGradient(
    cx - innerR * 0.34,
    cy - innerR * 0.34,
    innerR * 0.04,
    cx,
    cy,
    innerR * 1.05
  );
  sheen.addColorStop(0.0, 'rgba(255, 250, 234, 0.16)');
  sheen.addColorStop(0.55, 'rgba(255, 250, 234, 0.0)');
  sheen.addColorStop(0.84, 'rgba(12, 16, 12, 0.16)');
  sheen.addColorStop(1.0, 'rgba(8, 12, 8, 0.38)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  ctx.restore();
  return canvas;
}

/**
 * Composes an external dish image URL cleanly into a circular vessel frame.
 */
export function createImagePlateCanvas(
  img: HTMLImageElement,
  slot: DishSlot,
  vessel: DishVessel | undefined,
  size = 512
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const resolvedVessel: DishVessel =
    vessel || (slot === 'hero' ? 'steel-bowl' : slot === 'outerRight' ? 'cup' : 'ceramic-plate');
  const outerR = resolvedVessel === 'cup' ? size * 0.415 : size * 0.458;
  const rimThickness = resolvedVessel === 'steel-bowl' ? size * 0.046 : size * 0.038;
  const innerR = outerR - rimThickness;

  drawVesselFrame(ctx, cx, cy, outerR, innerR, resolvedVessel);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const iw = img.naturalWidth || img.width || size;
  const ih = img.naturalHeight || img.height || size;
  const scale = Math.max((innerR * 2) / iw, (innerR * 2) / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, cx - dw * 0.5, cy - dh * 0.5, dw, dh);

  const innerVignette = ctx.createRadialGradient(cx, cy, innerR * 0.72, cx, cy, innerR);
  innerVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  innerVignette.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
  ctx.fillStyle = innerVignette;
  ctx.fillRect(0, 0, size, size);

  ctx.restore();
  return canvas;
}

/**
 * Soft Gaussian-like ambient drop shadow texture underneath flatbread & plates.
 */
export function createShadowCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const grad = ctx.createRadialGradient(c, c, size * 0.14, c, c, size * 0.5);
  grad.addColorStop(0.0, 'rgba(6, 20, 11, 0.56)');
  grad.addColorStop(0.42, 'rgba(6, 20, 11, 0.36)');
  grad.addColorStop(0.72, 'rgba(6, 20, 11, 0.12)');
  grad.addColorStop(1.0, 'rgba(6, 20, 11, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Tight physical contact occlusion shadow directly hugging the base of each bowl,
 * plate, and flatbread where it meets the tablecloth.
 */
export function createContactShadowCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const grad = ctx.createRadialGradient(c, c, size * 0.28, c, c, size * 0.5);
  grad.addColorStop(0.0, 'rgba(4, 14, 8, 0.72)');
  grad.addColorStop(0.72, 'rgba(4, 14, 8, 0.62)');
  grad.addColorStop(0.88, 'rgba(4, 14, 8, 0.24)');
  grad.addColorStop(1.0, 'rgba(4, 14, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}
