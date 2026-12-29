/**
 * ============================================================================
 *  PURE WEBGL 1.0 PHOTOREALISTIC OVERHEAD "SUFRA" ENGINE
 *  - Hybrid photographic + procedural woven checkered tablecloth shader
 *  - Multi-layer contact occlusion + soft ambient drop shadows
 *  - Real-time photo-bump-mapped overhead liquid oil/ghee/honey specular sheen
 *    & natural culinary surface grading masked strictly to the inner bowl
 *  - Spring-eased interactive plate spin (tap-to-spin & variant switch kicks)
 *  - Soft feathered organic topping blends locked 1:1 to plate rotation
 *  - Delicate, airy GLSL rising charcoal smoke & steam wisps (مبخر / براد)
 * ============================================================================
 */

import type { DishSlot, ThemeColors, ToppingEffectId } from '../data/menuConfig';
import { createContactShadowCanvas, createFlatbreadCanvas, createShadowCanvas } from './textures';
import { getToppingOverlay, NEUTRAL_OPTICAL, type ToppingOpticalProfile } from './toppingTextures';

export interface PlateInputDef {
  id: string;
  slot: DishSlot;
  categoryId: string;
  introDelay: number;
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  radius: number;
}

export interface PlateLayoutPosition {
  x: number;
  y: number;
  radius: number;
  visible?: boolean;
}

export interface TableLayoutSpec {
  isMobile: boolean;
  baseCamZ: number;
  breadPos: { x: number; y: number };
  breadRadius: number;
  positions: Record<string, PlateLayoutPosition>;
}

interface SpringState {
  value: number;
  target: number;
  velocity: number;
  stiffness: number;
  damping: number;
}

interface ActiveToppingLayer {
  effectId: ToppingEffectId;
  hasCanvas: boolean;
  scale: SpringState;
  opacity: number;
  removing: boolean;
  hasSmoke: boolean;
  smokeStyle: 'charcoal' | 'steam';
  smokeStrength: number;
}

interface LiveOpticalState {
  oilGloss: number;
  oilTintR: number;
  oilTintG: number;
  oilTintB: number;
  warmth: number;
  richness: number;
  smokeDarken: number;
  target: ToppingOpticalProfile;
}

export interface ProjectedPlate {
  id: string;
  slot: DishSlot;
  categoryId: string;
  isHero: boolean;
  introDelay: number;
  tex: WebGLTexture | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  targetRadius: number;
  baseRotation: number;
  rotation: number;
  spin: SpringState;
  scale: SpringState;
  opacity: number;
  hover: SpringState;
  dim: number;
  blur: number;
  visibleInLayout: boolean;
  toppings: ActiveToppingLayer[];
  optical: LiveOpticalState;
  screenX: number;
  screenY: number;
  screenRadius: number;
  effectiveOpacity: number;
  renderZ: number;
  renderRadius: number;
}

// ----------------------------------------------------------------------------
// Minimal Column-Major Mat4 Utilities
// ----------------------------------------------------------------------------
function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array<ArrayBuffer> {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(
  ex: number, ey: number, ez: number,
  tx: number, ty: number, tz: number,
  ux: number, uy: number, uz: number
): Float32Array<ArrayBuffer> {
  let zx = ex - tx;
  let zy = ey - ty;
  let zz = ez - tz;
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = uy * zz - uz * zy;
  let xy = uz * zx - ux * zz;
  let xz = ux * zy - uy * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez),
    -(yx * ex + yy * ey + yz * ez),
    -(zx * ex + zy * ey + zz * ez),
    1,
  ]);
}

function mat4Multiply(a: Float32Array<ArrayBuffer>, b: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4 + 0];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function hexToRgbNorm(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6) return fallback;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return fallback;
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function createSpring(value: number, stiffness = 130, damping = 18): SpringState {
  return { value, target: value, velocity: 0, stiffness, damping };
}

function stepSpring(sp: SpringState, dt: number): number {
  const force = (sp.target - sp.value) * sp.stiffness;
  const drag = -sp.velocity * sp.damping;
  sp.velocity += (force + drag) * dt;
  sp.value += sp.velocity * dt;
  if (Math.abs(sp.target - sp.value) < 0.0001 && Math.abs(sp.velocity) < 0.0001) {
    sp.value = sp.target;
    sp.velocity = 0;
  }
  return sp.value;
}

function lerpExp(current: number, target: number, speed: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-speed * dt));
}

// ----------------------------------------------------------------------------
// GLSL Shaders
// ----------------------------------------------------------------------------
const CLOTH_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec2 uCenter;
  uniform vec2 uHalfSize;
  varying vec2 vWorldPos;

  void main() {
    vec2 worldXY = uCenter + aPos * uHalfSize;
    vWorldPos = worldXY;
    gl_Position = uViewProj * vec4(worldXY, 0.0, 1.0);
  }
