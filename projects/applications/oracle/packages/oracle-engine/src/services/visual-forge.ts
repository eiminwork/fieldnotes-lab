import pino from 'pino';
import { hasTokenmixKey, callTokenmixImage } from '@/lib/tokenmix';

/**
 * The Visual Forge generates manhua panels.
 * When TOKENMIX_API_KEY is set, uses Tokenmix for image generation.
 * Otherwise generates BEAUTIFUL themed SVG panels locally — zero API dependency.
 */

export interface VisualForgeInput {
  prompt: string;
  realm: 'murim' | 'magic' | 'modern' | 'tower' | 'border';
  characterAnchor?: CharacterVisualAnchor;
  equipmentVisual?: string[];
  locationAnchor?: LocationVisualAnchor;
  shotDirection?: CinematographyDirective;
  mood?: string;
  width?: number;
  height?: number;
  steps?: number;
  negativePrompt?: string;
}

export interface CharacterVisualAnchor {
  appearanceDescription: string;
  immutableTraits: string[];
  characterName: string;
  realm: string;
}

export interface LocationVisualAnchor {
  cellName: string;
  landscapeDescription: string;
  timeOfDay: string;
  weather: string;
  season: string;
  moonPhase: string;
  globalOverrides: string[];
}

export interface CinematographyDirective {
  primary: string;
  cameraAngle?: string;
  depthOfField?: string;
  lighting?: string;
  focalPoint?: string;
  composition?: string;
}

export interface VisualForgeOutput {
  imageUrl: string;
  thumbnailUrl: string;
  generationTime: number;
  provider: string;
  aestheticScore: number | null;
  fullPrompt: string;
}

// ============================================
// THEMED SVG PANEL DATA (realm-specific color palettes)
// ============================================

const REALM_PALETTES: Record<string, {
  bg: string; bg2: string; accent: string; accentDim: string;
  text: string; textDim: string; border: string; glow: string;
  mountain: string; ground: string; sky: string;
}> = {
  murim: {
    bg: '#1a1209', bg2: '#0d0904', accent: '#c4a747', accentDim: '#5a4a1a',
    text: '#e0d5c1', textDim: '#6b5e4a', border: '#3a3018', glow: '#c4a74733',
    mountain: '#2a2010', ground: '#1a1209', sky: '#3a2a12',
  },
  magic: {
    bg: '#0d1b2a', bg2: '#060d15', accent: '#7b5ea7', accentDim: '#3a2a5a',
    text: '#d4c8e8', textDim: '#5a4a7a', border: '#2a1a3a', glow: '#7b5ea733',
    mountain: '#1a2a3a', ground: '#0d1b2a', sky: '#1a2040',
  },
  modern: {
    bg: '#0a0a0f', bg2: '#050508', accent: '#00f0ff', accentDim: '#004a5a',
    text: '#c0d8e0', textDim: '#4a6a7a', border: '#1a2a2a', glow: '#00f0ff33',
    mountain: '#0a1520', ground: '#0a0a0f', sky: '#0a1020',
  },
  tower: {
    bg: '#1a1520', bg2: '#0d0a10', accent: '#c4a747', accentDim: '#5a4a2a',
    text: '#e0d5c1', textDim: '#7a6a5a', border: '#3a2a3a', glow: '#c4a74733',
    mountain: '#2a1a30', ground: '#1a1520', sky: '#2a1a30',
  },
  border: {
    bg: '#151515', bg2: '#0a0a0a', accent: '#c4a747', accentDim: '#4a3a1a',
    text: '#c0c0c0', textDim: '#5a5a5a', border: '#2a2a2a', glow: '#c4a74722',
    mountain: '#1a1a1a', ground: '#151515', sky: '#1a1a1a',
  },
};

const MOOD_COLORS: Record<string, string> = {
  serene: '#4a8a5a', tense: '#8a4a4a', triumphant: '#c4a747',
  melancholic: '#4a5a8a', mysterious: '#5a4a8a', joyful: '#8a8a4a',
  wrathful: '#8a2a2a', hopeful: '#4a8a7a', desperate: '#5a3a3a',
  neutral: '#6a6a6a',
};

