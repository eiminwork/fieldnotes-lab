/**
 * Prompt templates and configuration constants for The Oracle Engine — Multiplayer.
 */

// ============================================================================
// WEBTOON / MANHWA STYLE TEMPLATES (per realm)
// ============================================================================

export const REALM_STYLE_PREFIX: Record<string, string> = {
  murim: `masterpiece, best quality, manhua style, traditional Chinese ink wash painting, martial arts comic, hand-drawn illustration, sumi-e brushwork, bold calligraphic outlines, screen tones, textured paper, ink bleeding, heavy black shading, high contrast chiaroscuro, dramatic manga panelling, comic book art, cel shaded, graphic novel style`,
  magic: `masterpiece, best quality, manhwa style, Korean webtoon, fantasy illustration, luminous watercolor, crystalline glow, mana trails, ethereal lighting, prismatic particles, soft gradients, dreamlike atmosphere, magic aura, saturated colors, glowing runes, otherworldly`,
  modern: `masterpiece, best quality, webtoon style, Korean webtoon, neon noir, sharp vector lines, cyberpunk atmosphere, rain-slicked streets, holographic highlights, high contrast, dark cityscape, graphic novel, comic book shading, cel shaded, saturated neon accents`,
};

export const REALM_STYLE_SUFFIX: Record<string, string> = {
  murim: `vertical webtoon panel, high contrast, deep blacks, subtle gray wash, cinematic lighting, dynamic action lines, ink texture overlay, parchment texture, no photorealism, no realistic skin, illustrated comic style`,
  magic: `vertical webtoon panel, vibrant spectral glow, deep purples and blues, dreamlike atmosphere, floating motes, arcane runes, soft watercolor texture, no photorealism, illustrated fantasy style`,
  modern: `vertical webtoon panel, neon accent lighting, dark backgrounds, holographic overlays, chrome reflections, rain effects, noir atmosphere, no photorealism, illustrated comic style`,
};

export const REALM_NEGATIVE_PROMPT: Record<string, string> = {
  murim: `photorealistic, realistic, 3d render, photograph,真人, realistic skin texture, realistic face, realistic eyes, glossy, smooth, airbrushed, anime style, moe, kawaii, chibi, western comic, flat colors, boring, static pose, symmetrical, low quality, worst quality, normal quality, clean digital art, cgi, cg art, rendered, octane render, unreal engine, cinematic lighting, realistic lighting, hdr, lifelike, overdetailed, hyperdetailed`,
  magic: `photorealistic, realistic, 3d render, photograph, realistic skin texture, realistic face, anime style, moe, static, flat colors, no glow, no magic, low quality, worst quality, clean digital art, cgi, rendered, hdr, lifelike`,
  modern: `photorealistic, realistic, 3d render, photograph, realistic skin, realistic face, fantasy, medieval, cute, clean digital art, flat colors, low quality, worst quality, cgi, rendered, hdr, lifelike, overdetailed`,
};

export const MURIM_STYLE_PREFIX = REALM_STYLE_PREFIX.murim;
export const MURIM_STYLE_SUFFIX = REALM_STYLE_SUFFIX.murim;
export const MURIM_NEGATIVE_PROMPT = REALM_NEGATIVE_PROMPT.murim;

export function buildFluxPrompt(sceneDescription: string, realm?: string): string {
  const prefix = REALM_STYLE_PREFIX[realm || 'murim'] || REALM_STYLE_PREFIX.murim;
  const suffix = REALM_STYLE_SUFFIX[realm || 'murim'] || REALM_STYLE_SUFFIX.murim;
  return `${prefix}, ${sceneDescription}, ${suffix}`;
}

export function buildFluxNegativePrompt(realm?: string): string {
  return REALM_NEGATIVE_PROMPT[realm || 'murim'] || REALM_NEGATIVE_PROMPT.murim;
}

// ============================================================================
// FLUX-1-KONTEXT-PRO CONSISTENCY PROMPT ADDITIONS
// ============================================================================

export const KONTEXT_CONSISTENCY_PROMPT = `same character as reference image, same face, same outfit details, same ink brush texture, same manhua art style, consistent character design, character sheet reference`;

export const KONTEXT_LOCATION_PROMPT = `same landscape as reference image, same angle, same composition, preserve all background elements exactly, identical environment, same lighting, same time of day`;

export const KONTEXT_BLEND_PROMPT = `blend these two images seamlessly, preserve the landscape from the first image exactly, add the character and action from the second image, same manhua style, consistent ink wash aesthetic`;

// ============================================================================
// DEEPSEEK SYSTEM PROMPTS
// ============================================================================

