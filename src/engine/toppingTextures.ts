/**
 * ============================================================================
 *  DATA-DRIVEN LIVE TOPPING / ADD-ON OVERLAY TEXTURES (512x512 Transparent)
 *  Generates realistic, glossy, rim-masked culinary overlays for every
 *  ToppingEffectId defined in src/data/menuConfig.ts.
 *  Strictly masked within the inner plate/bowl radius so overlays rotate
 *  seamlessly with the dish without ever spilling over the vessel rim.
 * ============================================================================
 */

import type { ToppingEffectId } from '../data/menuConfig';

export interface ToppingMetadata {
  canvas: HTMLCanvasElement;
  hasSmoke: boolean;
  smokeStyle: 'charcoal' | 'steam';
  /** Inner clip radius fraction used during generation */
  rimScale: number;
}

const toppingCache = new Map<ToppingEffectId, ToppingMetadata>();

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws a glossy liquid swirl ribbon with dark depth edge + bright specular highlight */
function drawGlossyRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  opts: {
    turns: number;
    startR: number;
    endR: number;
    phase: number;
    width: number;
    baseColor: string;
    highlightColor: string;
    shadowColor: string;
  }
): void {
  const trace = (ox: number, oy: number) => {
    ctx.beginPath();
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = opts.phase + t * Math.PI * 2 * opts.turns;
      const rad = r * (opts.startR + (opts.endR - opts.startR) * t);
      const wob = Math.sin(t * 14) * r * 0.018;
      const x = cx + Math.cos(a) * (rad + wob) + ox;
      const y = cy + Math.sin(a) * (rad + wob) + oy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft contact depth shadow
  trace(r * 0.01, r * 0.014);
  ctx.strokeStyle = opts.shadowColor;
  ctx.lineWidth = opts.width * 1.15;
  ctx.stroke();

  // Main glossy liquid body
  trace(0, 0);
  ctx.strokeStyle = opts.baseColor;
  ctx.lineWidth = opts.width;
  ctx.stroke();

  // Specular top-left highlight thread
  trace(-r * 0.008, -r * 0.008);
  ctx.strokeStyle = opts.highlightColor;
  ctx.lineWidth = opts.width * 0.34;
  ctx.stroke();
  ctx.restore();
}

/** Draws an organic translucent liquid puddle (olive oil or melted ghee) */
function drawLiquidPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  innerColor: string,
  midColor: string,
  outerColor: string,
  specAlpha = 0.62
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.beginPath();
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wob = 1 + 0.14 * Math.sin(a * 3 + 0.7) + 0.08 * Math.cos(a * 5 - 1.2);
    const x = Math.cos(a) * rx * wob;
    const y = Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, rx * 0.08, 0, 0, Math.max(rx, ry) * 1.15);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.58, midColor);
  grad.addColorStop(1.0, outerColor);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp glossy specular reflection crescent (overhead lamp from top-left)
  ctx.fillStyle = `rgba(255, 254, 232, ${specAlpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.28, -ry * 0.28, rx * 0.26, ry * 0.11, -0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(255, 255, 245, ${(specAlpha * 0.7).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(-rx * 0.42, -ry * 0.12, Math.min(rx, ry) * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Draws a curved roasted golden cashew nut */
function drawCashew(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft shadow
  ctx.strokeStyle = 'rgba(42, 22, 6, 0.36)';
  ctx.lineWidth = scale * 0.44;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(scale * 0.08, scale * 0.1, scale * 0.52, -Math.PI * 0.72, Math.PI * 0.32);
  ctx.stroke();

  // Golden roasted cashew body
  const g = ctx.createLinearGradient(-scale * 0.5, -scale * 0.5, scale * 0.5, scale * 0.5);
  g.addColorStop(0, '#f8e0a8');
  g.addColorStop(0.55, '#dfa753');
  g.addColorStop(1, '#a8651f');
  ctx.strokeStyle = g;
  ctx.lineWidth = scale * 0.38;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.52, -Math.PI * 0.72, Math.PI * 0.32);
  ctx.stroke();

  // Roasted specular ridge
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.58)';
  ctx.lineWidth = scale * 0.11;
  ctx.beginPath();
  ctx.arc(-scale * 0.04, -scale * 0.04, scale * 0.52, -Math.PI * 0.62, -Math.PI * 0.05);
  ctx.stroke();
  ctx.restore();
}

/** Draws a sliced fresh chili ring (red or green) with seeds */
function drawChiliRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rad: number,
  isRed: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(30, 12, 6, 0.32)';
  ctx.beginPath();
  ctx.arc(rad * 0.12, rad * 0.15, rad * 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Outer flesh ring
  ctx.fillStyle = isRed ? '#cc1f14' : '#2d8a34';
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();

  // Inner pale pith
  ctx.fillStyle = isRed ? '#f7b29c' : '#cde6b8';
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Tiny chili seeds
  ctx.fillStyle = '#f5da78';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad * 0.28, Math.sin(a) * rad * 0.28, rad * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Generates (and caches) a 512x512 transparent topping overlay canvas for a ToppingEffectId.
 */
export function getToppingOverlay(effectId: ToppingEffectId): ToppingMetadata | null {
  if (effectId === 'none') return null;
  const cached = toppingCache.get(effectId);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const clipR = size * 0.375; // Strictly inside bowl/plate inner rim!

  let hasSmoke = false;
  let smokeStyle: 'charcoal' | 'steam' = 'charcoal';

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, clipR, 0, Math.PI * 2);
  ctx.clip();

  switch (effectId) {
    case 'olive-oil': {
      const rng = createRng(701);
      // Golden-green glossy extra-virgin olive oil puddles
      drawLiquidPool(
        ctx,
        cx - clipR * 0.08,
        cy + clipR * 0.04,
        clipR * 0.58,
        clipR * 0.50,
        -0.3,
        'rgba(186, 194, 34, 0.58)',
        'rgba(146, 166, 20, 0.42)',
        'rgba(116, 142, 14, 0.0)',
        0.65
      );
      drawLiquidPool(
        ctx,
        cx + clipR * 0.26,
        cy - clipR * 0.22,
        clipR * 0.32,
        clipR * 0.26,
        0.6,
        'rgba(202, 206, 44, 0.52)',
        'rgba(156, 174, 24, 0.34)',
        'rgba(120, 144, 16, 0.0)',
        0.58
      );
      // Delicate hand-poured golden-green olive oil ribbon swirl
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 1.75,
        startR: 0.12,
        endR: 0.78,
        phase: 0.4,
        width: clipR * 0.12,
        baseColor: 'rgba(182, 192, 32, 0.72)',
        highlightColor: 'rgba(252, 255, 196, 0.78)',
        shadowColor: 'rgba(72, 86, 8, 0.26)',
      });
      // Sparkling droplets around the rim
      for (let i = 0; i < 18; i++) {
        const a = rng() * Math.PI * 2;
        const d = clipR * (0.28 + rng() * 0.58);
        const dr = clipR * (0.028 + rng() * 0.036);
        drawLiquidPool(
          ctx,
          cx + Math.cos(a) * d,
          cy + Math.sin(a) * d,
          dr,
          dr * 0.85,
          rng() * Math.PI,
          'rgba(218, 218, 60, 0.74)',
          'rgba(164, 178, 24, 0.48)',
          'rgba(130, 150, 16, 0.0)',
          0.75
        );
      }
      break;
    }

    case 'ghee': {
      const rng = createRng(702);
      // Rich warm amber melted baladi ghee center pool with luminous golden gloss
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.66,
        clipR * 0.60,
        0.25,
        'rgba(255, 206, 48, 0.72)',
        'rgba(226, 152, 14, 0.54)',
        'rgba(196, 114, 6, 0.0)',
        0.78
      );
      drawLiquidPool(
        ctx,
        cx - clipR * 0.22,
        cy - clipR * 0.14,
        clipR * 0.34,
        clipR * 0.28,
        -0.4,
        'rgba(255, 224, 96, 0.68)',
        'rgba(235, 168, 24, 0.42)',
        'rgba(205, 128, 12, 0.0)',
        0.72
      );
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 1.45,
        startR: 0.08,
        endR: 0.70,
        phase: 1.1,
        width: clipR * 0.13,
        baseColor: 'rgba(244, 182, 26, 0.66)',
        highlightColor: 'rgba(255, 250, 202, 0.85)',
        shadowColor: 'rgba(138, 72, 4, 0.24)',
      });
      // Warm melted butter droplets
      for (let i = 0; i < 14; i++) {
        const a = rng() * Math.PI * 2;
        const d = clipR * (0.42 + rng() * 0.42);
        const dr = clipR * (0.026 + rng() * 0.032);
        drawLiquidPool(
          ctx,
          cx + Math.cos(a) * d,
          cy + Math.sin(a) * d,
          dr,
          dr * 0.9,
          rng() * Math.PI,
          'rgba(255, 224, 92, 0.78)',
          'rgba(228, 158, 18, 0.46)',
          'rgba(196, 120, 8, 0.0)',
          0.7
        );
      }
      break;
    }

    case 'tahini-ghee': {
      // Warm golden melted ghee base pool + silky ivory tahini spiral ribbon on top
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.64,
        clipR * 0.58,
        0.2,
        'rgba(252, 198, 42, 0.64)',
        'rgba(224, 150, 14, 0.44)',
        'rgba(190, 110, 6, 0.0)',
        0.68
      );
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 2.1,
        startR: 0.08,
        endR: 0.74,
        phase: -0.5,
        width: clipR * 0.125,
        baseColor: 'rgba(246, 234, 206, 0.92)',
        highlightColor: 'rgba(255, 253, 246, 0.88)',
        shadowColor: 'rgba(92, 62, 24, 0.28)',
      });
      // Crimson sumac dusting pinch in center
      const rng = createRng(703);
      for (let i = 0; i < 42; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.42;
        ctx.fillStyle = `rgba(146, 24, 34, ${(0.55 + rng() * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * (0.009 + rng() * 0.011), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'smoked': {
      hasSmoke = true;
      smokeStyle = 'charcoal';
      const rng = createRng(704);
      // Warm smoky charcoal-infused oil glaze & subtle charred edge tint
      const smokeTint = ctx.createRadialGradient(cx, cy, clipR * 0.1, cx, cy, clipR);
      smokeTint.addColorStop(0.0, 'rgba(138, 66, 18, 0.28)');
      smokeTint.addColorStop(0.65, 'rgba(72, 34, 12, 0.22)');
      smokeTint.addColorStop(1.0, 'rgba(32, 16, 8, 0.36)');
      ctx.fillStyle = smokeTint;
      ctx.fillRect(0, 0, size, size);

      // Rich smoky amber infused ghee ring
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.56,
        clipR * 0.50,
        0.5,
        'rgba(224, 134, 24, 0.50)',
        'rgba(176, 84, 14, 0.34)',
        'rgba(110, 48, 8, 0.0)',
        0.56
      );
      // Tiny smoked spice / charred pepper flecks
      for (let i = 0; i < 48; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.78;
        ctx.fillStyle = rng() > 0.35 ? 'rgba(36, 18, 8, 0.65)' : 'rgba(178, 42, 18, 0.6)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * (0.008 + rng() * 0.013), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'masoub-fakher': {
      const rng = createRng(705);
      // Lush extra snowy-white clotted cream (قشطة) swirl crown
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 2.15,
        startR: 0.06,
        endR: 0.64,
        phase: 0.2,
        width: clipR * 0.17,
        baseColor: 'rgba(255, 251, 240, 0.94)',
        highlightColor: 'rgba(255, 255, 255, 0.95)',
        shadowColor: 'rgba(118, 82, 34, 0.32)',
      });
      // Glossy golden honey drizzle ribbons over cream
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 1.85,
        startR: 0.10,
        endR: 0.76,
        phase: 1.4,
        width: clipR * 0.075,
        baseColor: 'rgba(224, 142, 12, 0.88)',
        highlightColor: 'rgba(255, 238, 154, 0.9)',
        shadowColor: 'rgba(112, 54, 4, 0.28)',
      });
      // Dark glossy diced dates (تمر)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + (rng() - 0.5) * 0.25;
        const d = clipR * (0.34 + rng() * 0.42);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = 'rgba(30, 12, 4, 0.35)';
        ctx.beginPath();
        ctx.roundRect(-clipR * 0.055 + 2, -clipR * 0.036 + 2, clipR * 0.11, clipR * 0.072, clipR * 0.025);
        ctx.fill();
        ctx.fillStyle = '#4e240d';
        ctx.beginPath();
        ctx.roundRect(-clipR * 0.055, -clipR * 0.036, clipR * 0.11, clipR * 0.072, clipR * 0.025);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 210, 150, 0.28)';
        ctx.fillRect(-clipR * 0.032, -clipR * 0.022, clipR * 0.055, clipR * 0.016);
        ctx.restore();
      }
      // Crisp toasted sliced almonds (لوز مبشور)
      for (let i = 0; i < 20; i++) {
        const a = rng() * Math.PI * 2;
        const d = clipR * (0.18 + rng() * 0.62);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.fillStyle = '#f5e4be';
        ctx.strokeStyle = '#9a622a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, clipR * 0.068, clipR * 0.032, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'masoub-deluxe': {
      const rng = createRng(706);
      // Generous rich white qishta base swirl
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 2.35,
        startR: 0.05,
        endR: 0.72,
        phase: 0.0,
        width: clipR * 0.18,
        baseColor: 'rgba(255, 252, 242, 0.94)',
        highlightColor: 'rgba(255, 255, 255, 0.96)',
        shadowColor: 'rgba(110, 74, 28, 0.34)',
      });
      // Finely grated golden cheddar strands across outer ring
      for (let i = 0; i < 65; i++) {
        const a = rng() * Math.PI * 2;
        const d = clipR * (0.28 + rng() * 0.56);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = rng() > 0.35 ? '#f5b82e' : '#ffd25a';
        ctx.fillRect(-clipR * 0.055, -clipR * 0.011, clipR * 0.11, clipR * 0.022);
        ctx.restore();
      }
      // Rich shimmering golden honey drizzle
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 2.1,
        startR: 0.08,
        endR: 0.78,
        phase: 1.9,
        width: clipR * 0.072,
        baseColor: 'rgba(226, 138, 10, 0.90)',
        highlightColor: 'rgba(255, 242, 166, 0.94)',
        shadowColor: 'rgba(116, 52, 4, 0.28)',
      });
      // Roasted whole golden cashews (كاجو محمص) arranged appetizingly
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.25;
        const d = clipR * (0.44 + (i % 2) * 0.16);
        drawCashew(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * 0.16, a + 0.8);
      }
      // Crushed bright green pistachios (فستق حلبي)
      for (let i = 0; i < 48; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.76;
        ctx.fillStyle = rng() > 0.4 ? '#6da632' : '#96c94b';
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(a) * d,
          cy + Math.sin(a) * d,
          clipR * (0.016 + rng() * 0.018),
          clipR * (0.011 + rng() * 0.012),
          rng() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      // Black nigella seeds finishing touch
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.56;
        ctx.fillStyle = '#1a1512';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * 0.012, clipR * 0.006, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'melted-cheese':
    case 'extra-cheese': {
      const isDouble = effectId === 'extra-cheese';
      const rng = createRng(isDouble ? 708 : 707);
      // Creamy melted white & golden cheddar ribbons draped across the hot dish
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: isDouble ? 2.4 : 1.75,
        startR: 0.06,
        endR: isDouble ? 0.78 : 0.68,
        phase: 0.5,
        width: clipR * (isDouble ? 0.19 : 0.145),
        baseColor: 'rgba(255, 246, 206, 0.90)',
        highlightColor: 'rgba(255, 255, 246, 0.92)',
        shadowColor: 'rgba(128, 86, 18, 0.28)',
      });
      if (isDouble) {
        drawGlossyRibbon(ctx, cx, cy, clipR, {
          turns: 1.65,
          startR: 0.12,
          endR: 0.72,
          phase: 2.3,
          width: clipR * 0.11,
          baseColor: 'rgba(248, 198, 58, 0.85)',
          highlightColor: 'rgba(255, 246, 184, 0.9)',
          shadowColor: 'rgba(146, 84, 8, 0.26)',
        });
      }
      // Subtle broiled golden cheese spots & micro parsley flecks
      for (let i = 0; i < (isDouble ? 26 : 16); i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.68;
        ctx.fillStyle = rng() > 0.35 ? 'rgba(218, 134, 24, 0.35)' : '#3c8e3a';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * (0.014 + rng() * 0.018), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'spicy-chili': {
      const rng = createRng(709);
      // Glistening fiery red chili oil drizzle & droplets
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 1.55,
        startR: 0.12,
        endR: 0.74,
        phase: 0.8,
        width: clipR * 0.09,
        baseColor: 'rgba(208, 34, 16, 0.72)',
        highlightColor: 'rgba(255, 192, 136, 0.76)',
        shadowColor: 'rgba(84, 8, 4, 0.28)',
      });
      // Sliced fresh red & green jalapeño chili rings
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + (rng() - 0.5) * 0.3;
        const d = clipR * (0.24 + rng() * 0.48);
        drawChiliRing(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * (0.068 + rng() * 0.022), i % 3 !== 0);
      }
      // Crushed red chili pepper flakes
      for (let i = 0; i < 40; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.76;
        ctx.fillStyle = rng() > 0.3 ? '#b5180c' : '#f2c14e';
        ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, clipR * 0.022, clipR * 0.014);
      }
      break;
    }

    case 'honey-qishta': {
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.42,
        clipR * 0.38,
        0.1,
        'rgba(255, 253, 245, 0.94)',
        'rgba(248, 238, 214, 0.84)',
        'rgba(240, 226, 196, 0.0)',
        0.75
      );
      drawGlossyRibbon(ctx, cx, cy, clipR, {
        turns: 2.0,
        startR: 0.08,
        endR: 0.76,
        phase: 0.9,
        width: clipR * 0.08,
        baseColor: 'rgba(232, 148, 12, 0.86)',
        highlightColor: 'rgba(255, 244, 174, 0.92)',
        shadowColor: 'rgba(126, 62, 4, 0.25)',
      });
      break;
    }

    case 'sesame-ghee': {
      const rng = createRng(711);
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.76,
        clipR * 0.72,
        0.3,
        'rgba(252, 202, 54, 0.44)',
        'rgba(226, 158, 24, 0.26)',
        'rgba(196, 120, 12, 0.0)',
        0.52
      );
      // Generous toasted sesame + nigella seeds
      for (let i = 0; i < 80; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * clipR * 0.76;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = i % 3 === 0 ? '#1b1612' : '#fae8be';
        ctx.beginPath();
        ctx.ellipse(0, 0, clipR * 0.024, clipR * 0.011, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'pot-upgrade': {
      hasSmoke = true;
      smokeStyle = 'steam';
      const rng = createRng(712);
      // Delicate saffron threads & warm golden cardamom foam sheen
      ctx.beginPath();
      ctx.arc(cx, cy, clipR * 0.54, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 242, 200, 0.44)';
      ctx.lineWidth = clipR * 0.06;
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + rng() * 0.4;
        const d = clipR * (0.08 + rng() * 0.24);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI);
        ctx.strokeStyle = '#c42414';
        ctx.lineWidth = clipR * 0.016;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-clipR * 0.06, -clipR * 0.015);
        ctx.quadraticCurveTo(0, clipR * 0.025, clipR * 0.06, -clipR * 0.01);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'savory-filling':
    case 'tuna-egg':
    case 'extra-portion': {
      const rng = createRng(effectId === 'savory-filling' ? 713 : effectId === 'tuna-egg' ? 714 : 715);
      // Glossy golden butter/citrus sheen + bright fresh chopped herb & chili-zest garnish ring
      drawLiquidPool(
        ctx,
        cx,
        cy,
        clipR * 0.58,
        clipR * 0.52,
        -0.2,
        effectId === 'extra-portion' ? 'rgba(255, 214, 72, 0.34)' : 'rgba(240, 198, 62, 0.42)',
        'rgba(210, 168, 36, 0.20)',
        'rgba(180, 140, 20, 0.0)',
        0.55
      );
      const herbCount = effectId === 'extra-portion' ? 22 : 34;
      for (let i = 0; i < herbCount; i++) {
        const a = rng() * Math.PI * 2;
        const d = clipR * (0.18 + rng() * 0.58);
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle =
          effectId === 'extra-portion'
            ? rng() > 0.5 ? '#ffe066' : '#58a832'
            : rng() > 0.25 ? '#3b943a' : '#d63a24';
        ctx.beginPath();
        ctx.ellipse(0, 0, clipR * (0.032 + rng() * 0.025), clipR * (0.016 + rng() * 0.014), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (effectId === 'tuna-egg') {
        // Creamy lemon-mayo / egg drizzle accent
        drawGlossyRibbon(ctx, cx, cy, clipR, {
          turns: 1.35,
          startR: 0.14,
          endR: 0.66,
          phase: 0.6,
          width: clipR * 0.07,
          baseColor: 'rgba(255, 248, 218, 0.78)',
          highlightColor: 'rgba(255, 255, 248, 0.85)',
          shadowColor: 'rgba(110, 82, 24, 0.22)',
        });
      }
      break;
    }
  }

  ctx.restore();

  const meta: ToppingMetadata = {
    canvas,
    hasSmoke,
    smokeStyle,
    rimScale: 1.0,
  };
  toppingCache.set(effectId, meta);
  return meta;
}