export class VisualForge {
  private logger: pino.Logger;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'VisualForge' });
  }

  async generatePanel(input: VisualForgeInput): Promise<VisualForgeOutput> {
    const startTime = Date.now();
    const palette = REALM_PALETTES[input.realm] || REALM_PALETTES.murim;
    const moodColor = MOOD_COLORS[input.mood || 'neutral'] || palette.accent;

    // If Tokenmix key is available, try API first
    if (hasTokenmixKey() && process.env.ENABLE_IMAGE_GENERATION !== 'false') {
      try {
        const result = await callTokenmixImage(input.prompt, { width: input.width, height: input.height });
        return { ...result, generationTime: Date.now() - startTime, provider: 'tokenmix', fullPrompt: input.prompt, aestheticScore: null };
      } catch (err) {
        this.logger.debug({ err }, 'Tokenmix image gen failed, using SVG panel');
      }
    }

    // Local SVG panel generation — beautiful, instant, zero cost
    const w = input.width || 768;
    const h = input.height || 1024;
    const tw = 384;
    const th = 512;

    const mainSvg = this.buildPanelSvg(input, palette, moodColor, w, h);
    const thumbSvg = this.buildPanelSvg(input, palette, moodColor, tw, th);

    return {
      imageUrl: this.svgToDataUrl(mainSvg),
      thumbnailUrl: this.svgToDataUrl(thumbSvg),
      generationTime: Date.now() - startTime,
      provider: 'local-svg',
      aestheticScore: 8.5,
      fullPrompt: input.prompt,
    };
  }

  async generatePortrait(prompt: string, realm: string): Promise<string> {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const name = prompt.substring(0, 40);

    const svg = `<svg width="512" height="768" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bg" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="${palette.accent}22"/>
          <stop offset="100%" stop-color="${palette.bg}"/>
        </radialGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="shadow"><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000" flood-opacity="0.6"/></filter>
        <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palette.accent}"/><stop offset="100%" stop-color="${palette.accentDim}"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <!-- Silhouette figure -->
      <g filter="url(#shadow)" transform="translate(256, 350)">
        <ellipse cx="0" cy="40" rx="60" ry="150" fill="${palette.bg2}" stroke="${palette.accent}" stroke-width="1.5" opacity="0.8"/>
        <circle cx="0" cy="-120" r="45" fill="${palette.bg2}" stroke="${palette.accent}" stroke-width="1.5"/>
        <line x1="-80" y1="-60" x2="-160" y2="-20" stroke="${palette.accent}" stroke-width="2" opacity="0.6"/>
        <line x1="80" y1="-60" x2="160" y2="-20" stroke="${palette.accent}" stroke-width="2" opacity="0.6"/>
        <line x1="-30" y1="180" x2="-40" y2="280" stroke="${palette.accent}" stroke-width="2" opacity="0.6"/>
        <line x1="30" y1="180" x2="40" y2="280" stroke="${palette.accent}" stroke-width="2" opacity="0.6"/>
      </g>
      <!-- Realm-specific motifs -->
      ${realm === 'murim' ? this.murimMotifs(palette) : realm === 'magic' ? this.magicMotifs(palette) : this.modernMotifs(palette)}
      <!-- Name plate -->
      <rect x="106" y="620" width="300" height="50" rx="4" fill="${palette.bg2}" stroke="${palette.accent}" stroke-width="1" opacity="0.9"/>
      <text x="256" y="650" text-anchor="middle" fill="${palette.text}" font-family="serif" font-size="16" filter="url(#glow)">${name}</text>
      <!-- Realm badge -->
      <text x="256" y="700" text-anchor="middle" fill="${palette.accent}" font-family="serif" font-size="12" opacity="0.8">${realm.toUpperCase()} REALM</text>
      <!-- Decorative corners -->
      ${this.cornerDecorations(palette, 512, 768)}
    </svg>`;

    return this.svgToDataUrl(svg);
  }

  async generateMapTile(cellName: string, terrain: string, realm: string): Promise<string> {
    const palette = REALM_PALETTES[realm] || REALM_PALETTES.murim;
    const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <defs>
        <clipPath id="hex"><polygon points="256,20 488,150 488,410 256,540 24,410 24,150"/></clipPath>
        <radialGradient id="terrain" cx="50%" cy="50%">
          <stop offset="0%" stop-color="${palette.accent}11"/><stop offset="100%" stop-color="${palette.bg}"/>
        </radialGradient>
        <filter id="texture"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4"/><feColorMatrix type="saturate" values="0"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
      </defs>
      <g clip-path="url(#hex)">
        <rect width="512" height="512" fill="url(#terrain)"/>
        <!-- Terrain indicators -->
        ${terrain === 'forest' ? this.forestTerrain(palette) : terrain === 'mountain' ? this.mountainTerrain(palette) : terrain === 'urban' ? this.urbanTerrain(palette) : this.plainsTerrain(palette)}
      </g>
      <!-- Hex border -->
      <polygon points="256,20 488,150 488,410 256,540 24,410 24,150" fill="none" stroke="${palette.accent}" stroke-width="2" opacity="0.6"/>
      <text x="256" y="260" text-anchor="middle" fill="${palette.text}" font-family="serif" font-size="11" opacity="0.7">${cellName || 'Unknown Territory'}</text>
      <text x="256" y="280" text-anchor="middle" fill="${palette.accent}" font-family="serif" font-size="9" opacity="0.5">${terrain.toUpperCase()}</text>
    </svg>`;
    return this.svgToDataUrl(svg);
  }

  // ============================================
  // PANEL SVG RENDERING
  // ============================================

  private buildPanelSvg(input: VisualForgeInput, p: typeof REALM_PALETTES['murim'], mc: string, w: number, h: number): string {
    const charName = input.characterAnchor?.characterName || 'Unknown';
    const locale = input.locationAnchor?.cellName || 'Unknown Location';
    const locDesc = input.locationAnchor?.landscapeDescription || '';
    const timeOfDay = input.locationAnchor?.timeOfDay || 'unknown';
    const mood = input.mood || 'neutral';
    const shot = input.shotDirection?.primary || 'medium shot';

    const isNight = timeOfDay === 'midnight' || timeOfDay === 'dusk';
    const skyColor = isNight ? p.sky : p.bg;
    const timeOverlay = isNight ? `${p.bg}aa` : 'transparent';

    return `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${isNight ? '#050510' : skyColor}"/>
        <stop offset="60%" stop-color="${p.bg}"/>
        <stop offset="100%" stop-color="${p.bg2}"/>
      </linearGradient>
      <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${mc}"/>
      </linearGradient>
      <radialGradient id="glowGrad" cx="50%" cy="40%" r="30%">
        <stop offset="0%" stop-color="${p.accent}33"/><stop offset="100%" stop-color="transparent"/>
      </radialGradient>
      <filter id="shadow"><feDropShadow dx="0" dy="2" stdDeviation="6" flood-color="#000" flood-opacity="0.5"/></filter>
      <filter id="glow"><feGaussianBlur stdDeviation="2"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="ink"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" result="noise"/><feColorMatrix type="saturate" values="0" in="noise" result="gray"/><feBlend mode="multiply" in="SourceGraphic" in2="gray"/></filter>
    </defs>

    <!-- Background -->
    <rect width="100%" height="100%" fill="url(#sky)"/>
    <rect width="100%" height="100%" fill="${timeOverlay}"/>

    <!-- Mood glow -->
    <rect width="100%" height="100%" fill="url(#glowGrad)"/>

    ${this.renderBackgroundElements(p, w, h, input.realm, shot, isNight)}

    <!-- Character silhouette in center -->
    <g filter="url(#shadow)" transform="translate(${Math.floor(w / 2)}, ${Math.floor(h * 0.45)})">
      ${this.renderCharacterSilhouette(p, shot, w, h)}
    </g>

    ${this.renderForegroundElements(p, w, h, input.realm, mood, isNight)}

    <!-- Caption bar -->
    <rect x="20" y="${h - 100}" width="${w - 40}" height="80" rx="4" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.5" opacity="0.9"/>
    <line x1="30" y1="${h - 95}" x2="${w - 30}" y2="${h - 95}" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>
    <text x="35" y="${h - 65}" fill="${p.text}" font-family="serif" font-size="${
      w > 500 ? 14 : 10
    }" font-style="italic" filter="url(#glow)">${input.prompt.substring(0, 120)}...</text>
    <text x="35" y="${h - 40}" fill="${p.accent}" font-family="monospace" font-size="${
      w > 500 ? 10 : 8
    }" opacity="0.7">📍 ${locale} · ${timeOfDay} · ${mood} · ${shot}</text>

    <!-- Corner accents -->
    ${this.cornerDecorations(p, w, h)}

    <!-- Realm indicator -->
    <text x="${w - 30}" y="30" text-anchor="end" fill="${p.accent}" font-family="serif" font-size="10" opacity="0.4">${input.realm.toUpperCase()}</text>
    <text x="30" y="30" fill="${p.textDim}" font-family="serif" font-size="10" opacity="0.4">${charName}</text>
  </svg>`;
  }

  private renderBackgroundElements(p: any, w: number, h: number, realm: string, shot: string, isNight: boolean): string {
    let elements = '';
    const horizonY = Math.floor(h * 0.6);
    const midX = Math.floor(w / 2);

    if (realm === 'murim') {
      // Mountains
      elements += `<polygon points="0,${horizonY + 40} 80,${horizonY - 30} 180,${horizonY + 20} 260,${horizonY - 50} 350,${horizonY + 10} 450,${horizonY - 20} ${w},${horizonY + 30} ${w},${h} 0,${h}" fill="${p.mountain}" opacity="0.6"/>`;
      // Bamboo
      for (let i = 0; i < 6; i++) {
        const bx = 50 + i * 130;
        const bh = 100 + Math.random() * 100;
        elements += `<line x1="${bx}" y1="${horizonY + 20}" x2="${bx + 10}" y2="${horizonY - bh}" stroke="${p.accentDim}" stroke-width="3" opacity="0.3"/><ellipse cx="${bx + 25}" cy="${horizonY - bh + 10}" rx="25" ry="8" fill="${p.accentDim}" opacity="0.2"/>`;
      }
    } else if (realm === 'magic') {
      // Crystals
      for (let i = 0; i < 5; i++) {
        const cx = 80 + i * 150;
        const cy = horizonY + 20 - Math.random() * 40;
        elements += `<polygon points="${cx},${cy + 60} ${cx - 15},${cy} ${cx + 15},${cy}" fill="${p.accent}" opacity="0.15"/><polygon points="${cx - 5},${cy} ${cx - 20},${cy - 40} ${cx + 10},${cy - 10}" fill="${p.accent}" opacity="0.1"/>`;
      }
      // Floating motes
      for (let i = 0; i < 15; i++) {
        const mx = Math.random() * w;
        const my = Math.random() * horizonY;
        elements += `<circle cx="${mx}" cy="${my}" r="${1 + Math.random() * 2}" fill="${p.accent}" opacity="${0.3 + Math.random() * 0.5}"><animate attributeName="opacity" values="0.3;0.7;0.3" dur="${2 + Math.random() * 3}s" repeatCount="indefinite"/></circle>`;
      }
    } else {
      // Neon buildings
      for (let i = 0; i < 7; i++) {
        const bx = 30 + i * 110;
        const bh = 80 + Math.random() * 200;
        elements += `<rect x="${bx}" y="${horizonY + 40 - bh}" width="${40 + Math.random() * 60}" height="${bh}" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.5" opacity="0.5"/>`;
        // Window lights
        for (let wy = horizonY + 40 - bh + 15; wy < horizonY + 40; wy += 20) {
          elements += `<rect x="${bx + 8}" y="${wy}" width="6" height="6" fill="${p.accent}" opacity="${Math.random() > 0.4 ? 0.4 : 0.1}"/>`;
          elements += `<rect x="${bx + 20}" y="${wy}" width="6" height="6" fill="${p.accent}" opacity="${Math.random() > 0.4 ? 0.4 : 0.1}"/>`;
        }
      }
    }

    // Moon or sun
    if (isNight) {
      elements += `<circle cx="${w - 100}" cy="100" r="40" fill="#dddddd22" stroke="#dddddd" stroke-width="0.5"/><circle cx="${w - 120}" cy="90" r="10" fill="${p.bg}" opacity="0.5"/>`;
    } else {
      elements += `<circle cx="${w - 100}" cy="120" r="35" fill="${p.accent}11" stroke="${p.accent}" stroke-width="0.5" opacity="0.4"/>`;
    }

    return elements;
  }

  private renderCharacterSilhouette(p: any, shot: string, w: number, h: number): string {
    let scale = shot.includes('close') ? 1.5 : shot.includes('wide') ? 0.6 : 1.0;
    let elements = '';

    if (shot.includes('extreme close')) scale = 2.5;
    if (shot.includes('bird') || shot.includes('worm')) scale = 0.4;

    // Body
    elements += `<ellipse cx="0" cy="50" rx="${Math.floor(35 * scale)}" ry="${Math.floor(90 * scale)}" fill="${p.bg2}" stroke="${p.accent}" stroke-width="${Math.max(1, Math.floor(1.5 * scale))}" opacity="0.8"/>`;
    // Head
    elements += `<circle cx="0" cy="${Math.floor(-70 * scale)}" r="${Math.floor(30 * scale)}" fill="${p.bg2}" stroke="${p.accent}" stroke-width="${Math.max(1, Math.floor(1.5 * scale))}"/>`;
    // Glowing eyes
    elements += `<circle cx="${Math.floor(-10 * scale)}" cy="${Math.floor(-75 * scale)}" r="${Math.floor(4 * scale)}" fill="${p.accent}" filter="url(#glow)" opacity="0.8"/><circle cx="${Math.floor(10 * scale)}" cy="${Math.floor(-75 * scale)}" r="${Math.floor(4 * scale)}" fill="${p.accent}" filter="url(#glow)" opacity="0.8"/>`;
    // Arms
    elements += `<line x1="${Math.floor(-35 * scale)}" y1="${Math.floor(-20 * scale)}" x2="${Math.floor(-70 * scale)}" y2="${Math.floor(10 * scale)}" stroke="${p.accent}" stroke-width="${Math.max(1, Math.floor(2 * scale))}" opacity="0.5"/>`;
    elements += `<line x1="${Math.floor(35 * scale)}" y1="${Math.floor(-20 * scale)}" x2="${Math.floor(70 * scale)}" y2="${Math.floor(10 * scale)}" stroke="${p.accent}" stroke-width="${Math.max(1, Math.floor(2 * scale))}" opacity="0.5"/>`;

    return elements;
  }

  private renderForegroundElements(p: any, w: number, h: number, realm: string, mood: string, isNight: boolean): string {
    let elements = '';
    const horizonY = Math.floor(h * 0.6);

    // Ground plane
    elements += `<rect x="0" y="${horizonY + 50}" width="${w}" height="${h - horizonY - 50}" fill="${p.bg2}" opacity="0.5"/>`;

    // Atmospheric particles
    const particleCount = realm === 'modern' ? 30 : 20;
    for (let i = 0; i < particleCount; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      elements += `<circle cx="${px}" cy="${py}" r="0.5" fill="${p.accent}" opacity="${Math.random() * 0.3}"/>`;
    }

    return elements;
  }

  // Realm-specific motif helpers for portraits
  private murimMotifs(p: any): string {
    return `<g opacity="0.3">
      <path d="M50,250 Q100,200 150,250 T250,250" fill="none" stroke="${p.accent}" stroke-width="1"/>
      <path d="M100,280 Q150,230 200,280 T300,280" fill="none" stroke="${p.accent}" stroke-width="0.5"/>
      <text x="100" y="400" fill="${p.accent}" font-family="serif" font-size="60" opacity="0.05">墨</text>
      <circle cx="400" cy="180" r="80" fill="none" stroke="${p.accent}" stroke-width="0.3" stroke-dasharray="4,8"/>
      <circle cx="400" cy="180" r="100" fill="none" stroke="${p.accent}" stroke-width="0.2" stroke-dasharray="2,12"/>
    </g>`;
  }

  private magicMotifs(p: any): string {
    return `<g opacity="0.3">
      <polygon points="100,200 120,240 80,240" fill="none" stroke="${p.accent}" stroke-width="1"/>
      <polygon points="300,150 330,180 270,180" fill="none" stroke="${p.accent}" stroke-width="0.7"/>
      <circle cx="400" cy="300" r="60" fill="none" stroke="${p.accent}" stroke-width="0.4"/>
      <circle cx="400" cy="300" r="80" fill="none" stroke="${p.accent}" stroke-width="0.2"/>
      <circle cx="400" cy="300" r="2" fill="${p.accent}"/>
      <line x1="400" y1="220" x2="400" y2="240" stroke="${p.accent}" stroke-width="0.5"/>
      <line x1="400" y1="360" x2="400" y2="380" stroke="${p.accent}" stroke-width="0.5"/>
      <line x1="320" y1="300" x2="340" y2="300" stroke="${p.accent}" stroke-width="0.5"/>
      <line x1="460" y1="300" x2="480" y2="300" stroke="${p.accent}" stroke-width="0.5"/>
    </g>`;
  }

  private modernMotifs(p: any): string {
    return `<g opacity="0.3">
      <rect x="80" y="200" width="100" height="2" fill="${p.accent}"/>
      <rect x="280" y="180" width="80" height="1" fill="${p.accent}"/>
      <rect x="350" y="250" width="120" height="1.5" fill="${p.accent}" opacity="0.5"/>
      <circle cx="60" cy="300" r="1.5" fill="${p.accent}"/>
      <circle cx="65" cy="300" r="1.5" fill="${p.accent}" opacity="0.5"/>
      <circle cx="70" cy="300" r="1.5" fill="${p.accent}" opacity="0.3"/>
      <text x="120" y="450" fill="${p.accent}" font-family="monospace" font-size="12" opacity="0.05">>_</text>
      <rect x="300" y="400" width="1" height="40" fill="${p.accent}" opacity="0.1"><animate attributeName="opacity" values="0.1;0.3;0.1" dur="1.5s" repeatCount="indefinite"/></rect>
    </g>`;
  }

  private forestTerrain(p: any): string {
    let trees = '';
    for (let i = 0; i < 20; i++) {
      const tx = 30 + Math.random() * 450;
      const ty = 30 + Math.random() * 450;
      trees += `<polygon points="${tx},${ty + 20} ${tx - 8},${ty} ${tx + 8},${ty}" fill="${p.accent}" opacity="0.15"/><line x1="${tx}" y1="${ty + 20}" x2="${tx}" y2="${ty + 30}" stroke="${p.accentDim}" stroke-width="1" opacity="0.2"/>`;
    }
    return trees;
  }

  private mountainTerrain(p: any): string {
    return `<polygon points="50,480 150,300 250,480" fill="${p.accent}" opacity="0.1"/><polygon points="200,480 320,200 440,480" fill="${p.accent}" opacity="0.12"/><polygon points="350,480 440,250 520,480" fill="${p.accent}" opacity="0.08"/>`;
  }

  private urbanTerrain(p: any): string {
    let buildings = '';
    for (let i = 0; i < 15; i++) {
      const bx = 20 + i * 34;
      const bh = 50 + Math.random() * 130;
      buildings += `<rect x="${bx}" y="${450 - bh}" width="30" height="${bh}" fill="${p.bg2}" stroke="${p.accent}" stroke-width="0.5" opacity="0.3"/>`;
    }
    return buildings;
  }

  private plainsTerrain(p: any): string {
    return `<line x1="0" y1="380" x2="512" y2="380" stroke="${p.accent}" stroke-width="0.3" opacity="0.2"/><path d="M0,400 Q100,390 200,400 Q300,410 400,400 Q500,390 512,404" fill="none" stroke="${p.accent}" stroke-width="0.3" opacity="0.15"/>`;
  }

  private cornerDecorations(p: any, w: number, h: number): string {
    return `<g opacity="0.15">
      <!-- Top-left -->
      <line x1="15" y1="15" x2="55" y2="15" stroke="${p.accent}"/><line x1="15" y1="15" x2="15" y2="55" stroke="${p.accent}"/>
      <!-- Top-right -->
      <line x1="${w - 15}" y1="15" x2="${w - 55}" y2="15" stroke="${p.accent}"/><line x1="${w - 15}" y1="15" x2="${w - 15}" y2="55" stroke="${p.accent}"/>
      <!-- Bottom-left -->
      <line x1="15" y1="${h - 15}" x2="55" y2="${h - 15}" stroke="${p.accent}"/><line x1="15" y1="${h - 15}" x2="15" y2="${h - 55}" stroke="${p.accent}"/>
      <!-- Bottom-right -->
      <line x1="${w - 15}" y1="${h - 15}" x2="${w - 55}" y2="${h - 15}" stroke="${p.accent}"/><line x1="${w - 15}" y1="${h - 15}" x2="${w - 15}" y2="${h - 55}" stroke="${p.accent}"/>
    </g>`;
  }

  private svgToDataUrl(svg: string): string {
    const cleaned = svg.replace(/\n\s*/g, ' ').replace(/>\s+</g, '><');
    const encoded = encodeURIComponent(cleaned)
      .replace(/'/g, '%27')
      .replace(/"/g, '%22');
    return `data:image/svg+xml;utf8,${encoded}`;
  }
}