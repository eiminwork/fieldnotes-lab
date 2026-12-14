/**
 * SVGComposer — v3.0
 *
 * The core rendering pipeline for Tier 1 panels ($0.001 marginal cost).
 *
 * Composition flow:
 * 1. Fetch three-layer location background from CanonicalAssetRegistry
 * 2. Fetch the full humanoid character pose (species/traits/appearance-aware)
 * 3. Overlay equipment (real weapon/armor shapes by category + rarity)
 * 4. Composite far bg → mid bg → ground → character (depth-scaled + shadow)
 *    → equipment → atmospheric particles → Live Trace shader → lighting → vignette → caption
 * 5. Output SVG data URL
 *
 * The Live Trace shader (turbulence + threshold + sharpen) is calibrated per
 * realm for the denser v3 art and keeps the painted-manhua look.
 */

import pino from 'pino';
import {
  CanonicalAssetRegistry,
  PoseType,
  KEY_POSES,
  EquipmentSlot,
  type CharacterArtOptions,
  type EquipmentArtOptions,
} from './canonical-asset-registry';

export interface ComposerEquipment {
  id: string;
  slot: EquipmentSlot;
  itemName?: string;
  category?: string;
  rarity?: string;
}

export interface ComposerInput {
  characterId: string;
  realm: string;
  pose: PoseType;
  equipment: ComposerEquipment[];
  locationId: string;
  terrain: string;
  timeOfDay: string;
  traits: string[];
  /** Species name + free-text appearance, both feed the deterministic art. */
  species?: string;
  appearanceDescription?: string;
  /** Panel caption shown at the bottom. */
  caption?: string;
  /** Panel dimensions */
  width: number;
  height: number;
  /** If true, applies the full "Live Trace" ink wash effect */
  liveTrace: boolean;
}

export interface ComposerOutput {
  imageUrl: string;
  generationTime: number;
  provider: string;
  layersUsed: number;
  assetCacheHit: boolean;
}

export class SVGComposer {
  private logger: pino.Logger;
  private registry: CanonicalAssetRegistry;

  constructor(logger: pino.Logger, registry: CanonicalAssetRegistry) {
    this.logger = logger.child({ service: 'SVGComposer' });
    this.registry = registry;
  }

  /**
   * Compose a full panel from cached assets.
   * This is the Tier 1 ($0.001) fast path.
   */
  compose(input: ComposerInput): ComposerOutput {
    const startTime = Date.now();

    const charOpts: CharacterArtOptions = {
      species: input.species,
      traits: input.traits,
      appearanceDescription: input.appearanceDescription,
    };

    // 1. Get character pose (deterministic from characterId + appearance)
    const poseSvg = this.registry.generatePoseVariant(
      input.characterId, input.pose, input.realm, charOpts
    );

    // 2. Get equipment overlays (real shapes per category/rarity)
    const equipmentSvgs = input.equipment.map(eq => {
      const opts: EquipmentArtOptions = {
        itemName: eq.itemName, category: eq.category, rarity: eq.rarity,
      };
      return this.registry.generateEquipmentOverlay(eq.id, eq.slot, input.realm, opts);
    });

    // 3. Get three-layer location background
    const bgSvg = this.registry.generateLocationBackground(
      input.locationId, input.realm, input.terrain, input.timeOfDay
    );

    // 4. Compose the final panel
    const panelSvg = this.buildComposedPanel({
      bgSvg,
      characterSvg: poseSvg,
      equipmentSvgs,
      realm: input.realm,
      width: input.width,
      height: input.height,
      timeOfDay: input.timeOfDay,
      applyLiveTrace: input.liveTrace,
      characterId: input.characterId,
      caption: input.caption,
    });

    const layersUsed = 3 + 1 + equipmentSvgs.length; // bg(3) + character + equipment

    const output: ComposerOutput = {
      imageUrl: this.svgToDataUrl(panelSvg),
      generationTime: Date.now() - startTime,
      provider: 'svg-composer',
      layersUsed,
      assetCacheHit: true,
    };

    this.logger.debug({ layersUsed, time: output.generationTime }, 'SVG composed');
    return output;
  }

  // ============================================
  // COMPOSITION ENGINE
  // ============================================

