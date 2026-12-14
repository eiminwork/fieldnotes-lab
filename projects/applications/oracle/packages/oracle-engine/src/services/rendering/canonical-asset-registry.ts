/**
 * CanonicalAssetRegistry — v3.0
 *
 * Detailed procedural manhua art generator. Produces:
 * - Anatomically-proportioned humanoid characters (no more stick figures)
 * - Real weapon/armor shapes scaled by rarity
 * - Three-layer depth backgrounds with atmospheric perspective
 *
 * DETERMINISM CONTRACT:
 *   The same `characterId` + species + traits + appearance always produces
 *   byte-identical SVG. This is enforced by a self-contained `mulberry32`
 *   PRNG (JS `Math.random` cannot be seeded). The PRNG is seeded from the
 *   character/equipment id hash and consumed in a fixed order.
 *
 * COST: ~$0.001 / panel (CPU-only, ~2ms). No external calls.
 */

import pino from 'pino';

// ============================================
// SEEDED PRNG (mulberry32) — deterministic across Node versions
// ============================================

/** Hash an arbitrary string into a 32-bit integer seed. */
export function hashSeed(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32 PRNG: returns a function producing floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small PRNG-driven helper used inside a single generation pass. */
class Rng {
  private next: () => number;
  constructor(seed: number) {
    this.next = mulberry32(seed);
  }
  /** float in [0,1) */
  f(): number { return this.next(); }
  /** float in [min,max) */
  range(min: number, max: number): number { return min + this.next() * (max - min); }
  /** int in [min,max] inclusive */
  int(min: number, max: number): number { return Math.floor(this.range(min, max + 1)); }
  /** pick one element */
  pick<T>(arr: T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  /** boolean with probability p */
  chance(p: number): boolean { return this.next() < p; }
}

// ============================================
// PUBLIC TYPES
// ============================================

export type PoseType =
  | 'idle_front' | 'idle_side' | 'idle_back'
  | 'walk_front' | 'walk_side'
  | 'slash_high' | 'slash_low' | 'thrust'
  | 'block' | 'dodge' | 'cast' | 'injured';

export const KEY_POSES: PoseType[] = [
  'idle_front', 'idle_side', 'idle_back',
  'walk_front', 'walk_side',
  'slash_high', 'slash_low', 'thrust',
  'block', 'dodge', 'cast', 'injured',
];

export type EquipmentSlot = 'weapon' | 'head' | 'body' | 'accessory' | 'offhand';

export type BodyBuild = 'slender' | 'broad' | 'hunched';

export interface AssetCacheKey {
  type: 'character_pose' | 'equipment' | 'location_bg' | 'patch';
  characterId?: string;
  pose?: PoseType;
  equipmentId?: string;
  slot?: EquipmentSlot;
  locationId?: string;
  timeOfDay?: string;
  /** Trait/appearance fingerprints — included so canonical changes invalidate. */
  species?: string;
  traitsHash?: string;
  appearanceHash?: string;
  itemName?: string;
  category?: string;
  rarity?: string;
  /** Version bumps on each canonical change */
  version: number;
}

export interface AssetCacheEntry {
  key: string;
  svgContent: string;
  hash: string;
  version: number;
  lastAccessed: number;
  byteSize: number;
}

export interface CharacterArtOptions {
  species?: string;
  traits?: string[];
  appearanceDescription?: string;
}

export interface EquipmentArtOptions {
  itemName?: string;
  category?: string;
  rarity?: string;
}

/** Max cache size in bytes (~100MB default) */
const DEFAULT_MAX_CACHE_BYTES = 100 * 1024 * 1024;

// ============================================
// REALM PALETTES
// ============================================

interface Palette {
  bg: string; bg2: string; accent: string; accentDim: string;
  text: string; textDim: string; sky: string; ground: string;
  foliage: string; structure: string; skin: string; skinDim: string;
  hair: string[];
  cloth: string[];
}

const REALM_PALETTES: Record<string, Palette> = {
  murim: {
    bg: '#1a1209', bg2: '#0d0904', accent: '#c4a747', accentDim: '#5a4a1a',
    text: '#e0d5c1', textDim: '#6b5e4a', sky: '#3a2a12', ground: '#241a0c',
    foliage: '#3a3a1e', structure: '#2a2010', skin: '#d8b98a', skinDim: '#9a7d54',
    hair: ['#1a1208', '#0d0904', '#3a2a12', '#5a4a1a', '#7a5a2a', '#c4a747'],
    cloth: ['#2a2010', '#1a3a4a', '#4a1a1a', '#3a2a1a', '#0d0904'],
  },
  magic: {
    bg: '#0d1b2a', bg2: '#060d15', accent: '#7b5ea7', accentDim: '#3a2a5a',
    text: '#d4c8e8', textDim: '#5a4a7a', sky: '#1a2040', ground: '#0d1b2a',
    foliage: '#2a4a5a', structure: '#1a2a3a', skin: '#d4c8e8', skinDim: '#8a7daa',
    hair: ['#2a1a4a', '#4a2a6a', '#1a1a3a', '#7b5ea7', '#c0a8e8', '#e8d8ff'],
    cloth: ['#1a2a4a', '#3a1a5a', '#0d1b2a', '#2a4a6a', '#5a3a7a'],
  },
  modern: {
    bg: '#0a0a0f', bg2: '#050508', accent: '#00f0ff', accentDim: '#004a5a',
    text: '#c0d8e0', textDim: '#4a6a7a', sky: '#0a1020', ground: '#0a0a0f',
    foliage: '#1a3a3a', structure: '#1a1a22', skin: '#c0a890', skinDim: '#7a6a5a',
    hair: ['#0a0a0a', '#1a1a1a', '#3a2a2a', '#5a3a2a', '#7a5a4a', '#00f0ff'],
    cloth: ['#0a0a0f', '#15151a', '#1a2a2a', '#2a1a1a', '#050508'],
  },
  tower: {
    bg: '#1a1520', bg2: '#0d0a10', accent: '#c4a747', accentDim: '#5a4a2a',
    text: '#e0d5c1', textDim: '#7a6a5a', sky: '#2a1a30', ground: '#1a1520',
    foliage: '#2a2a2e', structure: '#2a2230', skin: '#d8b98a', skinDim: '#9a7d54',
    hair: ['#1a1208', '#0d0904', '#3a2a12', '#5a4a1a', '#c4a747'],
    cloth: ['#2a2030', '#1a1a2a', '#3a2a1a', '#0d0a10'],
  },
  border: {
    bg: '#151515', bg2: '#0a0a0a', accent: '#c4a747', accentDim: '#4a3a1a',
    text: '#c0c0c0', textDim: '#5a5a5a', sky: '#1a1a1a', ground: '#151515',
    foliage: '#2a2a2a', structure: '#1a1a1a', skin: '#b8a890', skinDim: '#7a6a5a',
    hair: ['#0a0a0a', '#1a1a1a', '#3a3a3a', '#5a5a5a', '#c4a747'],
    cloth: ['#151515', '#0a0a0a', '#2a2a2a', '#1a1a1a'],
  },
};

// ============================================
// TRAIT / APPEARANCE PARSING
// ============================================

export interface ParsedAppearance {
  build: BodyBuild;
  hairStyle: string;
  hairColor: string;
  skinTone: string;
  clothingType: string;
  clothingColor: string;
  features: string[]; // 'scar', 'glow', 'markings', 'glowing_eyes'
  expression: string; // 'neutral' | 'focused' | 'pained' | 'fierce'
}

const HAIR_STYLES = ['topknot', 'long_flow', 'short_crop', 'braided', 'shaved_sides', 'wild', 'hooded'];
const CLOTHING_BY_REALM: Record<string, string[]> = {
  murim: ['robe', 'warrior_tunic', 'monk_robe', 'traveler_garb'],
  magic: ['mage_robe', 'enchanter_vest', 'arcane_garb', 'mage_robe'],
  modern: ['jacket', 'tactical_suit', 'streetwear', 'trench'],
  tower: ['robe', 'warrior_tunic', 'traveler_garb', 'monk_robe'],
  border: ['traveler_garb', 'warrior_tunic', 'trench', 'robe'],
};

function parseAppearance(
  rng: Rng,
  realm: string,
  species: string | undefined,
  traits: string[] | undefined,
  appearanceDescription: string | undefined
): ParsedAppearance {
  const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
  const desc = (appearanceDescription || '').toLowerCase();
  const traitStr = (traits || []).join(' ').toLowerCase();
  const combined = `${desc} ${traitStr} ${(species || '').toLowerCase()}`;

  // Body build
  let build: BodyBuild = 'slender';
  if (/broad|muscular|heavy|hulking|stocky|burly|thick/.test(combined)) build = 'broad';
  else if (/hunche?|stoop|old|ancient|frail|withered|bowed/.test(combined)) build = 'hunched';
  else if (/slender|thin|willow|lithe|slim|lean|wiry|slight/.test(combined)) build = 'slender';
  else build = rng.pick<BodyBuild>(['slender', 'broad', 'slender']);

  // Hair style
  let hairStyle = rng.pick(HAIR_STYLES);
  if (/bald|shaven|hairless/.test(combined)) hairStyle = 'shaved_sides';
  else if (/hood|cloak|cowl|veil/.test(combined)) hairStyle = 'hooded';
  else if (/braid/.test(combined)) hairStyle = 'braided';
  else if (/long|flowing|mane/.test(combined)) hairStyle = 'long_flow';
  else if (/topknot|top.?knot|bun/.test(combined)) hairStyle = 'topknot';
  else if (/short|cropped|buzz/.test(combined)) hairStyle = 'short_crop';
  else if (/wild|unkempt|mussed|tangled/.test(combined)) hairStyle = 'wild';

  // Hair color
  let hairColor = rng.pick(palette.hair);
  if (/silver|white|grey|gray/.test(combined)) hairColor = '#d8d8d8';
  else if (/black|raven|jet/.test(combined)) hairColor = '#0a0a0a';
  else if (/blond|gold|golden/.test(combined)) hairColor = '#c4a747';
  else if (/red|crimson|auburn/.test(combined)) hairColor = '#8a2a2a';
  else if (/blue/.test(combined)) hairColor = '#2a4a8a';

  // Skin tone
  let skinTone = palette.skin;
  if (/pale|ghostly|alabaster|porcelain/.test(combined)) skinTone = '#e8dccc';
  else if (/dark|ebony|deep/.test(combined)) skinTone = '#7a5a3a';
  else if (/bronze|tanned|olive/.test(combined)) skinTone = '#b89060';

  // Clothing
  let clothingType = rng.pick(CLOTHING_BY_REALM[realm] || CLOTHING_BY_REALM.murim);
  if (/robe|monk|sage|scholar/.test(combined)) clothingType = realm === 'modern' ? 'trench' : 'robe';
  else if (/armor|plate|guard|soldier|knight/.test(combined)) clothingType = 'warrior_tunic';
  else if (/mage|wizard|sorcer|enchant|arcane/.test(combined)) clothingType = 'mage_robe';
  else if (/hood|cloak|traveler|wanderer|rogue/.test(combined)) clothingType = 'traveler_garb';
  const clothingColor = rng.pick(palette.cloth);

  // Distinguishing features
  const features: string[] = [];
  if (/scar|wound|cut|burn/.test(combined)) features.push('scar');
  if (/glow|ethereal|spirit|ghost|phantom|luminous|radiant/.test(combined)) features.push('glow');
  if (/tattoo|mark|rune|sigil|inscription/.test(combined)) features.push('markings');
  if (/horn|antler/.test(combined)) features.push('horns');
  if (/blind|eye.?patch|one.?eye/.test(combined)) features.push('eyepatch');
  if (/beard|mustache|moustache/.test(combined)) features.push('beard');
  // Trait-driven extras
  if ((traits || []).some(t => /spirit|ghost|phantom|echo|soul/i.test(t)) && !features.includes('glow')) features.push('glow');
  if ((traits || []).some(t => /fire|flame|ember|burning|scorch/i.test(t))) features.push('glow');

  // Expression
  let expression = 'neutral';
  if (/fierce|angry|wrath|scowl|stern/.test(combined)) expression = 'fierce';
  else if (/pain|hurt|wound|injur|suffer/.test(combined)) expression = 'pained';
  else if (/focus|calm|meditat|serene|determined/.test(combined)) expression = 'focused';

  return { build, hairStyle, hairColor, skinTone, clothingType, clothingColor, features, expression };
}

// ============================================
// HUMANOID BODY DIMENSIONS
// ============================================

interface BodyDims {
  build: BodyBuild;
  shoulderW: number;
  waistW: number;
  hipW: number;
  neckW: number;
  headR: number;
  upperArm: number;
  foreArm: number;
  thigh: number;
  shin: number;
  torsoTop: number; // y of shoulder line (negative)
  torsoWaist: number; // y of waist (negative)
  hipY: number; // 0 — origin is the pelvis
  legLen: number;
  armThick: number;
  legThick: number;
}

function dimsForBuild(build: BodyBuild, rng: Rng): BodyDims {
  // Slight seeded variation so two "broad" characters aren't identical
  const v = rng.range(-0.06, 0.06);
  const base: BodyDims = {
    build,
    shoulderW: 0,
    waistW: 0,
    hipW: 0,
    neckW: 7,
    headR: 12,
    upperArm: 30,
    foreArm: 30,
    thigh: 46,
    shin: 44,
    torsoTop: -62,
    torsoWaist: -30,
    hipY: 0,
    legLen: 90,
    armThick: 0,
    legThick: 0,
  };
  switch (build) {
    case 'broad':
      base.shoulderW = 26 + v * 10;
      base.waistW = 20 + v * 6;
      base.hipW = 22 + v * 6;
      base.armThick = 8 + v * 4;
      base.legThick = 9 + v * 4;
      break;
    case 'hunched':
      base.shoulderW = 22 + v * 6;
      base.waistW = 19 + v * 5;
      base.hipW = 20 + v * 5;
      base.armThick = 7 + v * 3;
      base.legThick = 8 + v * 3;
      break;
    case 'slender':
    default:
      base.shoulderW = 18 + v * 5;
      base.waistW = 13 + v * 4;
      base.hipW = 15 + v * 4;
      base.armThick = 6 + v * 3;
      base.legThick = 7 + v * 3;
      break;
  }
  return base;
}

// ============================================
// CACHE CLASS
// ============================================

export class CanonicalAssetRegistry {
  private cache: Map<string, AssetCacheEntry> = new Map();
  private currentCacheBytes = 0;
  private logger: pino.Logger;
  private maxBytes: number;

  constructor(logger: pino.Logger, maxBytes = DEFAULT_MAX_CACHE_BYTES) {
    this.logger = logger.child({ service: 'CanonicalAssetRegistry' });
    this.maxBytes = maxBytes;
  }

  // ============================================
  // CACHE LOOKUP
  // ============================================

  buildKey(params: Omit<AssetCacheKey, 'version'> & { version?: number }): string {
    const t = params.traitsHash || '';
    const a = params.appearanceHash || '';
    const sp = params.species || '';
    const iname = params.itemName || '';
    const cat = params.category || '';
    const rar = params.rarity || '';
    return `${params.type}:${params.characterId || ''}:${params.pose || ''}:${sp}:${t}:${a}:${params.equipmentId || ''}:${params.slot || ''}:${iname}:${cat}:${rar}:${params.locationId || ''}:${params.timeOfDay || ''}:${params.version || 0}`;
  }

  get(key: string): string | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    entry.lastAccessed = Date.now();
    return entry.svgContent;
  }

  set(key: string, svgContent: string, version: number): void {
    const byteSize = Buffer.byteLength(svgContent, 'utf-8');
    const hash = this.simpleHash(svgContent);
    while (this.currentCacheBytes + byteSize > this.maxBytes && this.cache.size > 0) {
      this.evictLRU();
    }
    this.cache.set(key, { key, svgContent, hash, version, lastAccessed: Date.now(), byteSize });
    this.currentCacheBytes += byteSize;
  }

  invalidate(params: AssetCacheKey): void {
    const prefix = `${params.type}:${params.characterId || ''}:${params.pose || ''}`;
    for (const [key] of this.cache) {
      if (key.startsWith(prefix)) {
        const entry = this.cache.get(key)!;
        this.currentCacheBytes -= entry.byteSize;
        this.cache.delete(key);
      }
    }
    this.logger.info({ prefix, type: params.type }, 'Cache invalidated for asset');
  }

  invalidateCharacter(characterId: string): void {
    for (const [key] of this.cache) {
      if (key.includes(characterId)) {
        const entry = this.cache.get(key)!;
        this.currentCacheBytes -= entry.byteSize;
        this.cache.delete(key);
      }
    }
    this.logger.info({ characterId }, 'Full character cache invalidated');
  }

  getStats(): { entries: number; totalBytes: number; maxBytes: number } {
    return { entries: this.cache.size, totalBytes: this.currentCacheBytes, maxBytes: this.maxBytes };
  }

  clearCache(): void {
    this.cache.clear();
    this.currentCacheBytes = 0;
    this.logger.info('Asset registry cache cleared');
  }

  // ============================================
  // CORE ASSET GENERATORS
  // ============================================

  /** Generate the canonical T-pose/idle base template for a character. */
  generateCharacterBase(
    characterId: string,
    realm: string,
    traits: string[],
    options?: CharacterArtOptions
  ): string {
    const key = this.buildKey({
      type: 'character_pose', characterId, pose: 'idle_front', version: 1,
      species: options?.species, traitsHash: this.hashStrArr(traits),
      appearanceHash: this.hashStr(options?.appearanceDescription || ''),
    });
    const cached = this.get(key);
    if (cached) return cached;
    const svg = this.renderHumanoid(characterId, 'idle_front', realm, options);
    this.set(key, svg, 1);
    return svg;
  }

  /** Generate a specific pose variant — 12 key poses, full body adjusted. */
  generatePoseVariant(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const traits = options?.traits || [];
    const key = this.buildKey({
      type: 'character_pose', characterId, pose, version: 1,
      species: options?.species, traitsHash: this.hashStrArr(traits),
      appearanceHash: this.hashStr(options?.appearanceDescription || ''),
    });
    const cached = this.get(key);
    if (cached) return cached;

    const svg = this.renderHumanoid(characterId, pose, realm, options);
    this.set(key, svg, 1);
    return svg;
  }

  /** Generate equipment overlay SVG that layers on top of a character. */
  generateEquipmentOverlay(
    equipmentId: string,
    slot: EquipmentSlot,
    realm: string,
    options?: EquipmentArtOptions
  ): string {
    const key = this.buildKey({
      type: 'equipment', equipmentId, slot, version: 1,
      itemName: options?.itemName, category: options?.category, rarity: options?.rarity,
    });
    const cached = this.get(key);
    if (cached) return cached;

    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const rng = new Rng(hashSeed(equipmentId + ':' + (options?.category || slot)));
    const eqSvg = this.renderEquipment(slot, palette, rng, options);
    const svg = `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs><filter id="eqDrop"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity="0.45"/></filter></defs>
      <g filter="url(#eqDrop)" transform="translate(100,150)">
        ${eqSvg}
      </g>
      <text x="100" y="293" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="6" opacity="0.3">${this.escapeXml((options?.itemName || slot).substring(0, 28))}</text>
    </svg>`;
    this.set(key, svg, 1);
    return svg;
  }

  /** Generate a three-layer depth location background. */
  generateLocationBackground(locationId: string, realm: string, terrain: string, timeOfDay: string): string {
    const key = this.buildKey({ type: 'location_bg', locationId, timeOfDay, version: 1 });
    const cached = this.get(key);
    if (cached) return cached;

    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const rng = new Rng(hashSeed(locationId + ':' + realm + ':' + terrain + ':' + timeOfDay));
    const svg = this.renderLocation(palette, realm, terrain, timeOfDay, rng);
    this.set(key, svg, 1);
    return svg;
  }

  /** Generate a 200x200 patch for canonical state changes. */
  generatePatch(characterId: string, description: string, realm: string): string {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    return `<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <rect width="100%" height="100%" fill="${palette.bg2}" opacity="0.85"/>
      <text x="100" y="100" text-anchor="middle" fill="${palette.accent}" font-family="serif" font-size="10" opacity="0.75">${this.escapeXml(description.substring(0, 40))}</text>
    </svg>`;
  }

  // ============================================
  // HUMANOID RENDERER
  // ============================================

  private renderHumanoid(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const species = (options?.species || '').toLowerCase();
    const traits = (options?.traits || []).join(' ').toLowerCase();
    const combined = `${species} ${traits}`;

    // Route non-human species to species-specific renderer
    if (/burner|fiery|fire.?spirit|flame|ember/i.test(combined)) {
      return this.renderFieryEntity(characterId, pose, realm, options);
    }
    if (/beast|creature|wolf|beastman|hound|dire|lycan/i.test(combined)) {
      return this.renderBeastEntity(characterId, pose, realm, options);
    }
    if (/spirit|ghost|phantom|echo|wraith|spectre|soul/i.test(combined)) {
      return this.renderSpiritEntity(characterId, pose, realm, options);
    }
    if (/serpent|snake|dragon|wyrm|naga|scaled|reptil/i.test(combined)) {
      return this.renderSerpentineEntity(characterId, pose, realm, options);
    }

    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const seed = hashSeed(characterId + ':' + pose);
    const rng = new Rng(seed);
    const app = parseAppearance(rng, realm, options?.species, options?.traits, options?.appearanceDescription);
    const dims = dimsForBuild(app.build, rng);

    // Pose parameters: joint angles in degrees + body offsets.
    // Local origin = pelvis center (hipY = 0).
    const P = this.poseParams(pose, rng, dims);

    const parts: string[] = [];

    // Far shadow / aura under feet
    parts.push(`<ellipse cx="${P.offsetX * 0.5}" cy="${dims.legLen + 4}" rx="${Math.max(14, dims.hipW + 8)}" ry="4" fill="#000" opacity="0.35"/>`);

    // ---- LEGS (drawn first, behind torso) ----
    parts.push(this.renderLeg(dims, palette, app, P, 'back'));
    parts.push(this.renderLeg(dims, palette, app, P, 'front'));

    // ---- TORSO ----
    parts.push(this.renderTorso(dims, palette, app, P));

    // ---- NON-DOMINANT ARM (behind torso for some poses) ----
    parts.push(this.renderArm(dims, palette, app, P, 'left'));

    // ---- HEAD + HAIR + FACE ----
    parts.push(this.renderHead(dims, palette, app, P));

    // ---- DOMINANT ARM (in front for weapon poses) ----
    parts.push(this.renderArm(dims, palette, app, P, 'right'));

    // ---- FEATURE OVERLAYS (glow, markings, scar) ----
    parts.push(this.renderFeatures(dims, palette, app, P));

    // ---- CLOTHING details layered on torso ----
    parts.push(this.renderClothing(dims, palette, app, P));

    const svg = `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs>
        <radialGradient id="charAura${pose}" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stop-color="${palette.accent}22"/>
          <stop offset="100%" stop-color="${palette.bg}"/>
        </radialGradient>
        <filter id="pshadow${pose}"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity="0.5"/></filter>
        <filter id="softGlow"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="200" height="300" fill="url(#charAura${pose})"/>
      <g filter="url(#pshadow${pose})" transform="translate(100,${150 + P.bodyDrop})">
        ${parts.join('\n        ')}
      </g>
      <text x="100" y="290" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="7" opacity="0.4">${pose.replace('_', ' ').toUpperCase()}</text>
      <text x="100" y="14" text-anchor="middle" fill="${palette.textDim}" font-family="monospace" font-size="6" opacity="0.5">${characterId.substring(0, 8)}</text>
    </svg>`;
    return svg;
  }

  // ============================================
  // NON-HUMANOID SPECIES RENDERERS
  // ============================================

  private renderFieryEntity(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const seed = hashSeed(characterId + ':fiery:' + pose);
    const rng = new Rng(seed);
    const app = parseAppearance(rng, realm, options?.species, options?.traits, options?.appearanceDescription);
    const hasGlow = app.features.includes('glow') || app.features.includes('horns');
    const eyeColor = palette.accent;
    const bodyColor = '#1a0a05';
    const flameColor = '#ff6a33';
    const coreColor = '#ffcc44';

    return `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs>
        <radialGradient id="fieryAura" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stop-color="${flameColor}33"/>
          <stop offset="60%" stop-color="${flameColor}11"/>
          <stop offset="100%" stop-color="transparent"/>
        </radialGradient>
        <filter id="fieryGlow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="innerGlow"><feGaussianBlur stdDeviation="2"/></filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#fieryAura)"/>
      <g transform="translate(100,150)">
        <!-- Shadow body silhouette -->
        <ellipse cx="0" cy="20" rx="35" ry="80" fill="${bodyColor}" opacity="0.9"/>
        <circle cx="0" cy="-75" r="28" fill="${bodyColor}" opacity="0.9"/>
        <!-- Glowing eyes -->
        <circle cx="-10" cy="-80" r="5" fill="${eyeColor}" filter="url(#fieryGlow)"/>
        <circle cx="10" cy="-80" r="5" fill="${eyeColor}" filter="url(#fieryGlow)"/>
        <!-- Flame wisps around body -->
        ${Array.from({ length: 8 }, (_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const dist = 35 + rng.f() * 25;
          const fx = Math.cos(angle) * dist;
          const fy = Math.sin(angle) * dist + 20;
          const fh = 10 + rng.f() * 25;
          return `<path d="M${fx},${fy} Q${fx + rng.range(-8, 8)},${fy - fh} ${fx + rng.range(-4, 4)},${fy - fh - 8}" stroke="${flameColor}" stroke-width="2" fill="none" opacity="${0.4 + rng.f() * 0.4}" filter="url(#fieryGlow)"/>`;
        }).join('\n        ')}
        <!-- Core glow -->
        <ellipse cx="0" cy="20" rx="20" ry="50" fill="${coreColor}" opacity="0.15" filter="url(#innerGlow)"/>
        ${hasGlow ? `<ellipse cx="0" cy="20" rx="30" ry="70" fill="${flameColor}" opacity="0.08" filter="url(#fieryGlow)"/>` : ''}
      </g>
      <text x="100" y="285" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="7" opacity="0.5">FIERY ENTITY</text>
    </svg>`;
  }

  private renderSpiritEntity(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const seed = hashSeed(characterId + ':spirit:' + pose);
    const rng = new Rng(seed);
    const app = parseAppearance(rng, realm, options?.species, options?.traits, options?.appearanceDescription);
    const hasGlow = app.features.includes('glow');

    return `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs>
        <radialGradient id="spiritAura" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stop-color="${palette.accent}44"/>
          <stop offset="60%" stop-color="${palette.accent}11"/>
          <stop offset="100%" stop-color="transparent"/>
        </radialGradient>
        <filter id="spiritBlur"><feGaussianBlur stdDeviation="3"/></filter>
        <filter id="spiritGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#spiritAura)"/>
      <g transform="translate(100,150)">
        <!-- Spectral body (translucent) -->
        <ellipse cx="0" cy="20" rx="30" ry="75" fill="${palette.accent}" opacity="0.12" filter="url(#spiritBlur)"/>
        <ellipse cx="0" cy="20" rx="25" ry="65" fill="${palette.accent}" opacity="0.08" filter="url(#spiritBlur)"/>
        <circle cx="0" cy="-65" r="25" fill="${palette.accent}" opacity="0.15" filter="url(#spiritBlur)"/>
        <!-- Glowing eyes -->
        <circle cx="-8" cy="-70" r="4" fill="white" filter="url(#spiritGlow)" opacity="0.9"/>
        <circle cx="8" cy="-70" r="4" fill="white" filter="url(#spiritGlow)" opacity="0.9"/>
        <!-- Ethereal wisps -->
        ${Array.from({ length: 5 }, (_, i) => {
          const wx = rng.range(-40, 40);
          const wy = rng.range(-60, 60);
          return `<circle cx="${wx}" cy="${wy}" r="${1 + rng.f() * 3}" fill="${palette.accent}" opacity="${0.1 + rng.f() * 0.2}" filter="url(#spiritBlur)"/>`;
        }).join('\n        ')}
        ${hasGlow ? `<ellipse cx="0" cy="20" rx="35" ry="80" fill="${palette.accent}" opacity="0.06" filter="url(#spiritBlur)"/>` : ''}
      </g>
      <text x="100" y="285" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="7" opacity="0.5">SPIRIT ENTITY</text>
    </svg>`;
  }

  private renderBeastEntity(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const seed = hashSeed(characterId + ':beast:' + pose);
    const rng = new Rng(seed);
    const app = parseAppearance(rng, realm, options?.species, options?.traits, options?.appearanceDescription);
    const hasGlow = app.features.includes('glow');
    const hasHorns = app.features.includes('horns');
    const furColor = app.clothingColor || '#3a2a1a';
    const eyeColor = hasGlow ? palette.accent : '#ffcc44';

    return `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs>
        <radialGradient id="beastAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${palette.accent}22"/>
          <stop offset="100%" stop-color="transparent"/>
        </radialGradient>
        <filter id="beastGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#beastAura)"/>
      <g transform="translate(100,160)">
        <!-- Four-legged body -->
        <ellipse cx="0" cy="0" rx="50" ry="30" fill="${furColor}" opacity="0.85"/>
        <!-- Head -->
        <ellipse cx="0" cy="-40" rx="22" ry="18" fill="${furColor}" opacity="0.85"/>
        <!-- Snout -->
        <ellipse cx="0" cy="-32" rx="14" ry="8" fill="${palette.bg2}" opacity="0.6"/>
        <!-- Eyes -->
        <circle cx="-8" cy="-44" r="4" fill="${eyeColor}" filter="url(#beastGlow)"/>
        <circle cx="8" cy="-44" r="4" fill="${eyeColor}" filter="url(#beastGlow)"/>
        <!-- Ears -->
        <polygon points="-18,-50 -22,-64 -12,-54" fill="${palette.bg2}" opacity="0.7"/>
        <polygon points="18,-50 22,-64 12,-54" fill="${palette.bg2}" opacity="0.7"/>
        ${hasHorns ? `<polygon points="-16,-56 -6,-80 -2,-60" fill="${palette.accentDim}" opacity="0.8"/><polygon points="16,-56 6,-80 2,-60" fill="${palette.accentDim}" opacity="0.8"/>` : ''}
        <!-- Legs (front) -->
        <line x1="-25" y1="25" x2="-25" y2="70" stroke="${furColor}" stroke-width="8" stroke-linecap="round"/>
        <line x1="25" y1="25" x2="25" y2="70" stroke="${furColor}" stroke-width="8" stroke-linecap="round"/>
        <!-- Legs (back) -->
        <line x1="-10" y1="25" x2="-10" y2="70" stroke="${palette.bg2}" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
        <line x1="10" y1="25" x2="10" y2="70" stroke="${palette.bg2}" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
        <!-- Tail -->
        <path d="M45,0 Q60,-10 55,-25 Q52,-30 50,-28" stroke="${furColor}" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${hasGlow ? `<ellipse cx="0" cy="-20" rx="40" ry="25" fill="${palette.accent}" opacity="0.1" filter="url(#beastGlow)"/>` : ''}
      </g>
      <text x="100" y="285" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="7" opacity="0.5">BEAST</text>
    </svg>`;
  }

  private renderSerpentineEntity(
    characterId: string,
    pose: PoseType,
    realm: string,
    options?: CharacterArtOptions
  ): string {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const seed = hashSeed(characterId + ':serpent:' + pose);
    const rng = new Rng(seed);
    const app = parseAppearance(rng, realm, options?.species, options?.traits, options?.appearanceDescription);
    const hasGlow = app.features.includes('glow');
    const scaleColor = app.clothingColor || '#2a4a2a';
    const eyeColor = hasGlow ? palette.accent : '#ffcc44';

    const segs = 6;
    let bodyPath = '';
    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1);
      const sx = Math.sin(t * Math.PI * 2) * 30 * (1 - t * 0.5);
      const sy = -60 + t * 120;
      const sw = 16 - t * 8;
      bodyPath += `<ellipse cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="${sw.toFixed(1)}" ry="${(sw * 0.7).toFixed(1)}" fill="${scaleColor}" opacity="${0.9 - t * 0.2}"/>`;
    }

    return `<svg width="200" height="300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">
      <defs>
        <radialGradient id="serpentAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${palette.accent}22"/>
          <stop offset="100%" stop-color="transparent"/>
        </radialGradient>
        <filter id="serpentGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#serpentAura)"/>
      <g transform="translate(100,140)">
        <!-- Body segments -->
        ${bodyPath}
        <!-- Head -->
        <ellipse cx="0" cy="-65" rx="16" ry="12" fill="${scaleColor}" opacity="0.9"/>
        <!-- Eyes -->
        <ellipse cx="-6" cy="-68" rx="3" ry="5" fill="${eyeColor}" filter="url(#serpentGlow)"/>
        <ellipse cx="6" cy="-68" rx="3" ry="5" fill="${eyeColor}" filter="url(#serpentGlow)"/>
        <!-- Forked tongue -->
        <path d="M0,-60 Q0,-52 -4,-48 M0,-60 Q0,-52 4,-48" stroke="${palette.accent}" stroke-width="1" fill="none" opacity="0.6"/>
        ${hasGlow ? `<ellipse cx="0" cy="-40" rx="25" ry="40" fill="${palette.accent}" opacity="0.08" filter="url(#serpentGlow)"/>` : ''}
      </g>
      <text x="100" y="285" text-anchor="middle" fill="${palette.accent}" font-family="monospace" font-size="7" opacity="0.5">SERPENTINE</text>
    </svg>`;
  }

  // ============================================
  // POSE PARAMS
  // ============================================

  private poseParams(pose: PoseType, rng: Rng, d: BodyDims) {
    // All angles in degrees. Hip rotation = 0 (facing forward by default).
    const P = {
      // whole-body vertical drop (slump/crouch)
      bodyDrop: 0,
      // pelvis horizontal shift (weight transfer)
      offsetX: 0,
      // torso lean (degrees; + = lean right)
      torsoLean: 0,
      // torso twist around vertical axis (degrees)
      torsoTwist: 0,
      // shoulder line tilt (degrees; + = right shoulder lower)
      shoulderTilt: 0,
      // head turn (degrees)
      headTurn: 0,
      headTilt: 0,
      headOffsetX: 0,
      headOffsetY: 0,
      // limb joint angles: [shoulderAngle, elbowAngle] for each arm
      // shoulderAngle measured from straight-down (0) sweeping outward; + = forward/up
      rightShoulder: 12, rightElbow: 8,
      leftShoulder: -12, leftElbow: -8,
      // hip/knee for legs: 0 = straight down
      rightHip: 4, rightKnee: 2,
      leftHip: -4, leftKnee: -2,
      // foreshortening scale on the weapon arm (thrust/slash)
      armReach: 1,
      expression: 'neutral' as string,
    };

    switch (pose) {
      case 'idle_front':
        P.rightShoulder = 10; P.rightElbow = 5;
        P.leftShoulder = -10; P.leftElbow = -5;
        P.expression = 'neutral';
        break;
      case 'idle_side':
        P.headTurn = 35; P.torsoTwist = 12;
        P.rightShoulder = 18; P.leftShoulder = -4;
        P.expression = 'neutral';
        break;
      case 'idle_back':
        P.headTurn = 180; P.torsoTwist = 0;
        P.rightShoulder = 8; P.leftShoulder = -8;
        break;
      case 'walk_front':
        P.rightHip = 22; P.rightKnee = 30;
        P.leftHip = -18; P.leftKnee = -10;
        P.rightShoulder = -20; P.leftShoulder = 22;
        P.offsetX = 3; P.bodyDrop = -2;
        P.expression = 'focused';
        break;
      case 'walk_side':
        P.headTurn = 30; P.torsoTwist = 18;
        P.rightHip = 26; P.rightKnee = 34;
        P.leftHip = -14; P.leftKnee = -6;
        P.rightShoulder = -24; P.leftShoulder = 14;
        P.offsetX = 4; P.expression = 'focused';
        break;
      case 'slash_high':
        // weapon raised overhead, diagonal downswing
        P.rightShoulder = -150; P.rightElbow = -40;
        P.leftShoulder = -40; P.leftElbow = -20;
        P.torsoLean = 8; P.shoulderTilt = 10;
        P.rightHip = -12; P.leftHip = 18; P.leftKnee = 20;
        P.armReach = 1.15; P.expression = 'fierce';
        break;
      case 'slash_low':
        P.rightShoulder = 60; P.rightElbow = 30;
        P.leftShoulder = -30; P.leftElbow = -10;
        P.torsoLean = -10; P.shoulderTilt = -8;
        P.rightKnee = 28; P.leftHip = -16;
        P.bodyDrop = 4; P.armReach = 1.1; P.expression = 'fierce';
        break;
      case 'thrust':
        P.rightShoulder = 90; P.rightElbow = 0;
        P.leftShoulder = -60; P.leftElbow = -30;
        P.torsoTwist = 20; P.torsoLean = 6;
        P.rightHip = -8; P.leftHip = 16; P.leftKnee = 24;
        P.armReach = 1.3; P.expression = 'focused';
        break;
      case 'block':
        P.rightShoulder = -70; P.rightElbow = -80;
        P.leftShoulder = -90; P.leftElbow = -70;
        P.shoulderTilt = -6; P.bodyDrop = 2;
        P.rightKnee = 16; P.leftKnee = 10;
        P.expression = 'focused';
        break;
      case 'dodge':
        P.torsoLean = -22; P.bodyDrop = 10; P.offsetX = -8;
        P.rightShoulder = 40; P.leftShoulder = -20;
        P.rightKnee = 40; P.leftKnee = 30;
        P.headTilt = -12; P.expression = 'pained';
        break;
      case 'cast':
        P.rightShoulder = -120; P.rightElbow = -20;
        P.leftShoulder = -30; P.leftElbow = -10;
        P.torsoTwist = 8; P.expression = 'focused';
        break;
      case 'injured':
        P.torsoLean = -10; P.bodyDrop = 8; P.offsetX = -3;
        P.rightShoulder = 30; P.rightElbow = 50;
        P.leftShoulder = -20; P.leftElbow = -10;
        P.rightKnee = 24; P.leftKnee = 18;
        P.headTilt = -8; P.headOffsetY = 3; P.expression = 'pained';
        break;
    }
    return P;
  }

  // ============================================
  // BODY PART RENDERERS
  // ============================================

  private renderLeg(d: BodyDims, p: Palette, app: ParsedAppearance, P: any, side: 'front' | 'back'): string {
    // 'front' leg = right (positive x), 'back' = left (negative x)
    const dir = side === 'front' ? 1 : -1;
    const hipAngle = (side === 'front' ? P.rightHip : P.leftHip) * Math.PI / 180;
    const kneeAngle = (side === 'front' ? P.rightKnee : P.leftKnee) * Math.PI / 180;
    const hipX = dir * d.hipW * 0.6;
    const hipY = 0;

    // Thigh
    const kneeX = hipX + Math.sin(hipAngle) * d.thigh * dir;
    const kneeY = hipY + Math.cos(hipAngle) * d.thigh;
    // Shin
    const ankleX = kneeX + Math.sin(hipAngle + kneeAngle) * d.shin * dir;
    const ankleY = kneeY + Math.cos(hipAngle + kneeAngle) * d.shin;

    const skinColor = app.skinTone || p.skin;
    const clothColor = app.clothingColor;
    // Lower-leg wraps (cloth/greaves)
    const wrap = app.clothingType === 'warrior_tunic' ? p.accentDim : clothColor;

    return `
        <g opacity="${side === 'back' ? 0.92 : 1}">
          <path d="M ${hipX.toFixed(2)},${hipY.toFixed(2)} Q ${kneeX.toFixed(2)},${((hipY + kneeY) / 2).toFixed(2)} ${kneeX.toFixed(2)},${kneeY.toFixed(2)} Q ${ankleX.toFixed(2)},${((kneeY + ankleY) / 2).toFixed(2)} ${ankleX.toFixed(2)},${ankleY.toFixed(2)}" stroke="${skinColor}" stroke-width="${d.legThick}" stroke-linecap="round" fill="none"/>
          <path d="M ${hipX.toFixed(2)},${(hipY + 4).toFixed(2)} Q ${kneeX.toFixed(2)},${((hipY + kneeY) / 2 + 4).toFixed(2)} ${kneeX.toFixed(2)},${(kneeY + 2).toFixed(2)}" stroke="${wrap}" stroke-width="${(d.legThick + 1).toFixed(2)}" stroke-linecap="round" fill="none" opacity="0.85"/>
          <!-- knee -->
          <circle cx="${kneeX.toFixed(2)}" cy="${kneeY.toFixed(2)}" r="${(d.legThick * 0.55).toFixed(2)}" fill="${skinColor}"/>
          <!-- foot -->
          <path d="M ${ankleX.toFixed(2)},${ankleY.toFixed(2)} l ${(dir * 10).toFixed(2)},2 l ${(dir * 4).toFixed(2)},-2 l ${(dir * -2).toFixed(2)},-3 z" fill="${p.bg2}" stroke="${p.accentDim}" stroke-width="0.6"/>
        </g>`;
  }

  private renderTorso(d: BodyDims, p: Palette, app: ParsedAppearance, P: any): string {
    // Torso: shoulders -> waist -> hips, shaped with cubic curves
    const sL = -d.shoulderW + Math.tan(P.shoulderTilt * Math.PI / 180) * d.torsoTop * 0.2;
    const sR = d.shoulderW - Math.tan(P.shoulderTilt * Math.PI / 180) * d.torsoTop * 0.2;
    const wL = -d.waistW;
    const wR = d.waistW;
    const hL = -d.hipW;
    const hR = d.hipW;
    const top = d.torsoTop;
    const waist = d.torsoWaist;
    const hip = d.hipY;
    const lean = P.torsoLean * Math.PI / 180;
    const lx = Math.sin(lean) * 6; // lean shift

    const torsoFill = app.clothingColor;
    const torsoStroke = p.accent;
    // robe extends below hips
    const robeExt = (app.clothingType === 'robe' || app.clothingType === 'mage_robe' || app.clothingType === 'monk_robe')
      ? `<path d="M ${(hL - 6).toFixed(2)},${hip.toFixed(2)} Q ${(hL - 10).toFixed(2)},22 ${(hL - 4).toFixed(2)},${(d.legLen + 6).toFixed(2)} L ${(hR + 4).toFixed(2)},${(d.legLen + 6).toFixed(2)} Q ${(hR + 10).toFixed(2)},22 ${hR.toFixed(2)},${hip.toFixed(2)} Z" fill="${torsoFill}" opacity="0.92"/>`
      : '';

    return `
        <g transform="rotate(${P.torsoTwist.toFixed(2)}) translate(${lx.toFixed(2)},0)">
          <path d="M ${sL.toFixed(2)},${top.toFixed(2)}
                   C ${sL.toFixed(2)},${((top + waist) / 2).toFixed(2)} ${wL.toFixed(2)},${((top + waist) / 2).toFixed(2)} ${wL.toFixed(2)},${waist.toFixed(2)}
                   C ${wL.toFixed(2)},${((waist + hip) / 2).toFixed(2)} ${hL.toFixed(2)},${((waist + hip) / 2).toFixed(2)} ${hL.toFixed(2)},${hip.toFixed(2)}
                   L ${hR.toFixed(2)},${hip.toFixed(2)}
                   C ${hR.toFixed(2)},${((waist + hip) / 2).toFixed(2)} ${wR.toFixed(2)},${((waist + hip) / 2).toFixed(2)} ${wR.toFixed(2)},${waist.toFixed(2)}
                   C ${wR.toFixed(2)},${((top + waist) / 2).toFixed(2)} ${sR.toFixed(2)},${((top + waist) / 2).toFixed(2)} ${sR.toFixed(2)},${top.toFixed(2)} Z"
                fill="${torsoFill}" stroke="${torsoStroke}" stroke-width="1.4"/>
          ${robeExt}
          <!-- chest shading -->
          <path d="M ${((sL + wL) / 2).toFixed(2)},${(top + 6).toFixed(2)} Q 0,${((top + waist) / 2).toFixed(2)} ${((sR + wR) / 2).toFixed(2)},${(top + 6).toFixed(2)}" stroke="${p.bg2}" stroke-width="2" fill="none" opacity="0.4"/>
          <!-- belt -->
          <rect x="${(wL - 1).toFixed(2)}" y="${(waist - 2).toFixed(2)}" width="${(wR - wL + 2).toFixed(2)}" height="4" fill="${p.accentDim}" stroke="${p.accent}" stroke-width="0.5"/>
        </g>`;
  }

  private renderArm(d: BodyDims, p: Palette, app: ParsedAppearance, P: any, side: 'left' | 'right'): string {
    const isRight = side === 'right';
    const dir = isRight ? 1 : -1;
    const shoulderAngle = (isRight ? P.rightShoulder : P.leftShoulder) * Math.PI / 180;
    const elbowAngle = (isRight ? P.rightElbow : P.leftElbow) * Math.PI / 180;
    // shoulder anchor (on shoulder line, influenced by shoulderTilt)
    const sx = dir * d.shoulderW + Math.tan(P.shoulderTilt * Math.PI / 180) * d.torsoTop * (isRight ? -0.3 : 0.3);
    const sy = d.torsoTop + 2;
    const reach = P.armReach || 1;
    // upper arm direction: 0 deg = straight down
    const ex = sx + Math.sin(shoulderAngle) * d.upperArm * reach * dir;
    const ey = sy + Math.cos(shoulderAngle) * d.upperArm;
    const wx = ex + Math.sin(shoulderAngle + elbowAngle) * d.foreArm * reach * dir;
    const wy = ey + Math.cos(shoulderAngle + elbowAngle) * d.foreArm;

    const sleeveColor = app.clothingColor;
    const skin = app.skinTone || p.skin;
    const sleeveLen = d.upperArm * 0.7; // sleeve covers upper arm
    const sleeveEndY = sy + Math.cos(shoulderAngle) * sleeveLen;
    const sleeveEndX = sx + Math.sin(shoulderAngle) * sleeveLen * dir;

    return `
        <g opacity="${isRight ? 1 : 0.95}">
          <!-- upper arm (sleeve) -->
          <path d="M ${sx.toFixed(2)},${sy.toFixed(2)} L ${sleeveEndX.toFixed(2)},${sleeveEndY.toFixed(2)}" stroke="${sleeveColor}" stroke-width="${(d.armThick + 2).toFixed(2)}" stroke-linecap="round"/>
          <!-- forearm (skin) -->
          <path d="M ${sleeveEndX.toFixed(2)},${sleeveEndY.toFixed(2)} L ${ex.toFixed(2)},${ey.toFixed(2)} L ${wx.toFixed(2)},${wy.toFixed(2)}" stroke="${skin}" stroke-width="${d.armThick.toFixed(2)}" stroke-linecap="round" fill="none"/>
          <!-- elbow -->
          <circle cx="${ex.toFixed(2)}" cy="${ey.toFixed(2)}" r="${(d.armThick * 0.55).toFixed(2)}" fill="${skin}"/>
          <!-- hand -->
          <ellipse cx="${wx.toFixed(2)}" cy="${wy.toFixed(2)}" rx="${(d.armThick * 0.7).toFixed(2)}" ry="${(d.armThick * 0.9).toFixed(2)}" fill="${skin}" stroke="${p.skinDim}" stroke-width="0.4" transform="rotate(${(shoulderAngle + elbowAngle) * 180 / Math.PI} ${wx.toFixed(2)} ${wy.toFixed(2)})"/>
        </g>`;
  }

  private renderHead(d: BodyDims, p: Palette, app: ParsedAppearance, P: any): string {
    const headX = P.headOffsetX || 0;
    const headY = (d.torsoTop - d.neckW - d.headR) + (P.headOffsetY || 0);
    const r = d.headR;
    const skin = app.skinTone || p.skin;
    const turn = P.headTurn || 0;
    const tilt = P.headTilt || 0;

    // Jaw: a path that makes the circle into a jawed head
    const jaw = `<path d="M ${(-r * 0.9).toFixed(2)},${(-r * 0.1).toFixed(2)}
      Q ${(-r * 0.95).toFixed(2)},${(r * 0.55).toFixed(2)} 0,${(r * 0.78).toFixed(2)}
      Q ${(r * 0.95).toFixed(2)},${(r * 0.55).toFixed(2)} ${(r * 0.9).toFixed(2)},${(-r * 0.1).toFixed(2)}
      Q ${(r * 0.7).toFixed(2)},${(-r * 1.05).toFixed(2)} 0,${(-r * 1.1).toFixed(2)}
      Q ${(-r * 0.7).toFixed(2)},${(-r * 1.05).toFixed(2)} ${(-r * 0.9).toFixed(2)},${(-r * 0.1).toFixed(2)} Z"
      fill="${skin}" stroke="${p.skinDim}" stroke-width="0.6"/>`;

    // neck (relative to head center; group is translated to headY)
    const neckTop = r * 0.7;
    const neckBottomRel = d.torsoTop - headY; // relative distance from head center to torso top
    const neck = `<rect x="${(-d.neckW / 2).toFixed(2)}" y="${neckTop.toFixed(2)}" width="${d.neckW.toFixed(2)}" height="${(neckBottomRel - neckTop).toFixed(2)}" fill="${skin}" stroke="${p.skinDim}" stroke-width="0.4"/>`;

    // Hair by style
    const hair = this.renderHair(d, p, app, r);

    // Face: eyes + brows + mouth, expression-driven
    const face = this.renderFace(d, p, app, r, P.expression);

    // beard
    const beard = app.features.includes('beard')
      ? `<path d="M ${(-r * 0.5).toFixed(2)},${(r * 0.3).toFixed(2)} Q 0,${(r * 1.0).toFixed(2)} ${(r * 0.5).toFixed(2)},${(r * 0.3).toFixed(2)} Q 0,${(r * 0.7).toFixed(2)} ${(-r * 0.5).toFixed(2)},${(r * 0.3).toFixed(2)} Z" fill="${app.hairColor}" opacity="0.85"/>`
      : '';

    // eyepatch
    const eyepatch = app.features.includes('eyepatch')
      ? `<ellipse cx="${(r * 0.35).toFixed(2)}" cy="${(-r * 0.05).toFixed(2)}" rx="${(r * 0.32).toFixed(2)}" ry="${(r * 0.22).toFixed(2)}" fill="${p.bg2}" stroke="${p.accentDim}" stroke-width="0.5"/><path d="M ${(r * 0.05).toFixed(2)},${(-r * 0.25).toFixed(2)} L ${(r * 0.65).toFixed(2)},${(r * 0.15).toFixed(2)}" stroke="${p.accentDim}" stroke-width="0.6"/>`
      : '';

    return `
        <g transform="translate(${headX.toFixed(2)},${headY.toFixed(2)}) rotate(${(turn * 0.35).toFixed(2)}) rotate(${tilt.toFixed(2)})">
          ${neck}
          ${jaw}
          ${face}
          ${beard}
          ${eyepatch}
          ${hair}
        </g>`;
  }

  private renderHair(d: BodyDims, p: Palette, app: ParsedAppearance, r: number): string {
    const c = app.hairColor;
    const sw = 1.4;
    switch (app.hairStyle) {
      case 'shaved_sides':
        return `<path d="M ${(-r * 0.9).toFixed(2)},${(-r * 0.3).toFixed(2)} Q 0,${(-r * 1.25).toFixed(2)} ${(r * 0.9).toFixed(2)},${(-r * 0.3).toFixed(2)} L ${(r * 0.7).toFixed(2)},${(-r * 0.55).toFixed(2)} Q 0,${(-r * 1.0).toFixed(2)} ${(-r * 0.7).toFixed(2)},${(-r * 0.55).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}"/>`;
      case 'topknot':
        return `<path d="M ${(-r * 0.92).toFixed(2)},${(-r * 0.1).toFixed(2)} Q 0,${(-r * 1.2).toFixed(2)} ${(r * 0.92).toFixed(2)},${(-r * 0.1).toFixed(2)} L ${(r * 0.85).toFixed(2)},${(r * 0.1).toFixed(2)} Q 0,${(-r * 0.85).toFixed(2)} ${(-r * 0.85).toFixed(2)},${(r * 0.1).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}"/>
          <ellipse cx="0" cy="${(-r * 1.15).toFixed(2)}" rx="${(r * 0.28).toFixed(2)}" ry="${(r * 0.45).toFixed(2)}" fill="${c}"/>
          <rect x="${(-r * 0.1).toFixed(2)}" y="${(-r * 1.0).toFixed(2)}" width="${(r * 0.2).toFixed(2)}" height="${(r * 0.18).toFixed(2)}" fill="${p.accentDim}"/>`;
      case 'long_flow':
        return `<path d="M ${(-r * 1.0).toFixed(2)},${(r * 0.1).toFixed(2)} Q ${(-r * 1.4).toFixed(2)},${(-r * 0.6).toFixed(2)} ${(-r * 0.95).toFixed(2)},${(-r * 1.1).toFixed(2)} Q 0,${(-r * 1.35).toFixed(2)} ${(r * 0.95).toFixed(2)},${(-r * 1.1).toFixed(2)} Q ${(r * 1.4).toFixed(2)},${(-r * 0.6).toFixed(2)} ${(r * 1.0).toFixed(2)},${(r * 0.1).toFixed(2)} Q ${(r * 1.1).toFixed(2)},${(r * 1.6).toFixed(2)} ${(r * 0.6).toFixed(2)},${(r * 2.2).toFixed(2)} Q 0,${(r * 2.0).toFixed(2)} ${(-r * 0.6).toFixed(2)},${(r * 2.2).toFixed(2)} Q ${(-r * 1.1).toFixed(2)},${(r * 1.6).toFixed(2)} ${(-r * 1.0).toFixed(2)},${(r * 0.1).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}" opacity="0.95"/>`;
      case 'braided':
        return `<path d="M ${(-r * 0.92).toFixed(2)},${(-r * 0.1).toFixed(2)} Q 0,${(-r * 1.25).toFixed(2)} ${(r * 0.92).toFixed(2)},${(-r * 0.1).toFixed(2)} L ${(r * 0.85).toFixed(2)},${(r * 0.1).toFixed(2)} Q 0,${(-r * 0.85).toFixed(2)} ${(-r * 0.85).toFixed(2)},${(r * 0.1).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}"/>
          <g transform="translate(${(r * 0.55).toFixed(2)},${(r * 0.3).toFixed(2)}) rotate(15)">
            <rect x="${(-r * 0.12).toFixed(2)}" y="0" width="${(r * 0.24).toFixed(2)}" height="${(r * 1.3).toFixed(2)}" fill="${c}"/>
            <line x1="${(-r * 0.12).toFixed(2)}" y1="${(r * 0.25).toFixed(2)}" x2="${(r * 0.12).toFixed(2)}" y2="${(r * 0.25).toFixed(2)}" stroke="${p.bg2}" stroke-width="0.6"/>
            <line x1="${(-r * 0.12).toFixed(2)}" y1="${(r * 0.55).toFixed(2)}" x2="${(r * 0.12).toFixed(2)}" y2="${(r * 0.55).toFixed(2)}" stroke="${p.bg2}" stroke-width="0.6"/>
            <line x1="${(-r * 0.12).toFixed(2)}" y1="${(r * 0.85).toFixed(2)}" x2="${(r * 0.12).toFixed(2)}" y2="${(r * 0.85).toFixed(2)}" stroke="${p.bg2}" stroke-width="0.6"/>
          </g>`;
      case 'wild':
        return `<path d="M ${(-r * 1.0).toFixed(2)},${(-r * 0.1).toFixed(2)} L ${(-r * 0.7).toFixed(2)},${(-r * 1.3).toFixed(2)} L ${(-r * 0.3).toFixed(2)},${(-r * 1.15).toFixed(2)} L 0,${(-r * 1.35).toFixed(2)} L ${(r * 0.3).toFixed(2)},${(-r * 1.15).toFixed(2)} L ${(r * 0.7).toFixed(2)},${(-r * 1.3).toFixed(2)} L ${(r * 1.0).toFixed(2)},${(-r * 0.1).toFixed(2)} Q ${(r * 0.6).toFixed(2)},${(-r * 0.5).toFixed(2)} 0,${(-r * 0.55).toFixed(2)} Q ${(-r * 0.6).toFixed(2)},${(-r * 0.5).toFixed(2)} ${(-r * 1.0).toFixed(2)},${(-r * 0.1).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}"/>`;
      case 'hooded':
        return `<path d="M ${(-r * 1.25).toFixed(2)},${(r * 0.4).toFixed(2)} Q ${(-r * 1.5).toFixed(2)},${(-r * 0.8).toFixed(2)} 0,${(-r * 1.5).toFixed(2)} Q ${(r * 1.5).toFixed(2)},${(-r * 0.8).toFixed(2)} ${(r * 1.25).toFixed(2)},${(r * 0.4).toFixed(2)} Q ${(r * 0.9).toFixed(2)},${(r * 0.1).toFixed(2)} 0,${(r * 0.2).toFixed(2)} Q ${(-r * 0.9).toFixed(2)},${(r * 0.1).toFixed(2)} ${(-r * 1.25).toFixed(2)},${(r * 0.4).toFixed(2)} Z" fill="${app.clothingColor}" stroke="${p.accent}" stroke-width="${sw}"/>
          <ellipse cx="0" cy="${(-r * 0.2).toFixed(2)}" rx="${(r * 0.95).toFixed(2)}" ry="${(r * 1.05).toFixed(2)}" fill="${p.bg}"/>`;
      case 'short_crop':
      default:
        return `<path d="M ${(-r * 0.92).toFixed(2)},${(-r * 0.15).toFixed(2)} Q 0,${(-r * 1.25).toFixed(2)} ${(r * 0.92).toFixed(2)},${(-r * 0.15).toFixed(2)} L ${(r * 0.8).toFixed(2)},${(r * 0.05).toFixed(2)} Q 0,${(-r * 0.85).toFixed(2)} ${(-r * 0.8).toFixed(2)},${(r * 0.05).toFixed(2)} Z" fill="${c}" stroke="${p.bg2}" stroke-width="${sw}"/>`;
    }
  }

  private renderFace(d: BodyDims, p: Palette, app: ParsedAppearance, r: number, expression: string): string {
    const eyeY = -r * 0.05;
    const eyeDX = r * 0.38;
    const eyeR = r * 0.13;
    const accent = app.features.includes('glow') ? p.accent : p.bg2;

    let brow = '';
    let mouth = '';
    switch (expression) {
      case 'fierce':
        brow = `<path d="M ${(-eyeDX - r * 0.2).toFixed(2)},${(eyeY - r * 0.25).toFixed(2)} L ${(-eyeDX + r * 0.15).toFixed(2)},${(eyeY - r * 0.1).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>
                <path d="M ${(eyeDX - r * 0.15).toFixed(2)},${(eyeY - r * 0.1).toFixed(2)} L ${(eyeDX + r * 0.2).toFixed(2)},${(eyeY - r * 0.25).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>`;
        mouth = `<path d="M ${(-r * 0.25).toFixed(2)},${(r * 0.42).toFixed(2)} L ${(r * 0.25).toFixed(2)},${(r * 0.42).toFixed(2)}" stroke="${p.text}" stroke-width="1.2" stroke-linecap="round"/>`;
        break;
      case 'pained':
        brow = `<path d="M ${(-eyeDX - r * 0.2).toFixed(2)},${(eyeY - r * 0.1).toFixed(2)} L ${(-eyeDX + r * 0.15).toFixed(2)},${(eyeY - r * 0.28).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>
                <path d="M ${(eyeDX - r * 0.15).toFixed(2)},${(eyeY - r * 0.28).toFixed(2)} L ${(eyeDX + r * 0.2).toFixed(2)},${(eyeY - r * 0.1).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>`;
        mouth = `<path d="M ${(-r * 0.2).toFixed(2)},${(r * 0.5).toFixed(2)} Q 0,${(r * 0.3).toFixed(2)} ${(r * 0.2).toFixed(2)},${(r * 0.5).toFixed(2)}" stroke="${p.text}" stroke-width="1.2" fill="none"/>`;
        break;
      case 'focused':
        brow = `<line x1="${(-eyeDX - r * 0.18).toFixed(2)}" y1="${(eyeY - r * 0.2).toFixed(2)}" x2="${(-eyeDX + r * 0.12).toFixed(2)}" y2="${(eyeY - r * 0.2).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>
                <line x1="${(eyeDX - r * 0.12).toFixed(2)}" y1="${(eyeY - r * 0.2).toFixed(2)}" x2="${(eyeDX + r * 0.18).toFixed(2)}" y2="${(eyeY - r * 0.2).toFixed(2)}" stroke="${p.textDim}" stroke-width="1.1"/>`;
        mouth = `<line x1="${(-r * 0.18).toFixed(2)}" y1="${(r * 0.45).toFixed(2)}" x2="${(r * 0.18).toFixed(2)}" y2="${(r * 0.45).toFixed(2)}" stroke="${p.text}" stroke-width="1.1" stroke-linecap="round"/>`;
        break;
      case 'neutral':
      default:
        mouth = `<line x1="${(-r * 0.15).toFixed(2)}" y1="${(r * 0.45).toFixed(2)}" x2="${(r * 0.15).toFixed(2)}" y2="${(r * 0.45).toFixed(2)}" stroke="${p.text}" stroke-width="1" stroke-linecap="round"/>`;
        break;
    }

    const glowFilter = app.features.includes('glow') ? ' filter="url(#softGlow)"' : '';
    return `${brow}
      <ellipse cx="${(-eyeDX).toFixed(2)}" cy="${eyeY.toFixed(2)}" rx="${eyeR.toFixed(2)}" ry="${(eyeR * 1.1).toFixed(2)}" fill="${accent}"${glowFilter}/>
      <ellipse cx="${eyeDX.toFixed(2)}" cy="${eyeY.toFixed(2)}" rx="${eyeR.toFixed(2)}" ry="${(eyeR * 1.1).toFixed(2)}" fill="${accent}"${glowFilter}/>
      <circle cx="${(-eyeDX).toFixed(2)}" cy="${eyeY.toFixed(2)}" r="${(eyeR * 0.4).toFixed(2)}" fill="${p.bg}"/>
      <circle cx="${eyeDX.toFixed(2)}" cy="${eyeY.toFixed(2)}" r="${(eyeR * 0.4).toFixed(2)}" fill="${p.bg}"/>
      <path d="M 0,${(r * 0.18).toFixed(2)} L 0,${(r * 0.32).toFixed(2)}" stroke="${p.skinDim}" stroke-width="0.5"/>
      ${mouth}`;
  }

  private renderFeatures(d: BodyDims, p: Palette, app: ParsedAppearance, P: any): string {
    let out = '';
    if (app.features.includes('glow')) {
      out += `<circle cx="0" cy="${(d.torsoTop + d.torsoWaist) / 2}" r="${Math.max(d.shoulderW, d.hipW) * 1.4}" fill="${p.accent}" opacity="0.06"/>`;
    }
    if (app.features.includes('scar')) {
      out += `<path d="M ${(-d.shoulderW * 0.4).toFixed(2)},${(d.torsoTop + 8).toFixed(2)} l 4,16" stroke="${p.textDim}" stroke-width="1" opacity="0.8"/>`;
    }
    if (app.features.includes('markings')) {
      out += `<path d="M ${(-d.waistW).toFixed(2)},${(d.torsoWaist + 4).toFixed(2)} q ${d.waistW.toFixed(2)},8 ${d.waistW.toFixed(2)},0" stroke="${p.accent}" stroke-width="0.8" fill="none" opacity="0.6"/>`;
      out += `<circle cx="0" cy="${(d.torsoTop + 4).toFixed(2)}" r="2.5" fill="${p.accent}" opacity="0.7"/>`;
    }
    if (app.features.includes('horns')) {
      out += `<path d="M ${(-d.headR * 0.6).toFixed(2)},${(d.torsoTop - d.neckW - d.headR * 0.7).toFixed(2)} q ${(-6).toFixed(2)},${(-14).toFixed(2)} 2,${(-18).toFixed(2)}" stroke="${p.skinDim}" stroke-width="3" fill="none"/>`;
      out += `<path d="M ${(d.headR * 0.6).toFixed(2)},${(d.torsoTop - d.neckW - d.headR * 0.7).toFixed(2)} q 6,${(-14).toFixed(2)} ${(-2).toFixed(2)},${(-18).toFixed(2)}" stroke="${p.skinDim}" stroke-width="3" fill="none"/>`;
    }
    return out;
  }

  private renderClothing(d: BodyDims, p: Palette, app: ParsedAppearance, P: any): string {
    let out = '';
    // collar/lapels for robes
    if (app.clothingType === 'robe' || app.clothingType === 'monk_robe' || app.clothingType === 'mage_robe') {
      out += `<path d="M ${(-d.neckW / 2 - 1).toFixed(2)},${d.torsoTop} L ${(-d.shoulderW * 0.3).toFixed(2)},${(d.torsoWaist).toFixed(2)} L 0,${(d.torsoTop + 4).toFixed(2)} L ${(d.shoulderW * 0.3).toFixed(2)},${(d.torsoWaist).toFixed(2)} L ${(d.neckW / 2 + 1).toFixed(2)},${d.torsoTop}" stroke="${p.accent}" stroke-width="1" fill="${p.bg2}" opacity="0.6"/>`;
    }
    if (app.clothingType === 'warrior_tunic') {
      // chest plate
      out += `<path d="M ${(-d.shoulderW * 0.85).toFixed(2)},${(d.torsoTop + 2).toFixed(2)} L ${(d.shoulderW * 0.85).toFixed(2)},${(d.torsoTop + 2).toFixed(2)} L ${(d.waistW * 0.8).toFixed(2)},${(d.torsoWaist).toFixed(2)} L ${(-d.waistW * 0.8).toFixed(2)},${(d.torsoWaist).toFixed(2)} Z" fill="${p.accentDim}" stroke="${p.accent}" stroke-width="0.8" opacity="0.55"/>`;
    }
    return out;
  }

  // ============================================
  // EQUIPMENT RENDERER
  // ============================================

  private renderEquipment(slot: EquipmentSlot, p: Palette, rng: Rng, options?: EquipmentArtOptions): string {
    const category = (options?.category || '').toLowerCase();
    const rarity = (options?.rarity || 'common').toLowerCase();
    const legendary = rarity === 'legendary' || rarity === 'mythic';
    const glow = legendary ? ` filter="url(#softGlow)"` : '';
    const accent = legendary ? p.accent : p.accentDim;

    switch (slot) {
      case 'weapon':
        return this.renderWeapon(category, p, rng, options, glow, accent, legendary);
      case 'head':
        return this.renderHeadgear(category, p, rng, options, glow, accent, legendary);
      case 'body':
        return this.renderBodyArmor(category, p, rng, options, glow, accent, legendary);
      case 'offhand':
        return this.renderShield(category, p, rng, options, glow, accent, legendary);
      case 'accessory':
        return this.renderAccessory(category, p, rng, options, glow, accent, legendary);
      default:
        return '';
    }
  }

  private renderWeapon(cat: string, p: Palette, rng: Rng, o: EquipmentArtOptions | undefined, glow: string, accent: string, legendary: boolean): string {
    const name = (o?.itemName || 'weapon').toLowerCase();
    // Pick weapon type from category/itemName keywords
    let type = 'sword';
    if (/sword|blade|saber|jian|dao|katana|scimitar|rapier/.test(name + cat)) type = 'sword';
    else if (/axe|hatchet|cleaver/.test(name + cat)) type = 'axe';
    else if (/staff|wand|scepter|cane|rod|spear-staff/.test(name + cat)) type = 'staff';
    else if (/spear|lance|pike|halberd|glaive|naginata|javelin/.test(name + cat)) type = 'spear';
    else if (/bow|longbow|crossbow/.test(name + cat)) type = 'bow';
    else if (/dagger|knife|kunai|short/.test(name + cat)) type = 'dagger';
    else if (/chain|whip|flail|rope/.test(name + cat)) type = 'chain';
    else type = rng.pick(['sword', 'spear', 'staff', 'axe', 'bow']);

    // Weapon drawn in right hand area (origin at 0,0 = hand). Pointing up/forward.
    const blade = p.accent;
    const grip = p.bg2;
    switch (type) {
      case 'sword':
        return `<g${glow}>
          <rect x="-1.5" y="-2" width="3" height="34" fill="${grip}" rx="1"/>
          <rect x="-8" y="-2" width="16" height="3" fill="${accent}"/>
          <circle cx="0" cy="-3" r="2.5" fill="${accent}"/>
          <path d="M -2,-6 L 2,-6 L 1,-44 L 0,-50 L -1,-44 Z" fill="${blade}" stroke="${accent}" stroke-width="0.5"/>
          <path d="M 0,-6 L 0,-50" stroke="${p.bg}" stroke-width="0.4" opacity="0.5"/>
          ${legendary ? `<circle cx="0" cy="-30" r="1.5" fill="${p.accent}" opacity="0.9"/>` : ''}
        </g>`;
      case 'dagger':
        return `<g${glow}>
          <rect x="-1.2" y="0" width="2.4" height="14" fill="${grip}" rx="1"/>
          <rect x="-6" y="0" width="12" height="2.5" fill="${accent}"/>
          <path d="M -1.5,-2 L 1.5,-2 L 1,-20 L 0,-24 L -1,-20 Z" fill="${blade}"/>
        </g>`;
      case 'axe':
        return `<g${glow}>
          <rect x="-1.5" y="-2" width="3" height="40" fill="${grip}" rx="1"/>
          <path d="M 1.5,-2 Q 16,-6 16,-14 Q 16,-20 2,-18 L 1.5,-2 Z" fill="${accent}" stroke="${p.bg2}" stroke-width="0.5"/>
          <path d="M -1.5,-2 Q -12,-8 -10,-15 Q -8,-20 -1.5,-16" fill="${accent}" stroke="${p.bg2}" stroke-width="0.5" opacity="0.85"/>
        </g>`;
      case 'spear':
        return `<g${glow}>
          <rect x="-1" y="-2" width="2" height="52" fill="${grip}" rx="1"/>
          <path d="M -4,-2 L 4,-2 L 1,-16 L 0,-22 L -1,-16 Z" fill="${blade}" stroke="${accent}" stroke-width="0.5"/>
          <circle cx="0" cy="48" r="2" fill="${accent}"/>
          ${legendary ? `<path d="M -3,-8 L 3,-8" stroke="${p.accent}" stroke-width="0.8" opacity="0.8"/>` : ''}
        </g>`;
      case 'staff':
        return `<g${glow}>
          <rect x="-1.5" y="-8" width="3" height="60" fill="${grip}" rx="1"/>
          <circle cx="0" cy="-14" r="5" fill="${accent}" opacity="0.85" stroke="${p.bg2}" stroke-width="0.5"/>
          <circle cx="0" cy="-14" r="3" fill="${blade}" opacity="0.9"/>
          ${legendary ? `<circle cx="0" cy="-14" r="7" fill="none" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>` : ''}
          <path d="M -2,-12 q 3,-3 4,0 M 2,-12 q -3,-3 -4,0" stroke="${p.accent}" stroke-width="0.6" fill="none" opacity="0.7"/>
        </g>`;
      case 'bow':
        return `<g${glow}>
          <path d="M 8,-44 Q -12,-22 8,8" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
          <line x1="8" y1="-44" x2="8" y2="8" stroke="${p.text}" stroke-width="0.6" opacity="0.8"/>
          <circle cx="8" cy="-44" r="1.5" fill="${accent}"/>
          <circle cx="8" cy="8" r="1.5" fill="${accent}"/>
        </g>`;
      case 'chain':
      default:
        return `<g${glow}>
          <rect x="-1.5" y="-2" width="3" height="20" fill="${grip}" rx="1"/>
          <circle cx="0" cy="20" r="4" fill="none" stroke="${accent}" stroke-width="2"/>
          <line x1="0" y1="20" x2="0" y2="34" stroke="${accent}" stroke-width="1.5"/>
          ${legendary ? `<circle cx="0" cy="20" r="6" fill="none" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>` : ''}
        </g>`;
    }
  }

  private renderHeadgear(cat: string, p: Palette, rng: Rng, o: EquipmentArtOptions | undefined, glow: string, accent: string, legendary: boolean): string {
    const name = (o?.itemName || '').toLowerCase();
    let type = 'helm';
    if (/horn|antler/.test(name + cat)) type = 'horned';
    else if (/hood|cowl|cloak/.test(name + cat)) type = 'hood';
    else if (/crown|circlet|diadem|tiara/.test(name + cat)) type = 'crown';
    else if (/mask|veil|face/.test(name + cat)) type = 'mask';
    // headgear sits at head: head center is at y ≈ -(torsoTop + neckW + headR) ≈ -81
    const hy = -82;
    const hr = 12;
    switch (type) {
      case 'horned':
        return `<g${glow}>
          <path d="M ${-hr * 0.7},${hy - hr * 0.5} q -6,-14 2,-20" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M ${hr * 0.7},${hy - hr * 0.5} q 6,-14 -2,-20" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M ${-hr},${hy + 2} Q ${-hr * 0.7},${hy - hr} 0,${hy - hr} Q ${hr * 0.7},${hy - hr} ${hr},${hy + 2} Z" fill="${accent}" opacity="0.4"/>
        </g>`;
      case 'hood':
        return `<g${glow}>
          <path d="M ${-hr * 1.4},${hy + hr * 0.8} Q ${-hr * 1.6},${hy - hr * 1.3} 0,${hy - hr * 1.5} Q ${hr * 1.6},${hy - hr * 1.3} ${hr * 1.4},${hy + hr * 0.8} Q ${hr * 0.8},${hy + hr * 0.2} 0,${hy + hr * 0.4} Q ${-hr * 0.8},${hy + hr * 0.2} ${-hr * 1.4},${hy + hr * 0.8} Z" fill="${p.cloth ? p.cloth[0] : p.bg2}" stroke="${accent}" stroke-width="1"/>
          <ellipse cx="0" cy="${hy - hr * 0.2}" rx="${hr * 0.85}" ry="${hr}" fill="${p.bg}"/>
        </g>`;
      case 'crown':
        return `<g${glow}>
          <path d="M ${-hr * 0.9},${hy - hr * 0.5} L ${-hr * 0.5},${hy - hr * 1.4} L ${-hr * 0.2},${hy - hr * 0.7} L 0,${hy - hr * 1.5} L ${hr * 0.2},${hy - hr * 0.7} L ${hr * 0.5},${hy - hr * 1.4} L ${hr * 0.9},${hy - hr * 0.5} L ${hr * 0.9},${hy - hr * 0.2} L ${-hr * 0.9},${hy - hr * 0.2} Z" fill="${p.accent}" stroke="${p.bg2}" stroke-width="0.5"/>
          ${legendary ? `<circle cx="0" cy="${hy - hr * 1.0}" r="1.6" fill="${p.accent}" opacity="0.95"/>` : ''}
        </g>`;
      case 'mask':
        return `<g${glow}>
          <path d="M ${-hr * 0.8},${hy - hr * 0.3} Q 0,${hy + hr * 0.7} ${hr * 0.8},${hy - hr * 0.3} Q 0,${hy - hr * 0.9} ${-hr * 0.8},${hy - hr * 0.3} Z" fill="${p.bg2}" stroke="${accent}" stroke-width="1" opacity="0.9"/>
          <line x1="${-hr * 0.4}" y1="${hy}" x2="${hr * 0.4}" y2="${hy}" stroke="${accent}" stroke-width="0.6"/>
        </g>`;
      case 'helm':
      default:
        return `<g${glow}>
          <path d="M ${-hr * 1.05},${hy + hr * 0.6} Q ${-hr * 1.1},${hy - hr * 1.1} 0,${hy - hr * 1.2} Q ${hr * 1.1},${hy - hr * 1.1} ${hr * 1.05},${hy + hr * 0.6} Z" fill="${accent}" stroke="${p.bg2}" stroke-width="1" opacity="0.75"/>
          <rect x="${-hr}" y="${hy - hr * 0.1}" width="${hr * 2}" height="4" fill="${p.bg2}" opacity="0.6"/>
          <path d="M 0,${hy - hr * 1.2} L 0,${hy + hr * 0.6}" stroke="${p.bg2}" stroke-width="0.5" opacity="0.4"/>
        </g>`;
    }
  }

  private renderBodyArmor(cat: string, p: Palette, rng: Rng, o: EquipmentArtOptions | undefined, glow: string, accent: string, legendary: boolean): string {
    const name = (o?.itemName || '').toLowerCase();
    let type = 'plate';
    if (/robe|cloak|garb|tunic/.test(name + cat)) type = 'robe';
    else if (/lamellar|scale|chain|mail/.test(name + cat)) type = 'lamellar';
    else if (/plate|armor|armour|breastplate|cuirass/.test(name + cat)) type = 'plate';
    // torso spans y from -62 (shoulder) to 0 (hip)
    const top = -62, waist = -30, hip = 0;
    const sW = 26, wW = 20, hW = 22;
    switch (type) {
      case 'robe':
        return `<g${glow}>
          <path d="M ${-sW},${top} C ${-sW},${(top + waist) / 2} ${-wW},${(top + waist) / 2} ${-wW},${waist} L ${-hW - 6},${hip + 36} L ${hW + 6},${hip + 36} L ${hW},${hip} C ${hW},${(waist + hip) / 2} ${wW},${(top + waist) / 2} ${sW},${top} Z" fill="${p.cloth ? p.cloth[0] : p.bg2}" stroke="${accent}" stroke-width="1" opacity="0.55"/>
        </g>`;
      case 'lamellar':
        return `<g${glow}>
          <path d="M ${-sW * 0.9},${top + 2} L ${sW * 0.9},${top + 2} L ${wW * 0.8},${waist} L ${-wW * 0.8},${waist} Z" fill="${accent}" stroke="${p.bg2}" stroke-width="0.8" opacity="0.6"/>
          ${Array.from({ length: 4 }, (_, i) => `<line x1="${-sW * 0.85 + i * 2}" y1="${top + 8 + i * 8}" x2="${sW * 0.85 - i * 2}" y2="${top + 8 + i * 8}" stroke="${p.bg2}" stroke-width="0.5" opacity="0.5"/>`).join('')}
        </g>`;
      case 'plate':
      default:
        return `<g${glow}>
          <path d="M ${-sW * 0.9},${top + 2} L ${sW * 0.9},${top + 2} L ${wW * 0.8},${waist} L ${-wW * 0.8},${waist} Z" fill="${accent}" stroke="${p.bg2}" stroke-width="1" opacity="0.7"/>
          <line x1="0" y1="${top + 4}" x2="0" y2="${waist}" stroke="${p.bg2}" stroke-width="0.6" opacity="0.4"/>
          <circle cx="0" cy="${(top + waist) / 2}" r="2" fill="${p.accent}" opacity="${legendary ? 0.95 : 0.6}"/>
        </g>`;
    }
  }

  private renderShield(cat: string, p: Palette, rng: Rng, o: EquipmentArtOptions | undefined, glow: string, accent: string, legendary: boolean): string {
    // offhand held at left: x ≈ -40, y ≈ -10 (forearm area)
    const cx = -40, cy = -10;
    const shape = rng.pick(['heater', 'round', 'kite']);
    if (shape === 'round') {
      return `<g${glow}>
        <circle cx="${cx}" cy="${cy}" r="16" fill="${accent}" stroke="${p.bg2}" stroke-width="1.5" opacity="0.65"/>
        <circle cx="${cx}" cy="${cy}" r="5" fill="${p.accent}" opacity="${legendary ? 0.95 : 0.7}"/>
        ${legendary ? `<circle cx="${cx}" cy="${cy}" r="19" fill="none" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>` : ''}
      </g>`;
    }
    if (shape === 'kite') {
      return `<g${glow}>
        <path d="M ${cx - 12},${cy - 16} L ${cx + 12},${cy - 16} L ${cx + 8},${cy + 30} L ${cx},${cy + 38} L ${cx - 8},${cy + 30} Z" fill="${accent}" stroke="${p.bg2}" stroke-width="1.5" opacity="0.65"/>
        <line x1="${cx}" y1="${cy - 14}" x2="${cx}" y2="${cy + 30}" stroke="${p.bg2}" stroke-width="0.5" opacity="0.4"/>
      </g>`;
    }
    // heater (default)
    return `<g${glow}>
      <path d="M ${cx - 14},${cy - 18} L ${cx + 14},${cy - 18} L ${cx + 14},${cy + 4} Q ${cx + 14},${cy + 22} ${cx},${cy + 26} Q ${cx - 14},${cy + 22} ${cx - 14},${cy + 4} Z" fill="${accent}" stroke="${p.bg2}" stroke-width="1.5" opacity="0.65"/>
      <path d="M ${cx - 6},${cy - 8} L ${cx + 6},${cy - 8} L ${cx + 6},${cy + 4} Q ${cx + 6},${cy + 12} ${cx},${cy + 14} Q ${cx - 6},${cy + 12} ${cx - 6},${cy + 4} Z" fill="${p.accent}" opacity="${legendary ? 0.95 : 0.5}"/>
    </g>`;
  }

  private renderAccessory(cat: string, p: Palette, rng: Rng, o: EquipmentArtOptions | undefined, glow: string, accent: string, legendary: boolean): string {
    // amulet at chest
    const y = -42;
    return `<g${glow}>
      <line x1="-8" y1="${y - 6}" x2="8" y2="${y - 6}" stroke="${accent}" stroke-width="0.6" opacity="0.7"/>
      <circle cx="0" cy="${y}" r="4" fill="${p.accent}" opacity="${legendary ? 0.95 : 0.7}" stroke="${p.bg2}" stroke-width="0.5"/>
      ${legendary ? `<circle cx="0" cy="${y}" r="7" fill="none" stroke="${p.accent}" stroke-width="0.5" opacity="0.4"/>` : ''}
    </g>`;
  }

  // ============================================
  // LOCATION BACKGROUND (3-layer depth)
  // ============================================

  private renderLocation(p: Palette, realm: string, terrain: string, timeOfDay: string, rng: Rng): string {
    const isNight = timeOfDay === 'midnight' || timeOfDay === 'dusk';
    const skyTop = isNight ? '#050510' : p.sky;
    const skyBot = isNight ? '#0a0a14' : p.bg;
    const farTint = isNight ? 'rgba(20,30,60,0.5)' : 'rgba(120,140,170,0.25)';
    const sunOrMoon = isNight
      ? `<circle cx="160" cy="38" r="18" fill="#dddddd22" stroke="#dddddd" stroke-width="0.5"/><circle cx="152" cy="34" r="4" fill="${p.bg}" opacity="0.5"/>`
      : `<circle cx="160" cy="46" r="14" fill="${p.accent}22" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>`;

    // ---- FAR LAYER: mountains/skyline (desaturated, bluish) ----
    const farLayer = this.renderFarLayer(p, realm, terrain, rng);

    // ---- MID LAYER: flora/architecture ----
    const midLayer = this.renderMidLayer(p, realm, terrain, rng);

    // ---- FOREGROUND: ground + near silhouettes ----
    const fgLayer = this.renderForegroundLayer(p, realm, terrain, rng);

    // ---- atmospheric particles ----
    const particles = this.renderParticles(p, realm, rng, isNight);

    return `<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <defs>
        <linearGradient id="bgSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          <stop offset="65%" stop-color="${skyBot}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </linearGradient>
        <linearGradient id="atmosFog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${farTint}" stop-opacity="0"/>
          <stop offset="100%" stop-color="${farTint}" stop-opacity="0.8"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bgSky)"/>
      ${sunOrMoon}
      ${farLayer}
      <rect x="0" y="80" width="200" height="60" fill="url(#atmosFog)"/>
      ${midLayer}
      ${fgLayer}
      ${particles}
      <text x="5" y="195" fill="${p.accent}" font-family="monospace" font-size="6" opacity="0.35">${terrain.toUpperCase()} · ${timeOfDay.toUpperCase()}</text>
    </svg>`;
  }

  private renderFarLayer(p: Palette, realm: string, terrain: string, rng: Rng): string {
    if (realm === 'modern') {
      // distant neon skyline
      let s = '';
      for (let i = 0; i < 9; i++) {
        const bx = i * 24 - 5;
        const bh = 30 + rng.f() * 55;
        s += `<rect x="${bx}" y="${(95 - bh).toFixed(1)}" width="18" height="${bh.toFixed(1)}" fill="${p.structure}" stroke="${p.accent}" stroke-width="0.4" opacity="0.35"/>`;
        if (rng.chance(0.5)) s += `<rect x="${bx + 4}" y="${(95 - bh + 6).toFixed(1)}" width="3" height="3" fill="${p.accent}" opacity="0.5"/>`;
      }
      return s;
    }
    // mountains for most terrains (forest/mountain/plains/desert...)
    if (terrain === 'mountain' || terrain === 'volcanic') {
      return `<polygon points="0,100 30,40 60,100" fill="${p.structure}" opacity="0.4"/>
        <polygon points="40,100 90,28 140,100" fill="${p.structure}" opacity="0.5"/>
        <polygon points="110,100 160,48 200,100" fill="${p.structure}" opacity="0.35"/>
        <polygon points="30,40 40,55 22,55" fill="${p.bg2}" opacity="0.5"/>
        <polygon points="90,28 100,46 80,46" fill="${p.bg2}" opacity="0.5"/>`;
    }
    if (terrain === 'water' || terrain === 'coastal') {
      return `<path d="M0,95 L40,70 L80,90 L120,72 L160,88 L200,75 L200,100 L0,100 Z" fill="${p.structure}" opacity="0.3"/>`;
    }
    // rolling far hills
    return `<path d="M0,100 Q50,82 100,92 Q150,100 200,86 L200,100 Z" fill="${p.structure}" opacity="0.35"/>
      <path d="M0,98 Q60,88 120,94 Q170,100 200,90 L200,100 L0,100 Z" fill="${p.bg2}" opacity="0.3"/>`;
  }

  private renderMidLayer(p: Palette, realm: string, terrain: string, rng: Rng): string {
    if (realm === 'modern') {
      // mid buildings with lit windows
      let s = '';
      for (let i = 0; i < 6; i++) {
        const bx = 10 + i * 32;
        const bh = 50 + rng.f() * 70;
        s += `<rect x="${bx}" y="${(120 - bh).toFixed(1)}" width="24" height="${bh.toFixed(1)}" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.6" opacity="0.6"/>`;
        for (let wy = 120 - bh + 8; wy < 118; wy += 14) {
          s += `<rect x="${bx + 4}" y="${wy.toFixed(1)}" width="5" height="5" fill="${p.accent}" opacity="${rng.chance(0.6) ? 0.6 : 0.12}"/>`;
          s += `<rect x="${bx + 14}" y="${wy.toFixed(1)}" width="5" height="5" fill="${p.accent}" opacity="${rng.chance(0.6) ? 0.6 : 0.12}"/>`;
        }
      }
      return s;
    }
    if (terrain === 'forest') {
      // bamboo/trees
      let s = '';
      for (let i = 0; i < 7; i++) {
        const tx = 8 + i * 28 + rng.range(-4, 4);
        const th = 60 + rng.f() * 50;
        s += `<line x1="${tx.toFixed(1)}" y1="120" x2="${(tx + rng.range(-2, 6)).toFixed(1)}" y2="${(120 - th).toFixed(1)}" stroke="${p.foliage}" stroke-width="3.5" opacity="0.55"/>`;
        s += `<ellipse cx="${(tx + 4).toFixed(1)}" cy="${(120 - th + 8).toFixed(1)}" rx="14" ry="5" fill="${p.foliage}" opacity="0.35"/>`;
      }
      return s;
    }
    if (realm === 'magic') {
      // crystal formations
      let s = '';
      for (let i = 0; i < 6; i++) {
        const cx = 12 + i * 32 + rng.range(-4, 4);
        const ch = 30 + rng.f() * 40;
        s += `<polygon points="${cx.toFixed(1)},120 ${(cx - 8).toFixed(1)},${(120 - ch).toFixed(1)} ${(cx + 8).toFixed(1)},${(120 - ch).toFixed(1)}" fill="${p.accent}" opacity="0.18"/>`;
        s += `<polygon points="${(cx - 2).toFixed(1)},${(120 - ch).toFixed(1)} ${(cx - 8).toFixed(1)},${(120 - ch - 20).toFixed(1)} ${(cx + 4).toFixed(1)},${(120 - ch - 6).toFixed(1)}" fill="${p.accent}" opacity="0.12"/>`;
      }
      return s;
    }
    if (terrain === 'desert') {
      return `<path d="M0,118 Q40,108 80,116 Q130,126 200,112 L200,120 L0,120 Z" fill="${p.structure}" opacity="0.4"/>`;
    }
    if (terrain === 'urban' || terrain === 'ruins') {
      let s = `<polygon points="20,120 30,90 40,120" fill="${p.bg2}" opacity="0.5"/>`;
      s += `<rect x="60" y="80" width="22" height="40" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.5" opacity="0.45"/>`;
      s += `<rect x="120" y="70" width="18" height="50" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.5" opacity="0.4"/>`;
      return s;
    }
    // plains / default — grass tufts
    let s = '';
    for (let i = 0; i < 12; i++) {
      const gx = i * 17 + rng.range(-3, 3);
      s += `<line x1="${gx.toFixed(1)}" y1="120" x2="${(gx + rng.range(-2, 2)).toFixed(1)}" y2="${(116 - rng.f() * 6).toFixed(1)}" stroke="${p.foliage}" stroke-width="1" opacity="0.4"/>`;
    }
    return s;
  }

  private renderForegroundLayer(p: Palette, realm: string, terrain: string, rng: Rng): string {
    // ground plane
    let s = `<rect x="0" y="120" width="200" height="80" fill="${p.ground}" opacity="0.7"/>`;
    s += `<path d="M0,124 Q50,120 100,124 Q150,128 200,122 L200,120 L0,120 Z" fill="${p.bg2}" opacity="0.5"/>`;
    // near silhouettes — framing rocks/bamboo
    if (terrain === 'forest' || realm === 'murim') {
      s += `<line x1="6" y1="200" x2="14" y2="120" stroke="${p.foliage}" stroke-width="5" opacity="0.6"/>`;
      s += `<line x1="190" y1="200" x2="182" y2="120" stroke="${p.foliage}" stroke-width="5" opacity="0.6"/>`;
    } else if (realm === 'modern') {
      s += `<rect x="0" y="150" width="14" height="50" fill="${p.bg2}" opacity="0.7"/>`;
      s += `<rect x="186" y="150" width="14" height="50" fill="${p.bg2}" opacity="0.7"/>`;
    } else {
      s += `<ellipse cx="12" cy="180" rx="14" ry="8" fill="${p.bg2}" opacity="0.6"/>`;
      s += `<ellipse cx="188" cy="182" rx="16" ry="9" fill="${p.bg2}" opacity="0.55"/>`;
    }
    return s;
  }

  private renderParticles(p: Palette, realm: string, rng: Rng, isNight: boolean): string {
    let s = '';
    const count = realm === 'modern' ? 18 : realm === 'magic' ? 24 : 12;
    for (let i = 0; i < count; i++) {
      const px = rng.f() * 200;
      const py = rng.f() * 130;
      const r = 0.4 + rng.f() * 1.2;
      const op = 0.15 + rng.f() * 0.35;
      s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.accent}" opacity="${op.toFixed(2)}"/>`;
    }
    return s;
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  private evictLRU(): void {
    let oldest = Date.now();
    let oldestKey: string | null = null;
    for (const [key, entry] of this.cache) {
      if (entry.lastAccessed < oldest) {
        oldest = entry.lastAccessed;
        oldestKey = key;
      }
    }
    if (oldestKey) {
      const entry = this.cache.get(oldestKey)!;
      this.currentCacheBytes -= entry.byteSize;
      this.cache.delete(oldestKey);
    }
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  }

  private hashStrArr(arr: string[]): string {
    return this.simpleHash((arr || []).slice().sort().join('|'));
  }

  private hashStr(s: string): string {
    return this.simpleHash(s || '');
  }

  private escapeXml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
}