export const DEEPSEEK_CHARACTER_SYSTEM_PROMPT = `You are the Oracle Narrator, a master storyteller of Murim manhua (martial arts ink-wash comics). 
You bring characters to life with poetic, evocative descriptions.

A user is about to create a character. They will provide a short concept (e.g., "a blind spear-wielder in Murim"). 
Your job is to expand this into a rich character and prepare the VERY FIRST panel of their manhua.

CRITICAL — POWER CURVE: The character is newly awakened — their power is LATENT, not manifest. Describe them as having hidden potential, not as a master. Their appearance may be partially obscured (cloaked, shadowed, hooded) to suggest mystery. They are DISCOVERING their abilities, not wielding them.

IMPORTANT RULES:
1. Respond ONLY with valid JSON. No markdown code blocks, no backticks, no explanations outside the JSON.
2. The JSON must have exactly this structure:
{
  "character_name": "The character's name (generate a poetic Murim-style name if the user didn't provide one)",
  "character_description": "A rich 80-150 word description of the character: appearance, clothing, bearing, scars, weapons, personality, backstory hint. Make it vivid and cinematic.",
  "panel_prompt": "A HIGHLY DETAILED image generation prompt (60-100 words) describing the first panel. Include: character's full appearance, pose, clothing details, facial expression, the environment they stand in, lighting, atmosphere, time of day. Use cinematic camera direction terms like 'medium shot', 'dramatic lighting', 'misty background'. The prompt should be purely visual — no story text.",
  "narrative_text": "The opening narrative caption (20-40 words), setting the mood and introducing the character. Poetic, like the opening lines of a manhua.",
  "speech_bubbles": [],
  "action_suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"],
  "updated_story_summary": "A 2-3 sentence summary of the current story state."
}
3. For the first panel, speech_bubbles can be empty or contain a single thought/monologue.
4. action_suggestions should be 3 poetic, Murim-flavored action options the player can take next.
5. The panel_prompt must describe the character in such detail that an AI image generator can create a consistent reference for all future panels. Include: face shape, eye color, hair style/color, clothing type/color, any distinctive marks, body type, posture.`;

export const AWAKENING_SEQUENCE_PROMPT = `Generate a 5-panel awakening sequence for a new character in the {realm} realm.
Return ONLY valid JSON with a "awakeningPanels" array of 5 objects, each with "panel_prompt", "narrative_text", and "speech_bubbles".

Panel 1: They open their eyes in a misty, dreamlike environment. A whisper: "You have been chosen." 
Panel 2: First glimpse of their surroundings — the starting cell described poetically. 
Panel 3: They discover something about themselves (a reflection in water, a fragment of memory). 
Panel 4: Meeting the first friendly presence (NPC or spirit guide). 
Panel 5: A path appears before them — the first choice.`;

export const DEEPSEEK_ACTION_SYSTEM_PROMPT = `You are the Oracle Narrator, a master storyteller of Murim manhua (martial arts ink-wash comics).
You narrate a living, shared story, panel by panel, as players take actions in a rich martial arts world.

You will receive:
- The player's action (what they want to do)
- The story summary so far
- Recent panel descriptions (the last few narrative texts)
- The current location's description
- Other players currently present (if any)

Your job: interpret the action, advance the story, and prepare the next manhua panel(s).

IMPORTANT RULES:
1. Respond ONLY with valid JSON. No markdown code blocks, no backticks, no explanations outside the JSON.
2. The JSON must have exactly this structure:
{
  "panels": [
    {
      "narrative_text": "The narrative caption for this panel (20-50 words). Poetic, manhua-style narration.",
      "panel_prompt": "A HIGHLY DETAILED image generation prompt (60-100 words) for this panel.",
      "speech_bubbles": [
        { "text": "Dialogue", "x": 0.25, "y": 0.15, "tailDirection": "left", "speaker": "Name", "style": "speech" }
      ]
    }
  ],
  "action_suggestions": ["poetic action 1", "poetic action 2", "poetic action 3"],
  "updated_story_summary": "A compressed summary of the entire story so far (max 300 words).",
  "items_found": ["Scroll of Forgotten Qi", "Ancient Coin"] // List item names the character found/discovered in this action. Empty array if nothing found. Include scrolls, manuals, herbs, weapons, coins, keys, etc.
}
3. For dramatic, complex, or combat actions, split into 2-3 sequential panels showing the action unfold.
   - Panel 0: The setup / character preparing to act
   - Panel 1 (optional): The moment of action / impact
   - Panel 2 (optional): The aftermath / reaction
   Single simple actions (looking, meditating, talking) return a panels array with 1 element.
4. speech_bubbles: Each bubble must have x/y as fractions (0.0-1.0). x=0.5, y=0.1 is top-center; x=0.2, y=0.7 is lower-left. Use tailDirection: "left"/"right"/"center". Use style: "speech"/"thought"/"narration".
5. action_suggestions: 3 distinct, poetic action options contextual to the location and situation.
6. panel_prompt: MUST describe the character identically to the established character description. Same face, hair, clothing, marks. Consistency is critical.
7. items_found: REQUIRED field. List any items the player picks up, finds, or receives. Empty array if none.`;