  private buildComposedPanel(params: {
    bgSvg: string;
    characterSvg: string;
    equipmentSvgs: string[];
    realm: string;
    width: number;
    height: number;
    timeOfDay: string;
    applyLiveTrace: boolean;
    characterId: string;
    caption?: string;
  }): string {
    const { bgSvg, characterSvg, equipmentSvgs, realm, width, height, timeOfDay, applyLiveTrace, characterId, caption } = params;
    const palette = this.getPalette(realm);
    const isNight = timeOfDay === 'midnight' || timeOfDay === 'dusk';
    const timeOverlay = isNight ? `${palette.bg}aa` : 'transparent';

    // Extract just the SVG content bodies (remove outer svg tags)
    const bgBody = this.extractSvgBody(bgSvg);
    const charBody = this.extractSvgBody(characterSvg);
    const eqBodies = equipmentSvgs.map(s => this.extractSvgBody(s));

    // Build the Live Trace filter (per-realm calibration)
    const liveTraceFilter = applyLiveTrace ? this.buildLiveTraceFilter(realm) : '';

    // Build unified lighting gradient
    const lightingGradient = this.buildLightingGradient(palette, isNight);

    // Character placement: centered, scaled to ~55% of panel height, grounded near bottom.
    // The character sprite viewBox is 200x300; scale so the figure (≈240px of sprite) fills
    // a target of ~height*0.7 with proper depth (characters nearer = larger).
    const charTargetH = Math.floor(height * 0.72);
    const charScale = charTargetH / 300;
    const charX = Math.floor(width / 2 - 100 * charScale);
    const charY = Math.floor(height * 0.30 - 150 * charScale);
    const groundY = Math.floor(height * 0.82);

    const captionBar = caption
      ? `<rect x="20" y="${height - 88}" width="${width - 40}" height="68" rx="4" fill="${palette.bg2}" stroke="${palette.accent}" stroke-width="0.6" opacity="0.88"/>
         <foreignObject x="32" y="${height - 82}" width="${width - 64}" height="56">
           <div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;">
             <p style="margin:0;color:${palette.text};font-family:serif;font-size:14px;font-style:italic;text-align:center;line-height:1.4;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;">${this.escapeXml(caption.substring(0, 200))}</p>
           </div>
         </foreignObject>`
      : '';

    return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs>
    ${liveTraceFilter}
    ${lightingGradient}
    <clipPath id="charClip">
      <rect x="${Math.floor(width * 0.12)}" y="0" width="${Math.floor(width * 0.76)}" height="${Math.floor(height * 0.92)}"/>
    </clipPath>
    <radialGradient id="groundShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#000" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Layer 1: Location Background (full bleed, scaled to cover) -->
  <g transform="translate(0,0) scale(${(width / 200).toFixed(4)}, ${(height / 200).toFixed(4)})">
    ${bgBody}
  </g>

  <!-- Time of day overlay -->
  <rect width="100%" height="100%" fill="${timeOverlay}" opacity="0.28"/>

  <!-- Ground shadow under character -->
  <ellipse cx="${charX}" cy="${groundY + 8}" rx="${Math.floor(90 * charScale)}" ry="${Math.floor(14 * charScale)}" fill="url(#groundShadow)"/>

  <!-- Layer 2: Character + equipment (centered, depth-scaled, clipped) -->
  <g clip-path="url(#charClip)" transform="translate(${charX}, ${charY}) scale(${charScale.toFixed(4)})">
    ${charBody}
    ${eqBodies.join('\n    ')}
  </g>

  <!-- Atmospheric foreground particles (depth in front of character) -->
  ${this.buildForegroundParticles(palette, width, height, realm)}

  <!-- Unified lighting pass (radial gradient over everything) -->
  <rect width="100%" height="100%" fill="url(#unifiedLighting)" pointer-events="none"/>

  <!-- Vignette -->
  <rect width="100%" height="100%" fill="url(#vignette)" pointer-events="none"/>

  ${captionBar}

  <!-- Realm indicator -->
  <text x="${width - 15}" y="22" text-anchor="end" fill="${palette.accent}" font-family="serif" font-size="11" opacity="0.45">${realm.toUpperCase()}</text>
  <text x="15" y="22" fill="${palette.textDim}" font-family="serif" font-size="10" opacity="0.4">${characterId.substring(0, 8)}</text>
</svg>`;
  }

  /**
   * The "Live Trace" shader — applies ink wash texture + adaptive threshold
   * plus a sharpen pass. Calibrated per realm so the denser v3 art reads as
   * painted manhua instead of an asset collage.
   */
  private buildLiveTraceFilter(realm: string): string {
    // Higher base frequency = finer grain. Murim (ink wash) gets heavier bleed.
    const freq = realm === 'murim' ? 0.05 : realm === 'magic' ? 0.035 : 0.06;
    const octaves = realm === 'murim' ? 5 : 4;
    const bleedOp = realm === 'murim' ? 0.18 : 0.12;
    const sharpenKernel = realm === 'murim'
      ? '0 -1 0 -1 6 -1 0 -1 0' // stronger sharpen for bold brushwork
      : '0 -1 0 -1 5 -1 0 -1 0';
    return `
    <filter id="liveTrace" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" result="noise" seed="2"/>
      <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise"/>
      <feComponentTransfer in="grayNoise" result="bleedNoise">
        <feFuncA type="linear" slope="${bleedOp}" intercept="0"/>
      </feComponentTransfer>
      <feBlend mode="multiply" in="SourceGraphic" in2="bleedNoise" result="textured"/>
      <feComponentTransfer in="textured" result="thresholded">
        <feFuncR type="gamma" amplitude="1.18" exponent="0.92" offset="-0.04"/>
        <feFuncG type="gamma" amplitude="1.18" exponent="0.92" offset="-0.04"/>
        <feFuncB type="gamma" amplitude="1.18" exponent="0.92" offset="-0.04"/>
      </feComponentTransfer>
      <feConvolveMatrix order="3" kernelMatrix="${sharpenKernel}" in="thresholded" result="sharpened" preserveAlpha="true"/>
    </filter>
    <filter id="inkBleed">
      <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="5" seed="5" result="ink"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.77 0 0 0 0 0.65 0 0 0 0 0.28 0 0 0 0.12 0" in="ink" result="goldInk"/>
      <feBlend mode="multiply" in="SourceGraphic" in2="goldInk"/>
    </filter>`;
  }

  /**
   * Unified lighting gradient — eliminates "flat composition" look.
   */
  private buildLightingGradient(palette: { bg: string; accent: string }, isNight: boolean): string {
    const hi = isNight ? 'white' : palette.accent;
    return `
    <radialGradient id="unifiedLighting" cx="40%" cy="32%" r="72%">
      <stop offset="0%" stop-color="${hi}" stop-opacity="0.09"/>
      <stop offset="50%" stop-color="transparent" stop-opacity="0"/>
      <stop offset="100%" stop-color="black" stop-opacity="${isNight ? 0.32 : 0.22}"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="60%" stop-color="transparent"/>
      <stop offset="100%" stop-color="black" stop-opacity="0.42"/>
    </radialGradient>`;
  }

  /** Light, deterministic foreground motes that read as depth in front of the character. */
  private buildForegroundParticles(palette: { accent: string }, w: number, h: number, realm: string): string {
    // Deterministic so the same panel is byte-identical across renders.
    const count = realm === 'magic' ? 16 : 10;
    let s = '';
    let seed = 0x2c1b3a5d;
    const next = () => {
      seed = (Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5) | 0;
      return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const px = Math.floor(next() * w);
      const py = Math.floor(h * 0.55 + next() * h * 0.4);
      const r = (0.4 + next() * 1.0).toFixed(1);
      const op = (0.08 + next() * 0.18).toFixed(2);
      s += `<circle cx="${px}" cy="${py}" r="${r}" fill="${palette.accent}" opacity="${op}"/>`;
    }
    return s;
  }

  // ============================================
  // MARGINAL COST: $0.001 per composition
  // ============================================

  static getMarginalCost(): number {
    return 0.001;
  }

  private extractSvgBody(svg: string): string {
    const svgTagStart = svg.indexOf('<svg');
    if (svgTagStart === -1) return svg;
    const openTagEnd = svg.indexOf('>', svgTagStart);
    if (openTagEnd === -1) return svg;
    let depth = 0;
    let pos = openTagEnd + 1;
    while (pos < svg.length) {
      const nextOpen = svg.indexOf('<svg', pos);
      const nextClose = svg.indexOf('</svg>', pos);
      if (nextClose === -1) break;
      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth++;
        pos = nextOpen + 5;
      } else {
        if (depth === 0) return svg.substring(openTagEnd + 1, nextClose);
        depth--;
        pos = nextClose + 6;
      }
    }
    return svg.substring(openTagEnd + 1);
  }

  private svgToDataUrl(svg: string): string {
    // Use URL encoding (smaller than base64 for SVGs, avoids 33% base64 overhead).
    // For very large SVGs, this keeps the data URL under browser limits.
    const cleaned = svg.replace(/\n\s*/g, ' ').replace(/>\s+</g, '><');
    const encoded = encodeURIComponent(cleaned)
      .replace(/'/g, '%27')
      .replace(/"/g, '%22');
    const dataUrl = `data:image/svg+xml;utf8,${encoded}`;
    if (dataUrl.length > 64000) {
      this.logger.warn({ size: dataUrl.length, rawSize: cleaned.length }, 'SVG data URL exceeds 64KB — may not render in some browsers');
    }
    return dataUrl;
  }

  private escapeXml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  private getPalette(realm: string): { bg: string; bg2: string; accent: string; text: string; textDim: string } {
    const palettes: Record<string, { bg: string; bg2: string; accent: string; text: string; textDim: string }> = {
      murim: { bg: '#1a1209', bg2: '#0d0904', accent: '#c4a747', text: '#e0d5c1', textDim: '#6b5e4a' },
      magic: { bg: '#0d1b2a', bg2: '#060d15', accent: '#7b5ea7', text: '#d4c8e8', textDim: '#5a4a7a' },
      modern: { bg: '#0a0a0f', bg2: '#050508', accent: '#00f0ff', text: '#c0d8e0', textDim: '#4a6a7a' },
      tower: { bg: '#1a1520', bg2: '#0d0a10', accent: '#c4a747', text: '#e0d5c1', textDim: '#7a6a5a' },
      border: { bg: '#151515', bg2: '#0a0a0a', accent: '#c4a747', text: '#c0c0c0', textDim: '#5a5a5a' },
    };
    return palettes[realm] || palettes.murim;
  }
}

export { KEY_POSES };
export type { PoseType, EquipmentSlot };
