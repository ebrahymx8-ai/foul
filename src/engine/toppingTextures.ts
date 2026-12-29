/**
 * ============================================================================
 *  PHOTOREALISTIC TOPPING & LIGHTING BLEND PROFILES
 *  Zero cartoon shapes, zero neon rings, zero hard-edged spirals or stickers.
 *  Every ToppingEffectId combines:
 *   1. Real-time GLSL optical surface grading & photo-bump specular gloss
 *      computed directly from the underlying dish photograph's luminance texture.
 *   2. Softly feathered, blurred organic glaze/garnish canvas blends that merge
 *      naturally into the real food and rotate 1:1 with the plate.
 * ============================================================================
 */

import type { ToppingEffectId } from '../data/menuConfig';

export interface ToppingOpticalProfile {
  /** Photo-bump wet liquid specular sheen (0..1) */
  oilGloss: number;
  /** RGB tint for specular oil/ghee/honey/chili glaze reflection */
  oilTint: [number, number, number];
  /** Warm amber/golden culinary shift inside inner bowl (0..1) */
  warmth: number;
  /** Subtle contrast / color saturation depth boost (0..1) */
  richness: number;
  /** Gentle roasted/charcoal warm-darkening for smoked dishes (0..1) */
  smokeDarken: number;
}

export interface ToppingMetadata {
  canvas: HTMLCanvasElement | null;
  optical: ToppingOpticalProfile;
  hasSmoke: boolean;
  smokeStyle: 'charcoal' | 'steam';
  smokeStrength: number;
}

export const NEUTRAL_OPTICAL: ToppingOpticalProfile = {
  oilGloss: 0,
  oilTint: [1.0, 0.92, 0.65],
  warmth: 0,
  richness: 0,
  smokeDarken: 0,
};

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

/**
 * Draws an organic soft-feathered translucent glaze pool (no hard borders).
 */