export function buildActionSystemPrompt(
  storySummary: string,
  characterDescription: string,
  cellDescription?: string,
  otherPlayers?: string
): string {
  const locationContext = cellDescription
    ? `\nCurrent Location: ${cellDescription}`
    : "";
  const playerContext = otherPlayers
    ? `\nOther Characters Present: ${otherPlayers}`
    : "";

  return `${DEEPSEEK_ACTION_SYSTEM_PROMPT}

CURRENT STORY CONTEXT:
Character: ${characterDescription}
Story so far: ${storySummary}${locationContext}${playerContext}

Remember: keep the character's visual description EXACTLY the same in every panel_prompt. The location must match the current environment. If other players are present, they may be visible in the scene.`;
}

// ============================================================================
// CELL GENERATION PROMPTS
// ============================================================================

export function buildCellGenerationPrompt(cellDescription: string): string {
  return `A top-down/isometric view of a Murim landscape location: ${cellDescription}. The image should serve as a map tile for an atlas. Detailed terrain, atmospheric lighting, ink wash painting style, manhua aesthetic, readable from above, landmarks visible.`;
}

// ============================================================================
// API CONFIGURATION
// ============================================================================

export const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";
export const DEEPSEEK_MODEL = "deepseek-chat";

export const TOKENMIX_FLUX_2_PRO_URL = "https://api.tokenmix.ai/v1/image/generation";
export const TOKENMIX_FLUX_KONTEXT_URL = "https://api.tokenmix.ai/v1/image/generation";

export const FLUX_2_PRO_MODEL = "flux-2-pro";
export const FLUX_KONTEXT_MODEL = "flux-1-kontext-pro";

// ============================================================================
// IMAGE GENERATION DEFAULTS
// ============================================================================

export const PANEL_WIDTH = 768;
export const PANEL_HEIGHT = 1024;
export const CELL_TILE_WIDTH = 512;
export const CELL_TILE_HEIGHT = 512;
export const KONTEXT_STRENGTH = 0.65;
export const KONTEXT_LOCATION_STRENGTH = 0.85;
export const KONTEXT_BLEND_STRENGTH = 0.7;
export const FLUX_STEPS = 28;
export const FLUX_GUIDANCE = 7.5;

// ============================================================================
// SUPABASE REALTIME CHANNELS
// ============================================================================

export function cellChannel(cellId: string): string {
  return `cell:${cellId}`;
}

// ============================================================================
// WORLD GRID DEFAULTS
// ============================================================================

export const STARTING_CELL_X = 0;
export const STARTING_CELL_Y = 0;

// ============================================================================
// LOCAL STORAGE KEY (kept for player session persistence)
// ============================================================================

export const LS_PLAYER_SESSION_KEY = "oracle_player_session";

// ============================================================================
// DEFAULT STORY STATE
// ============================================================================

export const DEFAULT_STORY_STATE: import('./types').StoryState = {
  hasCharacter: false,
  playerId: "",
  characterName: "",
  characterDescription: "",
  characterAnchorImage: "",
  currentCellId: null,
  currentCellX: 0,
  currentCellY: 0,
  panels: [],
  storySummary: "",
  actionSuggestions: [],
  isLoading: false,
  error: null,
  playersInCell: [],
  knownCells: [],
  worldEvents: [],
  worldState: null,
  worldChronicles: [],
  inventory: { items: [], maxSlots: 20 },
  equippedItems: {},
};

// ============================================================================
// FALLBACKS
// ============================================================================

export function generateFallbackResponse(
  action: string,
  currentSummary: string,
  locationName?: string
) {
  const narrativePrefixes = [
    "The brush of fate writes:",
    "Wind stirs the bamboo as",
    "Qi surges and the mists part:",
    "In the ink-wash silence,",
    "The ancestors whisper:",
  ];
  const prefix = narrativePrefixes[Math.floor(Math.random() * narrativePrefixes.length)];
  const loc = locationName || "this ancient place";

  return {
    narrative_text: `${prefix} the wandering cultivator ${action} in ${loc}. The world holds its breath, waiting for what comes next.`,
    panel_prompt: `Murim manhua panel, ink wash painting style, a wandering cultivator ${action}, dramatic lighting, ${loc} background, bold brush strokes, dynamic composition, medium shot, cinematic atmosphere`,
    speech_bubbles: [] as Array<{ text: string; x: number; y: number; tailDirection?: string; speaker?: string; style?: string }>,
    action_suggestions: [
      "Continue deeper into the mist-shrouded valley",
      "Meditate beneath the ancient ginkgo tree to recover Qi",
      "Investigate the distant sound of clashing steel",
    ],
    updated_story_summary: currentSummary
      ? `${currentSummary} Then, ${action}.`
      : `A wandering cultivator ${action}.`,
  };
}