`;

const CLOTH_FRAG = `
  precision highp float;
  varying vec2 vWorldPos;

  uniform sampler2D uClothTex;
  uniform float uClothTexMix;
  uniform vec3 uColorDark;
  uniform vec3 uColorMid;
  uniform vec3 uColorWhite;
  uniform float uTileScale;
  uniform float uDimAmount;
  uniform vec2 uFocusPos;
  uniform float uFocusRadius;
  uniform vec2 uCamCenter;

  float smoothStripe(float coord, float edgeSoft) {
    float f = fract(coord);
    float a = smoothstep(0.0, edgeSoft, f);
    float b = 1.0 - smoothstep(0.5 - edgeSoft, 0.5, f);
    return a * b;
  }

  float foldHeight(vec2 p) {
    float f1 = sin(p.x * 2.0 + p.y * 1.1 + 0.4) * 0.46;
    float f2 = sin(p.x * -1.4 + p.y * 2.45 - 0.9) * 0.34;
    float f3 = sin(p.x * 4.2 - p.y * 3.0 + 1.7) * 0.16;
    float f4 = sin(p.x * 0.85 - p.y * 0.65 + 2.4) * 0.24;
    return (f1 + f2 + f3 + f4) * 0.021;
  }

  vec3 proceduralGingham(vec2 uv) {
    float sx = smoothStripe(uv.x, 0.024);
    float sy = smoothStripe(uv.y, 0.024);

    float thinX = smoothstep(0.71, 0.735, fract(uv.x)) * (1.0 - smoothstep(0.765, 0.79, fract(uv.x)));
    float thinY = smoothstep(0.71, 0.735, fract(uv.y)) * (1.0 - smoothstep(0.765, 0.79, fract(uv.y)));

    vec3 col = mix(uColorWhite, uColorMid, sx);
    col = mix(col, mix(uColorMid, uColorDark, sx), sy);

    float accentLine = clamp((thinX + thinY) * 0.5, 0.0, 1.0);
    col = mix(col, uColorDark * 0.86, accentLine * 0.24);

    float threadX = sin(uv.x * 98.0) * 0.5 + 0.5;
    float threadY = sin(uv.y * 98.0) * 0.5 + 0.5;
    float twill = sin((uv.x + uv.y) * 130.0) * 0.5 + 0.5;
    float weave = mix(threadX, threadY, 0.5) * 0.55 + twill * 0.45;
    return col * (0.95 + weave * 0.08);
  }

  void main() {
    vec2 p = vWorldPos;
    float h = foldHeight(p);
    float eps = 0.026;
    float hx = foldHeight(p + vec2(eps, 0.0)) - h;
    float hy = foldHeight(p + vec2(0.0, eps)) - h;
    vec3 normal = normalize(vec3(-hx * 17.5, -hy * 17.5, 1.0));

    vec2 distorted = p + vec2(hx, hy) * 1.9;
    vec3 procCol = proceduralGingham(distorted * uTileScale);

    vec3 col = procCol;
    if (uClothTexMix > 0.001) {
      vec2 photoUv = distorted * (uTileScale * 0.24);
      vec3 photoCol = texture2D(uClothTex, photoUv).rgb;
      if (uDimAmount > 0.05) {
        float b = 0.0045 * uDimAmount;
        photoCol = (
          photoCol * 0.36 +
          texture2D(uClothTex, photoUv + vec2(b, 0.0)).rgb * 0.16 +
          texture2D(uClothTex, photoUv - vec2(b, 0.0)).rgb * 0.16 +
          texture2D(uClothTex, photoUv + vec2(0.0, b)).rgb * 0.16 +
          texture2D(uClothTex, photoUv - vec2(0.0, b)).rgb * 0.16
        );
      }
      col = mix(procCol, photoCol, uClothTexMix);
    }

    vec3 lightDir = normalize(vec3(-0.34, 0.38, 0.86));
    float ndl = clamp(dot(normal, lightDir), 0.0, 1.0);
    col *= (0.86 + ndl * 0.19);

    vec2 relCam = p - uCamCenter;
    float distFromCenter = length(relCam * vec2(0.56, 0.84));
    float vignette = 1.0 - smoothstep(0.42, 1.88, distFromCenter) * 0.38;
    col *= vignette;

    float warmGlow = exp(-distFromCenter * distFromCenter * 1.05) * 0.05;
    col += vec3(1.0, 0.95, 0.82) * warmGlow;

    if (uDimAmount > 0.001) {
      float dFocus = length(p - uFocusPos);
      float spot = 1.0 - smoothstep(uFocusRadius * 0.65, uFocusRadius * 2.45, dFocus);
      float dimFactor = mix(1.0, 0.30 + spot * 0.68, uDimAmount);
      col *= dimFactor;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const QUAD_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uWorldPos;
  uniform float uRadius;
  uniform float uRotation;
  varying vec2 vUv;

  void main() {
    float c = cos(uRotation);
    float s = sin(uRotation);
    vec2 rot = vec2(aPos.x * c - aPos.y * s, aPos.x * s + aPos.y * c);
    vec3 pos = vec3(uWorldPos.xy + rot * uRadius, uWorldPos.z);
    vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
    gl_Position = uViewProj * vec4(pos, 1.0);
  }
`;

const QUAD_FRAG = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTex;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uBlur;
  uniform float uHighlight;
  uniform float uIsShadow;
  uniform vec2 uTilt;

  // Live realistic optical add-on grading (masked cleanly inside inner bowl)
  uniform float uOilGloss;
  uniform vec3 uOilTint;
  uniform float uWarmth;
  uniform float uRichness;
  uniform float uSmokeDarken;

  float lumaOf(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec4 tex = texture2D(uTex, vUv);

    if (uIsShadow > 0.5) {
      if (tex.a * uOpacity < 0.003) discard;
      gl_FragColor = vec4(tex.rgb, tex.a * uOpacity);
      return;
    }

    if (uBlur > 0.02) {
      float off = 0.0065 * uBlur;
      vec4 s1 = texture2D(uTex, vUv + vec2(off, 0.0));
      vec4 s2 = texture2D(uTex, vUv - vec2(off, 0.0));
      vec4 s3 = texture2D(uTex, vUv + vec2(0.0, off));
      vec4 s4 = texture2D(uTex, vUv - vec2(0.0, off));
      tex = tex * 0.36 + (s1 + s2 + s3 + s4) * 0.16;
    }

    if (tex.a * uOpacity < 0.004) discard;

    vec3 col = tex.rgb;
    vec2 centered = (vUv - vec2(0.5)) * 2.0;
    float r = length(centered);

    // ------------------------------------------------------------------------
    // Physically grounded add-on lighting & liquid sheen on real food texture
    // Strictly feathered inside inner vessel (r < 0.76) so metal/ceramic rim
    // stays 100% untouched and zero hard circular borders ever appear.
    // ------------------------------------------------------------------------
    float hasOptical = uOilGloss + uWarmth + uRichness + uSmokeDarken;
    if (hasOptical > 0.002) {
      float innerMask = smoothstep(0.78, 0.46, r);

      // Warm golden-amber / smoked tinting
      if (uWarmth > 0.001) {
        vec3 warmCol = col * mix(vec3(1.0), vec3(1.09, 0.99, 0.78), uWarmth * innerMask);
        col = mix(col, warmCol, 0.85);
      }

      // Rich appetizing saturation & depth boost (ghee / deluxe / spicy)
      if (uRichness > 0.001) {
        float l = lumaOf(col);
        vec3 boosted = mix(vec3(l), col, 1.0 + uRichness * 0.55 * innerMask);
        boosted = pow(max(boosted, vec3(0.0)), vec3(1.0 + uRichness * 0.16 * innerMask));
        col = boosted;
      }

      // Gentle charcoal-smoked warm darkening (مبخر)
      if (uSmokeDarken > 0.001) {
        vec3 roasted = col * vec3(0.92, 0.84, 0.74);
        col = mix(col, roasted, uSmokeDarken * innerMask * 0.85);
      }

      // Real photo-bump-mapped overhead specular liquid gloss (olive oil / ghee / honey)
      if (uOilGloss > 0.001) {
        float eps = 0.0042;
        float lx1 = lumaOf(texture2D(uTex, vUv + vec2(eps, 0.0)).rgb);
        float lx0 = lumaOf(texture2D(uTex, vUv - vec2(eps, 0.0)).rgb);
        float ly1 = lumaOf(texture2D(uTex, vUv + vec2(0.0, eps)).rgb);
        float ly0 = lumaOf(texture2D(uTex, vUv - vec2(0.0, eps)).rgb);

        // Derive realistic surface normal from the actual food photograph micro-bumps
        vec3 surfN = normalize(vec3((lx0 - lx1) * 5.2, (ly0 - ly1) * 5.2, 1.0));
        vec3 lightDir = normalize(vec3(-0.48 - uTilt.x * 0.35, -0.48 + uTilt.y * 0.35, 0.85));
        vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));

        float specTight = pow(max(0.0, dot(surfN, halfVec)), 26.0);
        float specBroad = pow(max(0.0, dot(surfN, halfVec)), 6.0);
        // Subtle organic liquid glaze + crisp specular pinpoints on food ridges
        col += uOilTint * (specBroad * 0.14 + specTight * 0.34) * uOilGloss * innerMask;
      }
    }

    if (uDim > 0.001) {
      float luma = lumaOf(col);
      vec3 desaturated = mix(col, vec3(luma), uDim * 0.46);
      col = desaturated * (1.0 - uDim * 0.54);
    }

    if (uHighlight > 0.001) {
      float rimBand = smoothstep(0.68, 0.85, r) * (1.0 - smoothstep(0.88, 0.99, r));
      vec2 lightVec = normalize(vec2(-0.62 - uTilt.x * 0.45, -0.62 + uTilt.y * 0.45));
      float dirSpec = pow(max(0.0, dot(normalize(centered + vec2(0.0001)), lightVec)), 3.2);
      float gloss = exp(-dot(centered - lightVec * 0.32, centered - lightVec * 0.32) * 3.8);
      vec3 specColor = vec3(1.0, 0.96, 0.84);
      col += specColor * uHighlight * (rimBand * dirSpec * 0.30 + gloss * 0.07 + 0.02);
    }

    gl_FragColor = vec4(col, tex.a * uOpacity);
  }
`;

// Light, airy, natural rising charcoal smoke (مبخر) & tea/coffee steam wisps
const STEAM_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uWorldPos;
  uniform float uRadius;
  varying vec2 vLocal;

  void main() {
    vLocal = aPos;
    vec3 pos = vec3(uWorldPos.xy + aPos * uRadius, uWorldPos.z);
    gl_Position = uViewProj * vec4(pos, 1.0);
  }
`;

const STEAM_FRAG = `
  precision highp float;
  varying vec2 vLocal;

  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uTint;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float r = length(vLocal);
    if (r > 0.98 || uIntensity < 0.005) discard;

    // Ultra-soft feathering so smoke has zero visible edge or bounding shape
    float radialMask = smoothstep(0.96, 0.14, r);

    vec2 p1 = vec2(vLocal.x * 2.2 + sin(vLocal.y * 2.6 - uTime * 0.95) * 0.34, vLocal.y * 1.75 - uTime * 0.58);
    vec2 p2 = vec2(vLocal.x * 2.9 - cos(vLocal.y * 2.1 - uTime * 0.78) * 0.30, vLocal.y * 2.15 - uTime * 0.44 + 3.7);

    float n1 = fbm(p1);
    float n2 = fbm(p2);
    float wisps = smoothstep(0.44, 0.84, n1 * 0.58 + n2 * 0.46);

    float verticalFade = smoothstep(-0.88, 0.18, vLocal.y) * smoothstep(0.98, 0.28, vLocal.y);
    float alpha = wisps * radialMask * (0.45 + 0.55 * verticalFade) * uIntensity * 0.34;

    if (alpha < 0.003) discard;
    gl_FragColor = vec4(uTint, alpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('GLSL compile error: ' + log);
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Unable to create WebGL program');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error('GLSL link error: ' + log);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

function isPowerOfTwo(n: number): boolean {
  return (n & (n - 1)) === 0;
}

function uploadTexture(
  gl: WebGLRenderingContext,
  source: HTMLCanvasElement | HTMLImageElement,
  existingTex?: WebGLTexture | null,
  repeat = false
): WebGLTexture {
  const tex = existingTex || gl.createTexture();
  if (!tex) throw new Error('Unable to create WebGL texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

  const w = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const h = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const pot = w > 0 && h > 0 && isPowerOfTwo(w) && isPowerOfTwo(h);

  if (pot) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

export class SufraWebGLEngine {
  public readonly canvas: HTMLCanvasElement;
  public readonly gl: WebGLRenderingContext;
  public width = window.innerWidth;
  public height = window.innerHeight;
  public dpr = Math.min(window.devicePixelRatio || 1, 2);
  public readonly fovRad = (38 * Math.PI) / 180;

  public hoveredId: string | null = null;
  public focusedId: string | null = null;
  public onIntroHudReady: (() => void) | null = null;
  public onFrameCallback: ((plates: ProjectedPlate[], engine: SufraWebGLEngine) => void) | null = null;

  private isMobile = false;
  private baseCamZ = 2.6;
  private breadPos = { x: 0, y: 0.02 };
  private breadRadius = 0.56;
  private mobileScrollY = 0;

  private plates: ProjectedPlate[] = [];
  private plateMap = new Map<string, ProjectedPlate>();
  private toppingTexCache = new Map<ToppingEffectId, WebGLTexture>();
  private activeCategoryId = 'all';
  private pointerNX = 0;
  private pointerNY = 0;

  private camX = createSpring(0, 108, 18.5);
  private camY = createSpring(0.02, 108, 18.5);
  private camZoom = createSpring(2.65, 86, 16.5);
  private tiltX = createSpring(0, 82, 15.5);
  private tiltY = createSpring(0, 82, 15.5);
  private focusDim = createSpring(0, 105, 18);

  private clothTexReady = false;
  private clothTexMix = 0;

  private focusWorldX = 0;
  private focusWorldY = 0;
  private focusWorldRadius = 0.25;

  private introStartTime: number | null = null;
  private introComplete = false;
  private introHudShown = false;

  private viewProj: Float32Array<ArrayBuffer> = new Float32Array(16);
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private clothProg!: WebGLProgram;
  private quadProg!: WebGLProgram;
  private steamProg!: WebGLProgram;
  private quadBuffer!: WebGLBuffer;
  private clothTex!: WebGLTexture;
  private breadTex!: WebGLTexture;
  private shadowTex!: WebGLTexture;
  private contactShadowTex!: WebGLTexture;
  private colDark: [number, number, number];
  private colMid: [number, number, number];
  private colWhite: [number, number, number];

  private clothLoc!: {
    aPos: number;
    uViewProj: WebGLUniformLocation | null;
    uCenter: WebGLUniformLocation | null;
    uHalfSize: WebGLUniformLocation | null;
    uClothTex: WebGLUniformLocation | null;
    uClothTexMix: WebGLUniformLocation | null;
    uColorDark: WebGLUniformLocation | null;
    uColorMid: WebGLUniformLocation | null;
    uColorWhite: WebGLUniformLocation | null;
    uTileScale: WebGLUniformLocation | null;
    uDimAmount: WebGLUniformLocation | null;
    uFocusPos: WebGLUniformLocation | null;
    uFocusRadius: WebGLUniformLocation | null;
    uCamCenter: WebGLUniformLocation | null;
  };

  private quadLoc!: {
    aPos: number;
    uViewProj: WebGLUniformLocation | null;
    uWorldPos: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uRotation: WebGLUniformLocation | null;
    uTex: WebGLUniformLocation | null;
    uOpacity: WebGLUniformLocation | null;
    uDim: WebGLUniformLocation | null;
    uBlur: WebGLUniformLocation | null;
    uHighlight: WebGLUniformLocation | null;
    uIsShadow: WebGLUniformLocation | null;
    uTilt: WebGLUniformLocation | null;
    uOilGloss: WebGLUniformLocation | null;
    uOilTint: WebGLUniformLocation | null;
    uWarmth: WebGLUniformLocation | null;
    uRichness: WebGLUniformLocation | null;
    uSmokeDarken: WebGLUniformLocation | null;
  };

  private steamLoc!: {
    aPos: number;
    uViewProj: WebGLUniformLocation | null;
    uWorldPos: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uIntensity: WebGLUniformLocation | null;
    uTint: WebGLUniformLocation | null;
  };

  constructor(canvas: HTMLCanvasElement, themeColors: Partial<ThemeColors>) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL is not supported in this browser.');
    }
    this.gl = gl;

    this.colDark = hexToRgbNorm(themeColors.tableclothDark, [0.11, 0.42, 0.24]);
    this.colMid = hexToRgbNorm(themeColors.tableclothMid, [0.31, 0.61, 0.42]);
    this.colWhite = hexToRgbNorm(themeColors.tableclothWhite, [0.955, 0.948, 0.916]);

    this._initGL();
  }

  private _initGL(): void {
    const gl = this.gl;
    this.clothProg = createProgram(gl, CLOTH_VERT, CLOTH_FRAG);
    this.quadProg = createProgram(gl, QUAD_VERT, QUAD_FRAG);
    this.steamProg = createProgram(gl, STEAM_VERT, STEAM_FRAG);

    const buf = gl.createBuffer();
    if (!buf) throw new Error('Unable to create WebGL buffer');
    this.quadBuffer = buf;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    this.clothLoc = {
      aPos: gl.getAttribLocation(this.clothProg, 'aPos'),
      uViewProj: gl.getUniformLocation(this.clothProg, 'uViewProj'),
      uCenter: gl.getUniformLocation(this.clothProg, 'uCenter'),
      uHalfSize: gl.getUniformLocation(this.clothProg, 'uHalfSize'),
      uClothTex: gl.getUniformLocation(this.clothProg, 'uClothTex'),
      uClothTexMix: gl.getUniformLocation(this.clothProg, 'uClothTexMix'),
      uColorDark: gl.getUniformLocation(this.clothProg, 'uColorDark'),
      uColorMid: gl.getUniformLocation(this.clothProg, 'uColorMid'),
      uColorWhite: gl.getUniformLocation(this.clothProg, 'uColorWhite'),
      uTileScale: gl.getUniformLocation(this.clothProg, 'uTileScale'),
      uDimAmount: gl.getUniformLocation(this.clothProg, 'uDimAmount'),
      uFocusPos: gl.getUniformLocation(this.clothProg, 'uFocusPos'),
      uFocusRadius: gl.getUniformLocation(this.clothProg, 'uFocusRadius'),
      uCamCenter: gl.getUniformLocation(this.clothProg, 'uCamCenter'),
    };

    this.quadLoc = {
      aPos: gl.getAttribLocation(this.quadProg, 'aPos'),
      uViewProj: gl.getUniformLocation(this.quadProg, 'uViewProj'),
      uWorldPos: gl.getUniformLocation(this.quadProg, 'uWorldPos'),
      uRadius: gl.getUniformLocation(this.quadProg, 'uRadius'),
      uRotation: gl.getUniformLocation(this.quadProg, 'uRotation'),
      uTex: gl.getUniformLocation(this.quadProg, 'uTex'),
      uOpacity: gl.getUniformLocation(this.quadProg, 'uOpacity'),
      uDim: gl.getUniformLocation(this.quadProg, 'uDim'),
      uBlur: gl.getUniformLocation(this.quadProg, 'uBlur'),
      uHighlight: gl.getUniformLocation(this.quadProg, 'uHighlight'),
      uIsShadow: gl.getUniformLocation(this.quadProg, 'uIsShadow'),
      uTilt: gl.getUniformLocation(this.quadProg, 'uTilt'),
      uOilGloss: gl.getUniformLocation(this.quadProg, 'uOilGloss'),
      uOilTint: gl.getUniformLocation(this.quadProg, 'uOilTint'),
      uWarmth: gl.getUniformLocation(this.quadProg, 'uWarmth'),
      uRichness: gl.getUniformLocation(this.quadProg, 'uRichness'),
      uSmokeDarken: gl.getUniformLocation(this.quadProg, 'uSmokeDarken'),
    };

    this.steamLoc = {
      aPos: gl.getAttribLocation(this.steamProg, 'aPos'),
      uViewProj: gl.getUniformLocation(this.steamProg, 'uViewProj'),
      uWorldPos: gl.getUniformLocation(this.steamProg, 'uWorldPos'),
      uRadius: gl.getUniformLocation(this.steamProg, 'uRadius'),
      uTime: gl.getUniformLocation(this.steamProg, 'uTime'),
      uIntensity: gl.getUniformLocation(this.steamProg, 'uIntensity'),
      uTint: gl.getUniformLocation(this.steamProg, 'uTint'),
    };

    const dummyCanvas = document.createElement('canvas');
    dummyCanvas.width = 2;
    dummyCanvas.height = 2;
    this.clothTex = uploadTexture(gl, dummyCanvas, null, true);

    this.breadTex = uploadTexture(gl, createFlatbreadCanvas(1024));
    this.shadowTex = uploadTexture(gl, createShadowCanvas(256));
    this.contactShadowTex = uploadTexture(gl, createContactShadowCanvas(256));

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.resize();
  }

  public updateClothTexture(source: HTMLCanvasElement | HTMLImageElement): void {
    this.clothTex = uploadTexture(this.gl, source, this.clothTex, true);
    this.clothTexReady = true;
  }

  public updateBreadTexture(source: HTMLCanvasElement | HTMLImageElement): void {
    this.breadTex = uploadTexture(this.gl, source, this.breadTex, false);
  }

  public resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.round(this.width * this.dpr));
    const ph = Math.max(1, Math.round(this.height * this.dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.gl.viewport(0, 0, pw, ph);
  }

  public setPlates(plateDefs: PlateInputDef[]): void {
    const gl = this.gl;
    for (const old of this.plates) {
      if (old.tex) gl.deleteTexture(old.tex);
    }

    this.plates = plateDefs.map((def, idx) => {
      const baseRot = (((idx * 1.618) % 1) - 0.5) * 0.08;
      return {
        id: def.id,
        slot: def.slot,
        categoryId: def.categoryId,
        isHero: def.slot === 'hero',
        introDelay: def.introDelay,
        tex: uploadTexture(gl, def.canvas),
        x: def.x,
        y: def.y,
        targetX: def.x,
        targetY: def.y,
        radius: def.radius,
        targetRadius: def.radius,
        baseRotation: baseRot,
        rotation: baseRot,
        spin: createSpring(0, 56, 11.8),
        scale: createSpring(0.0, 145, 16),
        opacity: 0.0,
        hover: createSpring(0.0, 210, 20),
        dim: 0.0,
        blur: 0.0,
        visibleInLayout: true,
        toppings: [],
        optical: {
          oilGloss: 0,
          oilTintR: 1.0,
          oilTintG: 0.92,
          oilTintB: 0.65,
          warmth: 0,
          richness: 0,
          smokeDarken: 0,
          target: { ...NEUTRAL_OPTICAL },
        },
        screenX: 0,
        screenY: 0,
        screenRadius: 0,
        effectiveOpacity: 0,
        renderZ: 0.02,
        renderRadius: def.radius,
      };
    });

    this.plateMap.clear();
    for (const p of this.plates) {
      this.plateMap.set(p.id, p);
    }
  }

  public updatePlateTexture(id: string, source: HTMLCanvasElement | HTMLImageElement): void {
    const p = this.plateMap.get(id);
    if (!p) return;
    p.tex = uploadTexture(this.gl, source, p.tex);
  }

  public spinPlate(id: string, deltaRad = Math.PI * 2): void {
    const p = this.plateMap.get(id);
    if (!p) return;
    p.spin.target += deltaRad;
    p.spin.velocity += deltaRad * 1.15;
  }

  public setPlateTopping(id: string, effectId: ToppingEffectId): void {
    const p = this.plateMap.get(id);
    if (!p) return;

    const meta = getToppingOverlay(effectId);
    p.optical.target = meta ? meta.optical : { ...NEUTRAL_OPTICAL };

    let alreadyActive = false;
    for (const layer of p.toppings) {
      if (layer.effectId === effectId && !layer.removing) {
        alreadyActive = true;
      } else if (layer.effectId === effectId && layer.removing) {
        layer.removing = false;
        layer.scale.target = 1.0;
        alreadyActive = true;
      } else {
        layer.removing = true;
        layer.scale.target = 0.72;
      }
    }

    if (alreadyActive || !meta) return;

    if (meta.canvas && !this.toppingTexCache.has(effectId)) {
      this.toppingTexCache.set(effectId, uploadTexture(this.gl, meta.canvas));
    }

    const scaleSpring = createSpring(0.58, 130, 15.5);
    scaleSpring.target = 1.0;

    p.toppings.push({
      effectId,
      hasCanvas: Boolean(meta.canvas),
      scale: scaleSpring,
      opacity: 0.0,
      removing: false,
      hasSmoke: meta.hasSmoke,
      smokeStyle: meta.smokeStyle,
      smokeStrength: meta.smokeStrength,
    });
  }

  public isPointOnFocusedPlate(clientX: number, clientY: number): boolean {
    if (!this.focusedId) return false;
    const p = this.plateMap.get(this.focusedId);
    if (!p || p.screenRadius <= 1) return false;
    return Math.hypot(clientX - p.screenX, clientY - p.screenY) <= p.screenRadius * 1.06;
  }

  public applyLayout(layout: TableLayoutSpec): void {
    this.isMobile = layout.isMobile;
    this.baseCamZ = layout.baseCamZ;
    this.breadPos = layout.breadPos;
    this.breadRadius = layout.breadRadius;

    for (const p of this.plates) {
      const pos = layout.positions[p.id];
      if (pos) {
        p.targetX = pos.x;
        p.targetY = pos.y;
        p.targetRadius = pos.radius;
        p.visibleInLayout = pos.visible !== false;
        if (!this.introStartTime) {
          p.x = pos.x;
          p.y = pos.y;
          p.radius = pos.radius;
        }
      }
    }

    if (!this.focusedId && this.introComplete) {
      this.camX.target = this.breadPos.x;
      this.camY.target = this.isMobile ? -this.mobileScrollY : 0.0;
      this.camZoom.target = 1.0;
    } else if (this.focusedId) {
      this._updateFocusCameraTargets();
    }
  }

  public setMobileScrollY(worldScrollOffset: number): void {
    this.mobileScrollY = worldScrollOffset;
    if (this.isMobile && !this.focusedId && this.introComplete) {
      this.camY.target = -this.mobileScrollY;
    }
  }

  public startIntro(): void {
    this.introStartTime = performance.now() * 0.001;
    this.introComplete = false;
    this.introHudShown = false;

    const startZoom = this.isMobile ? 2.08 : 2.58;
    this.camX.value = this.breadPos.x;
    this.camX.target = this.breadPos.x;
    this.camX.velocity = 0;

    this.camY.value = this.breadPos.y;
    this.camY.target = this.breadPos.y;
    this.camY.velocity = 0;

    this.camZoom.value = startZoom;
    this.camZoom.target = startZoom;
    this.camZoom.velocity = 0;

    for (const p of this.plates) {
      p.scale.value = 0.0;
      p.scale.target = 0.0;
      p.scale.velocity = 0;
      p.opacity = 0.0;
    }
  }

  public setHoverPlate(id: string | null): void {
    this.hoveredId = id;
  }

  public setPointerParallax(nx: number, ny: number): void {
    this.pointerNX = nx;
    this.pointerNY = ny;
  }

  public setCategoryFilter(categoryId: string): void {
    this.activeCategoryId = categoryId || 'all';
  }

  public setFocusedPlate(id: string | null): void {
    this.focusedId = id || null;
    if (this.focusedId) {
      this.introComplete = true;
      if (!this.introHudShown) {
        this.introHudShown = true;
        if (this.onIntroHudReady) this.onIntroHudReady();
      }
      this._updateFocusCameraTargets();
      this.focusDim.target = 1.0;
    } else {
      this.focusDim.target = 0.0;
      this.camX.target = this.breadPos.x;
      this.camY.target = this.isMobile ? -this.mobileScrollY : 0.0;
      this.camZoom.target = 1.0;
    }
  }

  private _updateFocusCameraTargets(): void {
    if (!this.focusedId) return;
    const p = this.plateMap.get(this.focusedId);
    if (!p) return;

    const aspect = this.width / Math.max(1, this.height);
    const targetScreenDiameterFrac = this.isMobile ? 0.45 : 0.48;
    const desiredWorldHalfH = p.targetRadius / (targetScreenDiameterFrac * 0.5);
    const desiredEyeZ = desiredWorldHalfH / Math.tan(this.fovRad * 0.5);
    const targetZoom = Math.min(4.8, Math.max(1.85, this.baseCamZ / desiredEyeZ));

    const visibleHalfH = (this.baseCamZ / targetZoom) * Math.tan(this.fovRad * 0.5);
    const visibleHalfW = visibleHalfH * aspect;

    if (this.isMobile) {
      this.camX.target = p.targetX;
      this.camY.target = p.targetY - visibleHalfH * 0.36;
    } else {
      this.camX.target = p.targetX + visibleHalfW * 0.38;
      this.camY.target = p.targetY;
    }

    this.camZoom.target = targetZoom;
    this.focusWorldX = p.targetX;
    this.focusWorldY = p.targetY;
    this.focusWorldRadius = p.targetRadius * 1.35;
  }

  public projectWorldToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    const m = this.viewProj;
    const cx = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
    const cy = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
    const cw = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
    if (cw <= 0.0001) {
      return { x: -9999, y: -9999, visible: false };
    }
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    return {
      x: (ndcX * 0.5 + 0.5) * this.width,
      y: (0.5 - ndcY * 0.5) * this.height,
      visible: ndcX > -1.4 && ndcX < 1.4 && ndcY > -1.4 && ndcY < 1.4,
    };
  }

  public hitTest(clientX: number, clientY: number): string | null {
    let best: string | null = null;
    let bestDist = Infinity;
    for (const p of this.plates) {
      if (!p.visibleInLayout || p.effectiveOpacity < 0.15) continue;
      const dx = clientX - p.screenX;
      const dy = clientY - p.screenY;
      const dist = Math.hypot(dx, dy);
      const hitR = p.screenRadius * 1.06;
      if (dist <= hitR && dist < bestDist) {
        bestDist = dist;
        best = p.id;
        continue;
      }
      if (
        this.isMobile &&
        dy > p.screenRadius * 0.6 &&
        dy <= p.screenRadius + 38 &&
        Math.abs(dx) <= Math.max(p.screenRadius * 1.15, 58)
      ) {
        const labelDist = Math.hypot(dx, dy - (p.screenRadius + 14));
        if (labelDist < bestDist) {
          bestDist = labelDist;
          best = p.id;
        }
      }
    }
    return best;
  }

  public start(): void {
    this.lastTime = performance.now() * 0.001;
    const loop = (nowMs: number) => {
      this.rafId = requestAnimationFrame(loop);
      const now = nowMs * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, now - this.lastTime));
      this.lastTime = now;
      this.elapsed += dt;
      this._update(now, dt);
      this._render();
      if (this.onFrameCallback) {
        this.onFrameCallback(this.plates, this);
      }
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private _update(now: number, dt: number): void {
    if (this.clothTexReady && this.clothTexMix < 1) {
      this.clothTexMix = Math.min(1, lerpExp(this.clothTexMix, 1, 8, dt) + 0.005);
    }

    if (this.introStartTime !== null && !this.introComplete) {
      const t = now - this.introStartTime;
      if (t >= 0.14) {
        this.camZoom.target = 1.0;
        this.camX.target = this.breadPos.x;
        this.camY.target = this.isMobile ? -this.mobileScrollY : 0.0;
      }
      if (t >= 1.15 && !this.introHudShown) {
        this.introHudShown = true;
        if (this.onIntroHudReady) this.onIntroHudReady();
      }
      if (t >= 2.05) {
        this.introComplete = true;
      }
    }

    if (this.focusedId) {
      if (this.isMobile) {
        this.tiltX.target = 0.04;
        this.tiltY.target = -0.34;
      } else {
        this.tiltX.target = -0.32 + this.pointerNX * 0.065;
        this.tiltY.target = -0.22 + this.pointerNY * 0.065;
      }
    } else {
      this.tiltX.target = this.isMobile ? 0 : this.pointerNX * 0.11;
      this.tiltY.target = this.isMobile ? -0.05 : -0.04 + this.pointerNY * 0.09;
    }

    stepSpring(this.camX, dt);
    stepSpring(this.camY, dt);
    stepSpring(this.camZoom, dt);
    stepSpring(this.tiltX, dt);
    stepSpring(this.tiltY, dt);
    stepSpring(this.focusDim, dt);

    const aspect = this.width / Math.max(1, this.height);
    const eyeZ = Math.max(0.35, this.baseCamZ / Math.max(0.4, this.camZoom.value));
    const tx = this.camX.value;
    const ty = this.camY.value;
    const ex = tx + this.tiltX.value * eyeZ * 0.24;
    const ey = ty + this.tiltY.value * eyeZ * 0.24;

    const proj = mat4Perspective(this.fovRad, aspect, 0.05, 30.0);
    const view = mat4LookAt(ex, ey, eyeZ, tx, ty, 0.0, 0, 1, 0);
    this.viewProj = mat4Multiply(proj, view);

    const introElapsed = this.introStartTime !== null ? now - this.introStartTime : 99;
    const hasFocus = Boolean(this.focusedId);

    for (const p of this.plates) {
      p.x = lerpExp(p.x, p.targetX, 11, dt);
      p.y = lerpExp(p.y, p.targetY, 11, dt);
      p.radius = lerpExp(p.radius, p.targetRadius, 11, dt);

      stepSpring(p.spin, dt);
      if (p.spin.velocity === 0 && p.spin.value === p.spin.target && Math.abs(p.spin.value) > Math.PI * 4) {
        const wrapped = p.spin.value % (Math.PI * 2);
        p.spin.value = wrapped;
        p.spin.target = wrapped;
      }
      p.rotation = p.baseRotation + p.spin.value;

      // Smoothly interpolate real-time optical surface parameters (oil sheen, warmth, richness, smoked tint)
      const opt = p.optical;
      opt.oilGloss = lerpExp(opt.oilGloss, opt.target.oilGloss, 7.5, dt);
      opt.oilTintR = lerpExp(opt.oilTintR, opt.target.oilTint[0], 7.5, dt);
      opt.oilTintG = lerpExp(opt.oilTintG, opt.target.oilTint[1], 7.5, dt);
      opt.oilTintB = lerpExp(opt.oilTintB, opt.target.oilTint[2], 7.5, dt);
      opt.warmth = lerpExp(opt.warmth, opt.target.warmth, 7.5, dt);
      opt.richness = lerpExp(opt.richness, opt.target.richness, 7.5, dt);
      opt.smokeDarken = lerpExp(opt.smokeDarken, opt.target.smokeDarken, 7.5, dt);

      // Step active soft-feathered topping blend layers
      if (p.toppings.length > 0) {
        for (let i = p.toppings.length - 1; i >= 0; i--) {
          const layer = p.toppings[i];
          stepSpring(layer.scale, dt);
          layer.opacity = lerpExp(layer.opacity, layer.removing ? 0.0 : 1.0, layer.removing ? 10 : 7.5, dt);
          if (layer.removing && layer.opacity < 0.01) {
            p.toppings.splice(i, 1);
          }
        }
      }

      const isFocused = this.focusedId === p.id;
      const isHovered = this.hoveredId === p.id && !hasFocus;
      const matchesCat =
        this.activeCategoryId === 'all' || p.categoryId === this.activeCategoryId;

      const unlocked = this.introComplete || introElapsed >= p.introDelay;

      let targetScale = 0.0;
      let targetOpacity = 0.0;
      let targetDim = 0.0;
      let targetBlur = 0.0;

      if (unlocked && p.visibleInLayout) {
        targetScale = 1.0;
        targetOpacity = 1.0;

        if (hasFocus) {
          if (isFocused) {
            targetScale = 1.045;
            targetOpacity = 1.0;
            targetDim = 0.0;
            targetBlur = 0.0;
          } else {
            targetScale = 0.94;
            targetOpacity = 0.56;
            targetDim = 0.86;
            targetBlur = 1.0;
          }
        } else {
          if (!matchesCat) {
            targetScale = 0.91;
            targetOpacity = 0.36;
            targetDim = 0.78;
            targetBlur = 0.35;
          } else if (this.activeCategoryId !== 'all') {
            targetScale = 1.035;
            targetOpacity = 1.0;
            targetDim = 0.0;
            targetBlur = 0.0;
          }
        }
      }

      p.scale.target = targetScale;
      stepSpring(p.scale, dt);

      p.hover.target = isHovered ? 1.0 : 0.0;
      stepSpring(p.hover, dt);

      p.opacity = lerpExp(p.opacity, targetOpacity, 9.5, dt);
      p.dim = lerpExp(p.dim, targetDim, 9.5, dt);
      p.blur = lerpExp(p.blur, targetBlur, 8.5, dt);
      p.effectiveOpacity = p.opacity;

      const hoverLift = p.hover.value * 0.036 + (isFocused ? 0.03 : 0.0);
      const baseZ = p.isHero ? 0.038 : 0.02;
      const z = baseZ + hoverLift;
      const finalScale = Math.max(0.001, p.scale.value * (1 + p.hover.value * 0.068));
      const finalR = p.radius * finalScale;

      p.renderZ = z;
      p.renderRadius = finalR;

      const centerProj = this.projectWorldToScreen(p.x, p.y, z);
      const edgeProj = this.projectWorldToScreen(p.x + finalR, p.y, z);
      p.screenX = centerProj.x;
      p.screenY = centerProj.y;
      p.screenRadius = Math.abs(edgeProj.x - centerProj.x);
    }
  }

  private _render(): void {
    const gl = this.gl;
    gl.clearColor(0.07, 0.2, 0.12, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);

    // Pass 1: Photorealistic + Procedural Checkered Tablecloth
    gl.useProgram(this.clothProg);
    gl.enableVertexAttribArray(this.clothLoc.aPos);
    gl.vertexAttribPointer(this.clothLoc.aPos, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.clothTex);
    gl.uniform1i(this.clothLoc.uClothTex, 0);
    gl.uniform1f(this.clothLoc.uClothTexMix, this.clothTexMix);

    gl.uniformMatrix4fv(this.clothLoc.uViewProj, false, this.viewProj);
    gl.uniform2f(this.clothLoc.uCenter, this.camX.value, this.camY.value);
    gl.uniform2f(this.clothLoc.uHalfSize, 9.5, 9.5);
    gl.uniform3fv(this.clothLoc.uColorDark, this.colDark);
    gl.uniform3fv(this.clothLoc.uColorMid, this.colMid);
    gl.uniform3fv(this.clothLoc.uColorWhite, this.colWhite);
    gl.uniform1f(this.clothLoc.uTileScale, this.isMobile ? 4.4 : 4.8);
    gl.uniform1f(this.clothLoc.uDimAmount, this.focusDim.value);
    gl.uniform2f(this.clothLoc.uFocusPos, this.focusWorldX, this.focusWorldY);
    gl.uniform1f(this.clothLoc.uFocusRadius, this.focusWorldRadius);
    gl.uniform2f(this.clothLoc.uCamCenter, this.camX.value, this.camY.value);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Pass 2: Flatbread, Dish Plates (with photo-bump optical grading) & Soft Topping Blends
    gl.useProgram(this.quadProg);
    gl.enableVertexAttribArray(this.quadLoc.aPos);
    gl.vertexAttribPointer(this.quadLoc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.quadLoc.uViewProj, false, this.viewProj);
    gl.uniform2f(this.quadLoc.uTilt, this.tiltX.value, this.tiltY.value);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.quadLoc.uTex, 0);

    const setNeutralOpticalUniforms = () => {
      gl.uniform1f(this.quadLoc.uOilGloss, 0);
      gl.uniform3f(this.quadLoc.uOilTint, 1, 0.92, 0.65);
      gl.uniform1f(this.quadLoc.uWarmth, 0);
      gl.uniform1f(this.quadLoc.uRichness, 0);
      gl.uniform1f(this.quadLoc.uSmokeDarken, 0);
    };

    const drawQuad = (
      tex: WebGLTexture | null,
      wx: number,
      wy: number,
      wz: number,
      radius: number,
      rot: number,
      opacity: number,
      dim: number,
      blur: number,
      highlight: number,
      isShadow: boolean
    ) => {
      if (!tex || opacity <= 0.004 || radius <= 0.0005) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform3f(this.quadLoc.uWorldPos, wx, wy, wz);
      gl.uniform1f(this.quadLoc.uRadius, radius);
      gl.uniform1f(this.quadLoc.uRotation, rot);
      gl.uniform1f(this.quadLoc.uOpacity, opacity);
      gl.uniform1f(this.quadLoc.uDim, dim);
      gl.uniform1f(this.quadLoc.uBlur, blur);
      gl.uniform1f(this.quadLoc.uHighlight, highlight);
      gl.uniform1f(this.quadLoc.uIsShadow, isShadow ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    setNeutralOpticalUniforms();

    const breadDim = this.focusDim.value * 0.62;
    const breadBlur = this.focusDim.value * 0.55;
    drawQuad(
      this.shadowTex,
      this.breadPos.x + 0.026,
      this.breadPos.y - 0.032,
      0.002,
      this.breadRadius * 1.15,
      0,
      0.78 * (1 - this.focusDim.value * 0.35),
      0,
      0,
      0,
      true
    );
    drawQuad(
      this.contactShadowTex,
      this.breadPos.x + 0.008,
      this.breadPos.y - 0.011,
      0.005,
      this.breadRadius * 1.01,
      0,
      0.66 * (1 - this.focusDim.value * 0.3),
      0,
      0,
      0,
      true
    );
    drawQuad(
      this.breadTex,
      this.breadPos.x,
      this.breadPos.y,
      0.014,
      this.breadRadius,
      0.05,
      1.0,
      breadDim,
      breadBlur,
      0,
      false
    );

    const drawOrder = this.plates.slice().sort((a, b) => {
      const pa =
        (a.id === this.focusedId ? 100 : 0) +
        (a.id === this.hoveredId ? 50 : 0) +
        (a.isHero ? 10 : 0);
      const pb =
        (b.id === this.focusedId ? 100 : 0) +
        (b.id === this.hoveredId ? 50 : 0) +
        (b.isHero ? 10 : 0);
      return pa - pb;
    });

    const smokeDraws: { x: number; y: number; z: number; r: number; intensity: number; style: 'charcoal' | 'steam' }[] = [];

    for (const p of drawOrder) {
      if (p.opacity <= 0.004 || p.renderRadius <= 0.001) continue;

      const isFocused = p.id === this.focusedId;
      const lift = p.hover.value + (isFocused ? 0.9 : 0.0);
      const scaleNorm = p.radius / 0.16;
      const shadowZ = p.isHero ? 0.018 : 0.004;

      setNeutralOpticalUniforms();

      // Ambient & contact shadows
      drawQuad(
        this.shadowTex,
        p.x + (0.018 + lift * 0.022) * scaleNorm,
        p.y - (0.024 + lift * 0.028) * scaleNorm,
        shadowZ,
        p.renderRadius * (1.2 + lift * 0.11),
        0,
        p.opacity * (0.72 - lift * 0.14) * (1 - p.dim * 0.45),
        0,
        0,
        0,
        true
      );
      drawQuad(
        this.contactShadowTex,
        p.x + (0.005 + lift * 0.007) * scaleNorm,
        p.y - (0.007 + lift * 0.009) * scaleNorm,
        shadowZ + 0.002,
        p.renderRadius * (1.015 + lift * 0.025),
        0,
        p.opacity * (0.74 - lift * 0.34) * (1 - p.dim * 0.5),
        0,
        0,
        0,
        true
      );

      // Apply live optical surface response (real photo-bump oil/ghee sheen, warmth, smoked tone)
      const opt = p.optical;
      gl.uniform1f(this.quadLoc.uOilGloss, opt.oilGloss);
      gl.uniform3f(this.quadLoc.uOilTint, opt.oilTintR, opt.oilTintG, opt.oilTintB);
      gl.uniform1f(this.quadLoc.uWarmth, opt.warmth);
      gl.uniform1f(this.quadLoc.uRichness, opt.richness);
      gl.uniform1f(this.quadLoc.uSmokeDarken, opt.smokeDarken);

      // Main dish photograph rotating seamlessly around center
      drawQuad(
        p.tex,
        p.x,
        p.y,
        p.renderZ,
        p.renderRadius,
        p.rotation,
        p.opacity,
        p.dim,
        p.blur,
        p.hover.value * 0.9 + (isFocused ? 0.6 : 0),
        false
      );

      // Soft feathered organic glaze / garnish blend locked 1:1 to plate rotation
      if (p.toppings.length > 0) {
        setNeutralOpticalUniforms();
        for (const layer of p.toppings) {
          const tAlpha = p.opacity * layer.opacity;
          if (layer.hasCanvas && tAlpha > 0.005) {
            const tTex = this.toppingTexCache.get(layer.effectId) ?? null;
            if (tTex) {
              drawQuad(
                tTex,
                p.x,
                p.y,
                p.renderZ + 0.003,
                p.renderRadius * Math.max(0.05, layer.scale.value),
                p.rotation,
                tAlpha,
                p.dim,
                p.blur,
                isFocused ? 0.25 : 0.1,
                false
              );
            }
          }
          if (layer.hasSmoke && tAlpha > 0.01) {
            smokeDraws.push({
              x: p.x,
              y: p.y + p.renderRadius * 0.12,
              z: p.renderZ + 0.018,
              r: p.renderRadius * 1.12,
              intensity: tAlpha * layer.smokeStrength * (1 - p.dim * 0.7),
              style: layer.smokeStyle,
            });
          }
        }
      }
    }

    // Pass 3: Delicate Airy Rising Charcoal Smoke / Steam Wisps
    if (smokeDraws.length > 0) {
      gl.useProgram(this.steamProg);
      gl.enableVertexAttribArray(this.steamLoc.aPos);
      gl.vertexAttribPointer(this.steamLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(this.steamLoc.uViewProj, false, this.viewProj);
      gl.uniform1f(this.steamLoc.uTime, this.elapsed);

      for (const s of smokeDraws) {
        gl.uniform3f(this.steamLoc.uWorldPos, s.x, s.y, s.z);
        gl.uniform1f(this.steamLoc.uRadius, s.r);
        gl.uniform1f(this.steamLoc.uIntensity, s.intensity);
        if (s.style === 'charcoal') {
          gl.uniform3f(this.steamLoc.uTint, 0.93, 0.89, 0.82);
        } else {
          gl.uniform3f(this.steamLoc.uTint, 0.98, 0.97, 0.94);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }
  }
}