function drawSoftPool(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  c0: string,
  c1: string,
  blurPx = 8
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.filter = `blur(${blurPx}px)`;
  const maxR = Math.max(rx, ry);
  const g = ctx.createRadialGradient(-rx * 0.16, -ry * 0.16, maxR * 0.06, 0, 0, maxR);
  g.addColorStop(0.0, c0);
  g.addColorStop(0.55, c1);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws thin, broken, naturally hand-drizzled translucent oil/honey/tahini streaks
 * with soft optical feathering (never geometric spirals).
 */
function drawOrganicDrizzleStreaks(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rng: () => number,
  opts: {
    count: number;
    color: string;
    specColor: string;
    minWidth: number;
    maxWidth: number;
    blurPx: number;
  }
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.filter = `blur(${opts.blurPx}px)`;

  for (let i = 0; i < opts.count; i++) {
    const startA = rng() * Math.PI * 2;
    const sweep = (0.45 + rng() * 0.85) * (rng() > 0.5 ? 1 : -1);
    const r0 = r * (0.12 + rng() * 0.42);
    const r1 = r * (0.28 + rng() * 0.44);
    const w = opts.minWidth + rng() * (opts.maxWidth - opts.minWidth);

    const trace = (ox: number, oy: number) => {
      ctx.beginPath();
      const steps = 18;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = startA + sweep * t;
        const rad = r0 + (r1 - r0) * t + Math.sin(t * Math.PI * 2 + i) * r * 0.04;
        const x = cx + Math.cos(a) * rad + ox;
        const y = cy + Math.sin(a) * rad + oy;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };

    trace(0, 0);
    ctx.strokeStyle = opts.color;
    ctx.lineWidth = w;
    ctx.stroke();

    trace(-1.5, -1.5);
    ctx.strokeStyle = opts.specColor;
    ctx.lineWidth = Math.max(1.2, w * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Scatters fine, soft, natural culinary micro-crumb / spice / crushed-nut texture
 * (1–4px irregular natural flecks with soft shadow, zero cartoon shapes).
 */
function scatterFineNaturalGarnish(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rng: () => number,
  opts: {
    count: number;
    colors: string[];
    minRad: number;
    maxRad: number;
    spreadMin?: number;
    spreadMax?: number;
    alpha?: number;
  }
): void {
  const sMin = opts.spreadMin ?? 0.05;
  const sMax = opts.spreadMax ?? 0.72;
  const alpha = opts.alpha ?? 0.72;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = 'blur(0.7px)';

  for (let i = 0; i < opts.count; i++) {
    const a = rng() * Math.PI * 2;
    const d = r * (sMin + Math.pow(rng(), 0.7) * (sMax - sMin));
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const rx = opts.minRad + rng() * (opts.maxRad - opts.minRad);
    const ry = rx * (0.48 + rng() * 0.45);
    const rot = rng() * Math.PI;
    const col = opts.colors[Math.floor(rng() * opts.colors.length)];

    // Subtle ground contact shadow
    ctx.fillStyle = 'rgba(26, 14, 6, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x + 1.2, y + 1.4, rx * 1.05, ry * 1.05, rot, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Applies a soft radial fade to the canvas alpha so nothing can ever create
 * a visible circular boundary or rim seam inside the dish.
 */
function applySoftRadialFeather(ctx: CanvasRenderingContext2D, size: number, innerFrac: number, outerFrac: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const c = size * 0.5;
  const g = ctx.createRadialGradient(c, c, c * innerFrac, c, c, c * outerFrac);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.92)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

/**
 * Returns the photorealistic optical + organic blend profile for a ToppingEffectId.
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
  const r = size * 0.34; // Well inside inner bowl/plate food area

  let optical: ToppingOpticalProfile = { ...NEUTRAL_OPTICAL };
  let hasSmoke = false;
  let smokeStyle: 'charcoal' | 'steam' = 'charcoal';
  let smokeStrength = 0;
  let useCanvas = true;

  switch (effectId) {
    case 'olive-oil': {
      // Subtle golden-amber extra-virgin olive oil sheen + thin organic drizzle streaks
      optical = {
        oilGloss: 0.92,
        oilTint: [0.96, 0.87, 0.36],
        warmth: 0.14,
        richness: 0.1,
        smokeDarken: 0,
      };
      const rng = createRng(901);
      drawSoftPool(
        ctx,
        cx - r * 0.08,
        cy + r * 0.05,
        r * 0.58,
        r * 0.46,
        -0.35,
        'rgba(182, 166, 36, 0.24)',
        'rgba(156, 148, 28, 0.10)',
        10
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 6,
        color: 'rgba(196, 180, 46, 0.26)',
        specColor: 'rgba(255, 250, 212, 0.34)',
        minWidth: 4,
        maxWidth: 9,
        blurPx: 3.5,
      });
      // Soft top-left overhead specular oil kiss
      drawSoftPool(
        ctx,
        cx - r * 0.24,
        cy - r * 0.22,
        r * 0.26,
        r * 0.14,
        -0.65,
        'rgba(255, 252, 224, 0.26)',
        'rgba(255, 246, 194, 0.06)',
        7
      );
      break;
    }

    case 'ghee': {
      // Warm amber melted baladi ghee puddle with soft edge feathering & subtle specular gloss
      optical = {
        oilGloss: 1.0,
        oilTint: [1.0, 0.80, 0.30],
        warmth: 0.28,
        richness: 0.14,
        smokeDarken: 0,
      };
      const rng = createRng(902);
      drawSoftPool(
        ctx,
        cx,
        cy + r * 0.02,
        r * 0.64,
        r * 0.54,
        0.2,
        'rgba(224, 152, 18, 0.36)',
        'rgba(198, 124, 12, 0.14)',
        12
      );
      drawSoftPool(
        ctx,
        cx - r * 0.18,
        cy - r * 0.14,
        r * 0.32,
        r * 0.22,
        -0.5,
        'rgba(255, 228, 128, 0.30)',
        'rgba(240, 178, 42, 0.08)',
        9
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 4,
        color: 'rgba(232, 164, 24, 0.24)',
        specColor: 'rgba(255, 248, 206, 0.34)',
        minWidth: 5,
        maxWidth: 11,
        blurPx: 4.5,
      });
      break;
    }

    case 'tahini-ghee': {
      // Warm melted ghee sheen + soft feathered creamy tahini wisps
      optical = {
        oilGloss: 0.84,
        oilTint: [1.0, 0.84, 0.38],
        warmth: 0.20,
        richness: 0.10,
        smokeDarken: 0,
      };
      const rng = createRng(903);
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.60,
        r * 0.52,
        0.15,
        'rgba(220, 150, 22, 0.28)',
        'rgba(196, 124, 14, 0.10)',
        11
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 5,
        color: 'rgba(242, 228, 198, 0.44)',
        specColor: 'rgba(255, 252, 240, 0.42)',
        minWidth: 6,
        maxWidth: 13,
        blurPx: 3.2,
      });
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 28,
        colors: ['#8c1e24', '#a62a28'],
        minRad: 1.2,
        maxRad: 2.3,
        spreadMin: 0.02,
        spreadMax: 0.42,
        alpha: 0.55,
      });
      break;
    }

    case 'smoked': {
      // Gentle warm-dark roasted tint + light natural rising charcoal smoke wisps
      optical = {
        oilGloss: 0.46,
        oilTint: [0.96, 0.72, 0.38],
        warmth: 0.20,
        richness: 0.16,
        smokeDarken: 0.18,
      };
      hasSmoke = true;
      smokeStyle = 'charcoal';
      smokeStrength = 0.85;
      const rng = createRng(904);
      // Very subtle feathered smoky amber warmth in center (zero dark edge rings)
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.68,
        r * 0.62,
        0.3,
        'rgba(128, 62, 16, 0.20)',
        'rgba(66, 32, 10, 0.08)',
        16
      );
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 22,
        colors: ['rgba(44, 22, 10, 0.7)', 'rgba(92, 36, 14, 0.65)'],
        minRad: 1.0,
        maxRad: 2.0,
        spreadMin: 0.04,
        spreadMax: 0.58,
        alpha: 0.42,
      });
      break;
    }

    case 'masoub-fakher': {
      // Subtle richer cream luminance + golden honey sheen + fine natural toasted almond/date crumb
      optical = {
        oilGloss: 0.68,
        oilTint: [1.0, 0.83, 0.38],
        warmth: 0.16,
        richness: 0.14,
        smokeDarken: 0,
      };
      const rng = createRng(905);
      // Soft creamy glow in center (blends smoothly with existing qishta)
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.48,
        r * 0.44,
        -0.2,
        'rgba(255, 250, 236, 0.34)',
        'rgba(248, 236, 206, 0.12)',
        11
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 5,
        color: 'rgba(214, 134, 14, 0.32)',
        specColor: 'rgba(255, 238, 166, 0.42)',
        minWidth: 4,
        maxWidth: 8,
        blurPx: 3.0,
      });
      // Fine natural crushed toasted almond & dark date crumb flecks
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 34,
        colors: ['#e8d1a4', '#c9a468', '#5e2e12', '#47210b'],
        minRad: 1.6,
        maxRad: 3.6,
        spreadMin: 0.14,
        spreadMax: 0.68,
        alpha: 0.66,
      });
      break;
    }

    case 'masoub-deluxe': {
      // Lush golden honey gloss + rich cream depth + fine crushed pistachio & toasted nut dusting
      optical = {
        oilGloss: 0.84,
        oilTint: [1.0, 0.82, 0.34],
        warmth: 0.22,
        richness: 0.18,
        smokeDarken: 0,
      };
      const rng = createRng(906);
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.56,
        r * 0.52,
        0.1,
        'rgba(255, 250, 234, 0.38)',
        'rgba(246, 224, 174, 0.14)',
        12
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 6,
        color: 'rgba(222, 136, 12, 0.36)',
        specColor: 'rgba(255, 242, 174, 0.46)',
        minWidth: 4,
        maxWidth: 8.5,
        blurPx: 3.0,
      });
      // Fine natural crushed green pistachio, toasted nut & golden cheddar micro-dusting
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 52,
        colors: ['#6b9436', '#8ab348', '#d9a44c', '#e8cfa0', '#4f2810'],
        minRad: 1.4,
        maxRad: 3.4,
        spreadMin: 0.08,
        spreadMax: 0.72,
        alpha: 0.70,
      });
      break;
    }

    case 'melted-cheese':
    case 'extra-cheese': {
      const isDouble = effectId === 'extra-cheese';
      optical = {
        oilGloss: isDouble ? 0.78 : 0.62,
        oilTint: [1.0, 0.91, 0.58],
        warmth: isDouble ? 0.18 : 0.12,
        richness: isDouble ? 0.14 : 0.08,
        smokeDarken: 0,
      };
      const rng = createRng(isDouble ? 908 : 907);
      // Soft organically melted cream-cheese / cheddar pools blended seamlessly over hot food
      const poolCount = isDouble ? 5 : 3;
      for (let i = 0; i < poolCount; i++) {
        const a = (i / poolCount) * Math.PI * 2 + 0.4;
        const d = r * (i === 0 ? 0.08 : 0.28 + rng() * 0.18);
        drawSoftPool(
          ctx,
          cx + Math.cos(a) * d,
          cy + Math.sin(a) * d,
          r * (0.28 + rng() * 0.16),
          r * (0.20 + rng() * 0.14),
          rng() * Math.PI,
          isDouble ? 'rgba(255, 244, 198, 0.46)' : 'rgba(255, 246, 212, 0.36)',
          'rgba(246, 212, 118, 0.16)',
          9
        );
      }
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: isDouble ? 5 : 3,
        color: 'rgba(255, 246, 210, 0.36)',
        specColor: 'rgba(255, 255, 245, 0.42)',
        minWidth: 7,
        maxWidth: 14,
        blurPx: 4.5,
      });
      break;
    }

    case 'spicy-chili': {
      // Warm fiery chili-oil glaze & fine crushed red chili flakes (zero circular stickers)
      optical = {
        oilGloss: 0.78,
        oilTint: [1.0, 0.44, 0.18],
        warmth: 0.24,
        richness: 0.18,
        smokeDarken: 0.04,
      };
      const rng = createRng(909);
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.56,
        r * 0.48,
        0.4,
        'rgba(196, 44, 16, 0.22)',
        'rgba(164, 28, 10, 0.08)',
        11
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 4,
        color: 'rgba(202, 42, 16, 0.24)',
        specColor: 'rgba(255, 192, 140, 0.30)',
        minWidth: 4,
        maxWidth: 8,
        blurPx: 3.5,
      });
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 42,
        colors: ['#a81a0e', '#c92a14', '#d97a26', '#2e7029'],
        minRad: 1.2,
        maxRad: 2.6,
        spreadMin: 0.06,
        spreadMax: 0.68,
        alpha: 0.64,
      });
      break;
    }

    case 'honey-qishta': {
      optical = {
        oilGloss: 0.76,
        oilTint: [1.0, 0.84, 0.36],
        warmth: 0.18,
        richness: 0.12,
        smokeDarken: 0,
      };
      const rng = createRng(910);
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.42,
        r * 0.38,
        0,
        'rgba(255, 250, 236, 0.32)',
        'rgba(246, 228, 190, 0.10)',
        10
      );
      drawOrganicDrizzleStreaks(ctx, cx, cy, r, rng, {
        count: 5,
        color: 'rgba(222, 140, 14, 0.32)',
        specColor: 'rgba(255, 242, 174, 0.44)',
        minWidth: 4,
        maxWidth: 8,
        blurPx: 3.2,
      });
      break;
    }

    case 'sesame-ghee': {
      optical = {
        oilGloss: 0.72,
        oilTint: [1.0, 0.84, 0.38],
        warmth: 0.22,
        richness: 0.12,
        smokeDarken: 0,
      };
      const rng = createRng(911);
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.64,
        r * 0.60,
        0.2,
        'rgba(232, 168, 34, 0.22)',
        'rgba(206, 138, 22, 0.08)',
        12
      );
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 46,
        colors: ['#f4dfae', '#e2c27e', '#1f1914'],
        minRad: 1.2,
        maxRad: 2.3,
        spreadMin: 0.05,
        spreadMax: 0.68,
        alpha: 0.68,
      });
      break;
    }

    case 'pot-upgrade': {
      // Pure warm tea/coffee radiance + airy rising steam wisps (no painted circles/strokes)
      optical = {
        oilGloss: 0.35,
        oilTint: [1.0, 0.90, 0.62],
        warmth: 0.14,
        richness: 0.12,
        smokeDarken: 0,
      };
      hasSmoke = true;
      smokeStyle = 'steam';
      smokeStrength = 0.62;
      useCanvas = false;
      break;
    }

    case 'citrus-gloss': {
      // Pure chilled citrus vibrancy & overhead specular reflection (zero solid specks)
      optical = {
        oilGloss: 0.72,
        oilTint: [1.0, 0.90, 0.45],
        warmth: 0.14,
        richness: 0.18,
        smokeDarken: 0,
      };
      useCanvas = false;
      break;
    }

    case 'savory-filling':
    case 'tuna-egg':
    case 'extra-portion': {
      const rng = createRng(
        effectId === 'savory-filling' ? 913 : effectId === 'tuna-egg' ? 914 : 915
      );
      optical = {
        oilGloss: 0.56,
        oilTint: [1.0, 0.88, 0.48],
        warmth: 0.12,
        richness: 0.14,
        smokeDarken: 0,
      };
      drawSoftPool(
        ctx,
        cx,
        cy,
        r * 0.54,
        r * 0.48,
        -0.25,
        'rgba(232, 188, 62, 0.16)',
        'rgba(204, 158, 38, 0.06)',
        11
      );
      scatterFineNaturalGarnish(ctx, cx, cy, r, rng, {
        count: 26,
        colors:
          effectId === 'extra-portion'
            ? ['#598c32', '#c8a632', '#a82c1e']
            : ['#3b7d34', '#559642', '#b83420'],
        minRad: 1.2,
        maxRad: 2.5,
        spreadMin: 0.08,
        spreadMax: 0.62,
        alpha: 0.54,
      });
      break;
    }
  }

  if (useCanvas) {
    applySoftRadialFeather(ctx, size, 0.42, 0.72);
  }

  const meta: ToppingMetadata = {
    canvas: useCanvas ? canvas : null,
    optical,
    hasSmoke,
    smokeStyle,
    smokeStrength,
  };
  toppingCache.set(effectId, meta);
  return meta;
}