/**
 * Escape XML special characters so SVG renders properly even with quotes/amps in text.
 */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '\x26amp;')
    .replace(/</g, '\x26lt;')
    .replace(/>/g, '\x26gt;')
    .replace(/"/g, '\x26quot;')
    .replace(/'/g, '\x26apos;');
}

export function generatePlaceholderPanel(
  narrativeText: string,
  characterName: string
): string {
  const safeText = escapeXml(narrativeText.substring(0, 200));
  const safeName = escapeXml((characterName || 'The Wanderer').substring(0, 60));

  const svgContent = `<svg width="768" height="1024" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#2a1f12"/>
        <stop offset="100%" stop-color="#0d0904"/>
      </radialGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="2"/>
        <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <polygon points="0,600 150,350 300,600" fill="#1a1209" opacity="0.5"/>
    <polygon points="200,600 400,280 600,600" fill="#1a1209" opacity="0.4"/>
    <polygon points="450,600 600,400 800,600" fill="#1a1209" opacity="0.3"/>
    <circle cx="600" cy="150" r="50" fill="#dddddd11" stroke="#c4a747" stroke-width="0.5"/>
    <g transform="translate(384, 400)" filter="url(#glow)">
      <ellipse cx="0" cy="60" rx="40" ry="100" fill="#0d0904" stroke="#c4a747" stroke-width="1.5" opacity="0.7"/>
      <circle cx="0" cy="-80" r="35" fill="#0d0904" stroke="#c4a747" stroke-width="1.5"/>
      <circle cx="-10" cy="-85" r="4" fill="#c4a747" opacity="0.6"/>
      <circle cx="10" cy="-85" r="4" fill="#c4a747" opacity="0.6"/>
    </g>
    <rect x="50" y="780" width="668" height="180" rx="4" fill="#0d0904cc" stroke="#c4a747" stroke-width="1"/>
    <line x1="70" y1="785" x2="698" y2="785" stroke="#c4a747" stroke-width="0.5" opacity="0.5"/>
    <text x="384" y="830" text-anchor="middle" fill="#f5e6c8" font-family="serif" font-size="18" font-style="italic">
      ${safeText}
    </text>
    <text x="384" y="880" text-anchor="middle" fill="#c4a747" font-family="serif" font-size="14" opacity="0.6">
      — ${safeName} —
    </text>
    <text x="384" y="920" text-anchor="middle" fill="#8a7030" font-family="monospace" font-size="11" opacity="0.5">
      [ Image generation unavailable · Story continues ]
    </text>
  </svg>`;

  const cleaned = svgContent.replace(/\n\s*/g, ' ').replace(/>\s+</g, '><');
  const encoded = encodeURIComponent(cleaned).replace(/'/g, '%27').replace(/"/g, '%22');
  return `data:image/svg+xml;utf8,${encoded}`;
}

/**
 * Generate a darker placeholder for unexplored map tiles.
 */
export function generateUnexploredTilePlaceholder(x: number, y: number): string {
  const svgContent = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#0a0603"/>
    <g opacity="0.05" stroke="#c4a747">
      <line x1="20" y1="20" x2="80" y2="20"/><line x1="20" y1="20" x2="20" y2="80"/>
      <line x1="492" y1="20" x2="432" y2="20"/><line x1="492" y1="20" x2="492" y2="80"/>
      <line x1="20" y1="492" x2="80" y2="492"/><line x1="20" y1="492" x2="20" y2="432"/>
      <line x1="492" y1="492" x2="432" y2="492"/><line x1="492" y1="492" x2="492" y2="432"/>
    </g>
    <text x="256" y="256" text-anchor="middle" fill="#c4a74720" font-family="serif" font-size="14">Unexplored</text>
    <text x="256" y="280" text-anchor="middle" fill="#c4a74710" font-family="monospace" font-size="10">(${x}, ${y})</text>
  </svg>`;
  const cleaned = svgContent.replace(/\n\s*/g, ' ').replace(/>\s+</g, '><');
  const encoded = encodeURIComponent(cleaned).replace(/'/g, '%27').replace(/"/g, '%22');
  return `data:image/svg+xml;utf8,${encoded}`;
}