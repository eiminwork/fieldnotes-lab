# ORACLE ENGINE — COMPREHENSIVE IMPLEMENTATION PLAN

## [Overview]

Transform the Oracle Engine from its current prototype state into a production-ready, secure, high-quality manhwa-style multiplayer storytelling platform with a sustainable subscription model, all World Bible systems implemented, and zero premium feature gates.

This plan covers seven phases addressing every issue identified during the audit: security vulnerabilities (including exposed API keys in .env.local), the art style overhaul from ink-wash to modern manhwa/webtoon quality (Northern Blade aesthetic), subscription model restructure to €9.99 entry with €4.99 character slots, multi-panel sequences for complex actions, character power curve balancing, location/character consistency engine, NPC persistence, party system, combat synthesis, legacy/death systems, item durability, and all missing World Bible features. The plan prioritizes security and the core gameplay loop first, then expands outward to missing systems.

---

## [Types]

Complete type system overhaul to support multi-panel sequences, player authentication, and expanded game systems.

### Existing Types to Modify

**`lib/types.ts` Panel interface** — Add `multiPanelSequence` field:
```typescript
export interface Panel {
  id: string;
  imageUrl: string;
  narrativeText: string;
  speechBubbles: SpeechBubble[];
  createdAt: string;
  sequence: number;
  isConsistent: boolean;
  playerId?: string;
  playerName?: string;
  playerAnchorImage?: string;
  // NEW:
  groupId?: string;           // groups panels that belong to same action
  groupIndex?: number;        // 0-based index within the group
  groupTotal?: number;        // total panels in this action's group
}
```

**`lib/types.ts` StoryState interface** — Add action group tracking:
```typescript
export interface StoryState {
  // ...existing fields...
  // NEW:
  pendingPanelGroup: Panel[] | null;  // multi-panel group being received
}
```

**`lib/types.ts` StoryActionApiResponse** — Support multi-panel return:
```typescript
export interface StoryActionApiResponse {
  success: boolean;
  data?: {
    panel: Panel;        // keep for single-panel backwards compat
    panels?: Panel[];    // NEW: multi-panel sequence
    updatedStorySummary: string;
    actionSuggestions: string[];
    isConsistent: boolean;
  };
  error?: string;
}
```

**`lib/types.ts` CharacterCreationResponse** — Add tutorial sequence:
```typescript
export interface CharacterCreationResponse {
  // ...existing fields...
  // NEW:
  tutorialPanels?: Array<{
    panel_prompt: string;
    narrative_text: string;
    speech_bubbles: SpeechBubble[];
  }>;
}
```

### New Types

**`lib/types/auth.ts`** — Rate limiting and security types:
```typescript
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message: string;
}

export interface SecurityHeaders {
  contentSecurityPolicy: string;
  xFrameOptions: string;
  xContentTypeOptions: string;
  strictTransportSecurity: string;
}
```

**`lib/types/combat.ts`** — Add BeastAI combat integration types:
```typescript
export interface BeastCombatRound {
  intentId: string;
  playerAction: CombatIntent;
  beastAction: string;
  synthesis: CombatSynthesis;
  panelSequence: Panel[];
}
```

**`lib/types/party.ts`** — New file for party system types:
```typescript
export interface Party {
  id: string;
  leaderCharacterId: string;
  members: PartyMember[];
  name: string | null;
  isRaidGroup: boolean;
  createdAt: string;
}

export interface PartyMember {
  characterId: string;
  joinedAt: string;
  role: 'leader' | 'member';
}
```

**`lib/types/legacy.ts`** — Enhanced legacy types for Eternal Library:
```typescript
export interface EternalTome {
  id: string;
  characterName: string;
  speciesName: string;
  realm: string;
  totalPanels: number;
  tombstoneText: string;
  panels: Panel[];
  annotations: TomeAnnotation[];
  diedAt: string;
}

export interface TomeAnnotation {
  playerId: string;
  playerName: string;
  text: string;
  panelId: string | null;
  createdAt: string;
}
```

**`lib/types/npc.ts`** — Enhanced NPC relationship types:
```typescript
export interface NpcDialogueResponse {
  npcName: string;
  speech: string;
  mood: string;
  relationshipDelta: number;
  options: string[];
  visualPrompt: string;
}
```

---

## [Files]

All file modifications organized by implementation phase.

### Phase 0 — Security & Foundation (pre-requisite)

**New files:**
- `packages/oracle-engine/middleware.ts` — Rate limiting middleware using in-memory store + Redis fallback. Rate-limits /api/story/action to 10 req/min/player, /api/character/create to 5 req/hour/IP, auth endpoints to 3 req/min. Injects security headers (CSP, X-Frame-Options, HSTS, X-Content-Type-Options).
- `packages/oracle-engine/lib/rate-limiter.ts` — In-memory token bucket rate limiter with configurable window and max requests. Auto-cleanup of stale entries every 60 seconds.

**Modified files:**
- `packages/oracle-engine/.env.example` (new, renamed from .env.local for security) — Template without real keys. Add warning about NEVER committing .env.local.
- `packages/oracle-engine/.gitignore` — Add `.env.local` if not already present, add `*.key` patterns
- `packages/oracle-engine/next.config.js` — Add security headers configuration, rate limiting environment variable passthrough
- `packages/oracle-engine/src/services/oracle-engine.ts` lines 148-153 — Move ink drops DEDUCTION to BEFORE any API calls. If API call fails, REFUND the ink drops
- `packages/oracle-engine/app/api/story/action/route.ts` — Add rate limiter import, deduct ink before external calls, validate action length (max 1000 chars), sanitize error messages
- `packages/oracle-engine/app/api/character/create/route.ts` — Add rate limiter, validate concept (max 200 chars), sanitize error messages
- `packages/oracle-engine/app/api/auth/login/route.ts` — Add rate limiter, sanitize error responses (never reveal if email exists or not)
- `packages/oracle-engine/app/api/auth/register/route.ts` — Add rate limiter, sanitize errors
- `packages/oracle-engine/lib/auth.ts` — Add token rotation on login, enforce httpOnly cookies for session, add stronger JWT secret warning
- `packages/oracle-engine/lib/supabase.ts` — Add environment variable validation, throw descriptive errors on missing config
- `packages/oracle-engine/lib/db.ts` — Add input sanitization for dynamic table names (already whitelisted but add explicit check)

### Phase 0.2 — Art Style Overhaul

**Modified files:**
- `packages/oracle-engine/lib/constants.ts`:
  - Replace `MURIM_STYLE_PREFIX` (line 9): Change from "ink wash painting" to "masterpiece, best quality, korean manhwa style, webtoon, screen tones, halftone patterns, dynamic lineart, high contrast, detailed character, cinematic lighting, dramatic shadows, action manga style"
  - Replace `MURIM_STYLE_SUFFIX` (line 11): "vertical webtoon panel, high contrast inking, gray midtones, dramatic screen tones, cinematic composition"
  - Add `MAGIC_STYLE_PREFIX` and `MODERN_STYLE_PREFIX` with appropriate manhwa styles
  - Add `buildPanelPrompt(realm, sceneDescription)` function that selects realm-appropriate style
  - Replace all SVGs in `generatePlaceholderPanel()` lines 229-268 with manhwa-style panels instead of ink-wash
  - Update `generateFallbackResponse()` panel_prompt to use manhwa terminology
- `packages/oracle-engine/src/services/narrative-director.ts` lines 373-378 — Replace realm art style strings from "ink wash painting, sumi-e" / "luminous watercolor" / "neon noir webtoon" to proper manhwa styles:
  - Murim: "korean manhwa style, martial arts webtoon, dynamic action lines, screen tones, high contrast inking"
  - Magic: "fantasy manhwa style, luminous effects, magical glow, manhwa panel composition, halftone textures"
  - Modern: "sci-fi manhwa style, neon highlights, sharp vector lines, cyberpunk webtoon, screen tone shadows"
- `packages/oracle-engine/src/services/visual-forge.ts`:
  - Replace `REALM_PALETTES` (lines 63-93) — Change color schemes from dark ink-wash to manhwa-appropriate: brighter whites (#f5f0e8), grayer midtones (#8a8078), black inking (#1a1a1a), warm paper tones for backgrounds
  - Update `buildPanelSvg()` (line 210) — Add screen tone overlay patterns (dot grid, diagonal crosshatch) as SVG defs
  - Update `renderBackgroundElements()` (line 275) — Replace mountain/bamboo/crystal/neon backgrounds with manhwa-style detailed environments
  - Update `renderCharacterSilhouette()` (line 326) — More detailed character rendering, not just silhouettes
  - Update `generatePortrait()` (line 143) — Manhwa-style portrait layout
- `packages/oracle-engine/app/globals.css` — Replace ink-splash decorations with manhwa-style screen tone patterns, halftone backgrounds, webtoon scroll styling
- `packages/oracle-engine/app/game/page.tsx` — Replace ink-splash divs (lines 219-223) with webtoon-appropriate decorations

### Phase 0.3 — Subscription Model Restructure

**Modified files:**
- `packages/oracle-engine/lib/types/player.ts`:
  - Rewrite `SUBSCRIPTION_PLANS` (lines 52-92):
    ```typescript
    free: { tier: 'free', name: 'Free Ink', price: 0, inkDropsPerMonth: 0, characterSlots: 0, features: ['Spectator mode only', 'Browse Eternal Library'] },
    base: { tier: 'base', name: 'Brush Disciple', price: 999, inkDropsPerMonth: 2000, characterSlots: 1, features: ['2000 ink drops/month', '1 character slot', 'All realms and features', 'Standard panel queue'] },
    inkweaver: { tier: 'inkweaver', name: 'Inkweaver', price: 2499, inkDropsPerMonth: 6000, characterSlots: 2, features: ['6000 ink drops/month', '2 character slots', 'Priority panel generation', 'All features unlocked'] },
    chosen: { tier: 'chosen', name: "Oracle's Chosen", price: 4499, inkDropsPerMonth: 15000, characterSlots: 4, features: ['15000 ink drops/month', '4 character slots', 'Unlimited priority queue', 'All features unlocked', 'All cosmetic frames included'] },
    ```
  - Update `EXTRA_SLOT_PRICE` constant: 499 (€4.99/month per extra slot)
  - Update `INK_DROP_PACKS` (lines 94-99): 499 for 500 drops, 1199 for 1500, 2499 for 4000
  - Remove feature-locked strings from ALL plans — no feature gates
  - Remove `AUCTION_FEE_PERCENT` override (keep at 5%)
- `packages/oracle-engine/app/api/economy/ink-shop/route.ts` — Update to return new pricing
- `packages/oracle-engine/app/api/auth/register/route.ts` — Change default subscription_tier from 'base' to 'free' (no free ink drops), change default subscription_status to 'trialing' (24-hour trial with 500 drops)
- `packages/oracle-engine/app/api/character/create/route.ts`:
  - Line 96: Change ink_drops from 2000 to 500
  - Line 97: Change ink_drops_monthly_allowance from 2000 to 0 (trial drops don't reset)
  - Line 98: Change subscription_tier from "base" to "free"
- `packages/oracle-engine/src/services/oracle-engine.ts` line 101-103 — Change starting ink drops from 2000 to 500

### Phase 1.1 — Multi-Panel Sequences

**Modified files:**
- `packages/oracle-engine/lib/types.ts` — Add groupId/groupIndex/groupTotal to Panel, update response types
- `packages/oracle-engine/lib/constants.ts`:
  - Update `DEEPSEEK_ACTION_SYSTEM_PROMPT` (line 55-88): Add instruction: "For dramatic, complex, or combat actions, split into 2-3 sequential panels. Return an array `panels` containing each panel's data. Each panel has narrative_text, panel_prompt, speech_bubbles. Single simple actions return a panels array with 1 element."
  - Update `buildActionSystemPrompt()` (lines 90-110): Add the multi-panel instruction to the system prompt context
  - Update `generateFallbackResponse()` (lines 195-223): Return panels array with single element for fallback
- `packages/oracle-engine/app/api/story/action/route.ts`:
  - After LLM response: if `panels` array has > 1 item, generate images for EACH panel using Flux pipeline
  - Store ALL panels in Supabase with shared `groupId` (uuid) and sequential `groupIndex`
  - Return panels array in response data
- `packages/oracle-engine/context/StoryContext.tsx`:
  - Add `ADD_PANEL_GROUP` action type that takes Panel[] and appends all panels with duplicate checking
  - Add `addPanelGroup` context method
- `packages/oracle-engine/hooks/useStory.ts`:
  - Update `submitAction()` to handle `panels` array response (lines 167-181)
  - Call `addPanelGroup` instead of `addPanel` when multiple panels returned
- `packages/oracle-engine/app/game/page.tsx`:
  - Wrap multi-panel sequences in animation: panels fade in one by one with 500ms delay between them
  - Show "Continue reading" button between multi-panel groups

### Phase 1.2 — Character Power Curve

**Modified files:**
- `packages/oracle-engine/lib/constants.ts`:
  - Update `DEEPSEEK_CHARACTER_SYSTEM_PROMPT` (line 33-53): Add: "The character is newly awakened — their power is latent, not manifest. Describe them as having hidden potential, not as a master. Their appearance may be partially obscured (cloaked, shadowed, hooded) to suggest mystery. They are discovering their abilities, not wielding them."
  - Add `AWAKENING_SEQUENCE` prompt template for the 5-panel tutorial:
    ```
    Generate a 5-panel awakening sequence for a new character in the {realm} realm.
    Panel 1: They open their eyes in a misty, dreamlike environment. A whisper: "You have been chosen."
    Panel 2: First glimpse of their surroundings — the starting cell described poetically.
    Panel 3: They discover something about themselves (a reflection in water, a fragment of memory).
    Panel 4: Meeting the first friendly presence (NPC or spirit guide).
    Panel 5: A path appears before them — the first choice.
    ```
- `packages/oracle-engine/app/api/character/create/route.ts`:
  - Add awakening sequence generation after character creation
  - Generate 5 tutorial panels with image generation for each
  - Return tutorial panels in response
  - Add `awakeningPanels` to `CharacterCreateApiResponse.data`
- `packages/oracle-engine/hooks/useStory.ts`:
  - Update `createCharacter()` to handle tutorial panels
  - Feed awakening panels into state on creation
- `packages/oracle-engine/app/game/page.tsx`:
  - Add "Awakening Phase" banner when tutorial is active
  - Restrict action wheel to limited options during tutorial (observe, explore, listen only)
- `packages/oracle-engine/src/services/oracle-engine.ts`:
  - Add cooldown tick system to `resolvePlayerAction()`:
    - After resolving action, decrement cooldowns on all arts by 1
    - Arts with `cooldownRemaining > 0` are removed from the action wheel
  - Prevent innate arts from being available immediately: new characters have all innate arts on cooldown (epic: 10 actions, mythic: 30 actions, rare: 5 actions)

### Phase 1.3 — Location & Character Consistency

**Modified files:**
- `packages/oracle-engine/lib/types/cell.ts` — Add `canonicalImageUrl` field to `HexCell` interface:
  ```typescript
  canonicalImageUrl?: string; // landscape-only background image, no characters
  ```
- `packages/oracle-engine/lib/types.ts` — Add `canonicalImageUrl` to `Cell` client interface
- `packages/oracle-engine/src/services/oracle-engine.ts` `generateCell()` (line 236-264):
  - After generating the cell, create a canonical landscape image using VisualForge (landscape only, no characters)
  - Store URL in cells.reference_images or new canonicalImageUrl field
- `packages/oracle-engine/app/api/story/action/route.ts`:
  - In STEP 0 (line 73-119): Also fetch cell's canonical image URL from cells table
  - In STEP 2B (line 203-213): Always pass cell canonical image as primary reference
  - Store generated panel's background as the new canonical image if cell doesn't have one yet
- `packages/oracle-engine/app/api/items/equip/route.ts`:
  - After equipping an item, regenerate character portrait with the new equipment visible
  - Update character's `character_anchor_url` in players table
  - Return new anchor URL so frontend updates
- `packages/oracle-engine/hooks/useStory.ts`:
  - After equip response, update `characterAnchorImage` in state
- `packages/oracle-engine/src/services/visual-forge.ts`:
  - Add `generateConsistentPanel()` method that takes cell background + character anchor + action and produces composited panel

### Phase 2.1 — NPC Persistence & Relationships

**New files:**
- `packages/oracle-engine/app/api/npcs/dialogue/route.ts` — POST endpoint for NPC conversation. Accepts { npcId, playerId, actionText }. Returns NPC response with relationship delta.
- `packages/oracle-engine/app/api/npcs/shop/route.ts` — GET endpoint returns NPC's shop inventory. POST endpoint handles buying/selling with relationship-based pricing.

**Modified files:**
- `packages/oracle-engine/app/api/story/action/route.ts` — Add NPC context to LLM system prompt: list NPCs in the cell with their names, roles, and what they remember about the player
- `packages/oracle-engine/src/services/support-services.ts`:
  - Update NPC-related classes to support relationship tracking
  - Add `updateRelationship()` method that modifies npc.relationshipMap based on player action
- `packages/oracle-engine/lib/types/npc.ts` — Already exists, ensure relationship map is properly typed

### Phase 2.2 — Party System

**New files:**
- `packages/oracle-engine/app/api/party/create/route.ts` — POST, creates a party with player as leader
- `packages/oracle-engine/app/api/party/invite/route.ts` — POST, sends party invite
- `packages/oracle-engine/app/api/party/join/route.ts` — POST, accepts invite
- `packages/oracle-engine/app/api/party/leave/route.ts` — POST, leaves/disbands party

**Modified files:**
- `packages/oracle-engine/app/api/story/action/route.ts` — Add party context: if player is in a party, broadcast panel to all party members in the same cell via the party channel
- `packages/oracle-engine/hooks/useStory.ts` — Add party subscription channel (Supabase Realtime: `party:{partyId}`)
- `packages/oracle-engine/context/StoryContext.tsx` — Add party state: `partyId`, `partyMembers`, party chat buffer

### Phase 2.3 — Legacy & Death Systems

**New files:**
- `packages/oracle-engine/app/api/library/route.ts` — GET endpoint. Returns list of all dead characters' Eternal Tomes (legacy_records joined with their panels). Supports filtering by realm.
- `packages/oracle-engine/app/api/library/[legacyId]/route.ts` — GET endpoint. Returns full Eternal Tome data (character info + all panels + annotations).
- `packages/oracle-engine/app/api/library/annotate/route.ts` — POST endpoint. Adds player annotation to a dead character's panel.
- `packages/oracle-engine/app/api/graves/[cellId]/route.ts` — GET endpoint. Returns all graves in a cell.
- `packages/oracle-engine/app/api/graves/visit/route.ts` — POST endpoint. Player visits a grave. Can pay respects, leave offering, claim Legend Scroll.
- `packages/oracle-engine/components/GraveMarker.tsx` — Clickable grave marker component for Atlas map.
- `packages/oracle-engine/components/EternalTomeViewer.tsx` — Full Eternal Library reading UI: vertical scroll of dead character's panels, annotation sidebar.
- `packages/oracle-engine/app/library/page.tsx` — Eternal Library full page.

**Modified files:**
- `packages/oracle-engine/src/services/death-legacy-handler.ts` — Full implementation: generate Last Panel, create legacy record, create grave feature in cell, create heirloom item, broadcast world chronicle, distribute Legend Scrolls
- `packages/oracle-engine/app/api/story/action/route.ts` — After action resolution, check for death state. If dead, call death handler
- `packages/oracle-engine/app/api/world/events/route.ts` — Add endpoint to broadcast death chronicles as world events

### Phase 2.4 — Combat Synthesis Loop

**Modified files:**
- `packages/oracle-engine/app/api/combat/intent/route.ts` (current 26 lines) — Full implementation: validate player, check target existence, call BeastAI if PvE, store intent, start response timer
- `packages/oracle-engine/app/api/combat/response/route.ts` (current 38 lines) — Full implementation: validate response, combine with intent, call NarrativeDirector for synthesis, generate multi-panel sequence, store combat session
- `packages/oracle-engine/src/services/support-services.ts` `BeastAI` class — Wire `selectBeastAction()` to use NarrativeDirector for generating beast responses instead of random fallback
- `packages/oracle-engine/lib/constants.ts` — Add `BEAST_SYSTEM_PROMPT` template for BeastAI LLM calls

### Phase 3.1 — Frontend Overhaul

**Modified files:**
- `packages/oracle-engine/app/globals.css` — Complete rewrite of visual theme:
  - Manhwa-style color palette: warm paper (#f5f0e8), dark ink (#1a1a1a), gray midtones (#5a5a5a, #8a8a8a, #b8b8b8)
  - Screen tone pattern backgrounds (dot grid, diagonal lines)
  - Webtoon vertical scroll layout
  - Custom scrollbar styling
  - Panel border styles with manhwa-appropriate frames
- `packages/oracle-engine/app/layout.tsx` — Apply new global styles
- `packages/oracle-engine/components/ComicPanel.tsx`:
  - Manhwa-style panel border with screen tone corners
  - Speech bubble positioning for webtoon layout
  - "Continue reading" separator between panel groups
- `packages/oracle-engine/components/SpeechBubble.tsx`:
  - Modern manhwa speech bubbles: rounded rectangles with sharp pointed tails
  - Thought bubbles: cloud-like edges with small circles
  - Narration boxes: ornate rectangular borders
- `packages/oracle-engine/components/LoadingSpinner.tsx` — Replace with "brush inking" loading animation

### Phase 3.2 — Missing UI Panels

**New files:**
- `packages/oracle-engine/app/library/page.tsx` — Eternal Library browsing UI
- `packages/oracle-engine/components/EternalTomeViewer.tsx` — Full Eternal Library reading UI
- `packages/oracle-engine/components/GraveMarker.tsx` — Clickable grave icon for Atlas

**Modified files:**
- `packages/oracle-engine/app/inventory/page.tsx` — Visual inventory scroll with item vignettes. Tap→examine panel, equip/use buttons, durability visual indicator
- `packages/oracle-engine/app/economy/page.tsx` — Ink drops balance display, subscription management, top-up packs, cosmetics shop, transaction history
- `packages/oracle-engine/app/factions/page.tsx` — Browse factions, faction territory display, faction creation form, member list
- `packages/oracle-engine/app/tower/page.tsx` — Tower hub: links to Library, Auction House, Divination, Graveyard
- `packages/oracle-engine/components/AtlasMap.tsx` — Add canonical cell backgrounds, faction territory emblems, grave markers, astrolabe (time/moon/season)

---

## [Functions]

### Phase 0 — Security Functions

**New function: `rateLimiter()` in `lib/rate-limiter.ts`**
```typescript
export function createRateLimiter(config: RateLimitConfig): {
  check: (key: string) => { allowed: boolean; retryAfter: number };
  middleware: (req: Request, keyFn: (req: Request) => string) => Response | null;
}
```
Purpose: Token bucket rate limiter that tracks per-key request counts within a time window. Returns null if allowed, NextResponse.json(429) if blocked.

**Modified function: `oracle-engine.ts` `resolvePlayerAction()`** — Lines 132-231
- Move ink deduction BEFORE narrative resolution (after line 148)
- Add try/catch around external calls. On failure, refund ink
- Add check for character strength at start: if panel count < 5, restrict action types

### Phase 1.1 — Multi-Panel Functions

**New context function: `addPanelGroup()` in `context/StoryContext.tsx`**
```typescript
addPanelGroup: (panels: Panel[], updatedStorySummary: string, actionSuggestions: string[]) => void;
```
Purpose: Appends multiple panels atomically with duplicate detection. Marks group boundaries.

**Modified function: `story/action/route.ts` `POST`** — Lines 40-283
- After LLM returns response, check for `panels` array
- Generate image for EACH panel in the array
- Assign shared `groupId` and sequential `groupIndex`
- Insert all panels to Supabase
- Return panels array in response

**Modified function: `useStory.ts` `submitAction()`** — Lines 130-186
- Handle panels array vs single panel response
- Map `isConsistent` across all panels in group

### Phase 1.2 — Power Curve Functions

**Modified function: `character/create/route.ts` `POST`** — Lines 26-137
- After generating character data, generate 5 awakening/tutorial panels
- Return awakening panels in response
- Set character to "awakening" state

**Modified function: `oracle-engine.ts` `resolvePlayerAction()`**
- Add cooldown management: decrement all `cooldownRemaining` by 1 per action
- Arts with `cooldownRemaining > 0` are excluded from action wheel

### Phase 1.3 — Consistency Functions

**Modified function: `oracle-engine.ts` `generateCell()`** — Lines 236-264
- After creating cell, generate canonical landscape image via VisualForge
- Store URL in `cells.reference_images[0]` or new `canonical_image_url` field

**Modified function: `items/equip/route.ts` `POST`**
- After equipping, call VisualForge to regenerate character portrait with new equipment
- Update `players.character_anchor_url` with new portrait
- Return new anchor URL in response

### Phase 2.1 — NPC Functions

**New function: `npcs/dialogue/route.ts` `POST`**
```typescript
export async function POST(request: Request) {
  const { npcId, playerId, actionText } = await request.json();
  // Load NPC data with personality seed and relationship map
  // Call NarrativeDirector with NPC personality + relationship context
  // Update relationship map based on player action sentiment
  // Return NPC speech, mood, relationship delta, options
}
```

### Phase 2.4 — Combat Functions

**Modified function: `combat/intent/route.ts` `POST`**
- Validate player and target existence
- If target is beast, call BeastAI to generate immediate response
- Store combat session

**Modified function: `combat/response/route.ts` `POST`**
- Validate response within time window
- Call NarrativeDirector for combat synthesis
- Generate multi-panel sequence for the combat exchange
- Add panel to cell's scroll

---

## [Classes]

### Phase 1.3 — Consistency

**Modified class: `VisualForge` in `src/services/visual-forge.ts`**
- Add method `generateConsistentPanel(input: ConsistentPanelInput): Promise<VisualForgeOutput>`
  - Takes: cell canonical background URL, character anchor URL, action prompt, shot direction
  - Returns: composited panel with character superimposed on cell background
- Add method `regenerateAnchor(characterId: string, newOutfit: Record<string, unknown>): Promise<string>`
  - Regenerates character portrait with new equipment visible
  - Updates and returns new anchor URL

### Phase 2.3 — Legacy

**Modified class: `DeathLegacyHandler` in `src/services/death-legacy-handler.ts`**
- Full implementation of:
  - `executeDeath(deathCtx)`: Generate Last Panel, create legacy_record, create grave feature, create heirloom item, broadcast world chronicle, distribute Legend Scrolls
  - `generateLastPanel(character, causeOfDeath)`: Generate final manhua panel showing the character's end
  - `createGrave(character, cellId, tombstoneText)`: Add grave feature to cell
  - `distributeHeirlooms(character)`: Mark character's most iconic item as heirloom
  - `createLegendScrolls(character, allies)`: Create consumable memory items for allies

---

## [Dependencies]

**New packages:**
- No new npm packages needed. All functionality uses existing dependencies (Next.js, Supabase, pino, uuid, bcryptjs, jsonwebtoken).

**Environment variables to ADD to production (.env.example):**
```
# REQUIRED for AI features:
DEEPSEEK_API_KEY=
TOKENMIX_API_KEY=
# REQUIRED for database:
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
# SECURITY:
SESSION_SECRET=<generate with: openssl rand -base64 32>
# OPTIONAL rate limiting:
REDIS_URL=
```

**Environment variables to REMOVE from version control (already handled by .gitignore but verify):**
- `.env.local` contains REAL API keys that were exposed — ROTATE THEM IMMEDIATELY

---

## [Testing]

**Test strategy by phase:**

**Phase 0 — Security tests:**
- Manual: Run `/api/story/action` 11 times in 1 minute → 10th should succeed, 11th should return 429
- Manual: Send request with XSS payload in action field → should be stripped
- Manual: Direct call to `/api/character/create` with empty body → should return 400
- Manual: Attempt to call any endpoint with expired/invalid token → should return 401

**Phase 1.1 — Multi-panel tests:**
- Manual: Type "attack the demon lord with all your might" → observe 2-3 panels generated
- Manual: Type "look around" → observe single panel generated
- Verify: Each panel in sequence has different prompt but same character appearance
- Verify: groupId is same across all panels, groupIndex is sequential

**Phase 1.2 — Power curve tests:**
- Manual: Create new character → first 5 actions should be tutorial/awakening panels
- Manual: Observe action wheel → should only show "observe, explore, listen, examine" options during tutorial
- Manual: After 5 actions → full reveal panel should appear, all actions unlocked
- Manual: Try to use mythic ability immediately → should be on cooldown for 30 actions

**Phase 1.3 — Consistency tests:**
- Manual: Generate 3 panels in same cell → landscape background should be identical
- Manual: Equip a new cloak → next panel should show the cloak
- Verify: Cell canonical image is generated once and reused

**Phase 2+ — Integration tests:**
- Manual: Talk to NPC → NPC should remember previous conversation
- Manual: Form party → party members should see each other's panels
- Manual: Die in combat → death panel, grave, heirloom should be generated
- Manual: Visit Eternal Library → dead character's panels should be readable

---

## [Implementation Order]

Execute phases in strict sequence (Phase 0 FIRST, then 1.x, then 2.x, then 3.x) to ensure each step builds on a secure, stable foundation.

### Step 0.1: Security Hardening (3-4 hours)
1. Create `lib/rate-limiter.ts` with token bucket implementation
2. Create `middleware.ts` applying rate limiting + security headers
3. Modify `oracle-engine.ts` — move ink deduction before API calls, add refund logic
4. Modify `story/action/route.ts` — add rate limiter, input validation, error sanitization
5. Modify `character/create/route.ts` — add rate limiter, input validation
6. Modify auth routes — add rate limiting, sanitize errors
7. Modify `next.config.js` — add security headers config
8. Create `.env.example` — template without real keys, add warning
9. CRITICAL: Rotate ALL exposed API keys (DeepSeek, Tokenmix, Supabase service role) immediately
10. Delete `.env.local` from version control tracking (already in .gitignore, verify)

### Step 0.2: Art Style Overhaul (4-5 hours)
1. Update `lib/constants.ts` — manhwa style templates, realm-specific styles
2. Update `src/services/narrative-director.ts` — realm art style strings
3. Update `src/services/visual-forge.ts` — color palettes, SVG rendering
4. Update `lib/constants.ts` — placeholder panel SVG, generateFallbackResponse
5. Update `app/globals.css` — manhwa visual theme
6. Update `app/game/page.tsx` — remove ink-splash, add webtoon decorations

### Step 0.3: Subscription Restructure (2-3 hours)
1. Update `lib/types/player.ts` — SUBSCRIPTION_PLANS, INK_DROP_PACKS
2. Update `app/api/economy/ink-shop/route.ts` — new pricing
3. Update `app/api/auth/register/route.ts` — default to free tier with trial
4. Update `app/api/character/create/route.ts` — 500 starting drops
5. Update `src/services/oracle-engine.ts` — 500 starting drops
6. Scan ALL API routes for feature gates — remove them

### Step 1.1: Multi-Panel Sequences (4-5 hours)
1. Update `lib/types.ts` — add group fields to Panel, update response types
2. Update `lib/constants.ts` — update system prompts for multi-panel
3. Update `story/action/route.ts` — handle panels array, generate images per panel
4. Update `context/StoryContext.tsx` — add ADD_PANEL_GROUP action, addPanelGroup method
5. Update `hooks/useStory.ts` — handle multi-panel response
6. Update `app/game/page.tsx` — multi-panel animation

### Step 1.2: Character Power Curve (3-4 hours)
1. Update `lib/constants.ts` — awakening sequence prompts, character creation system prompt
2. Update `character/create/route.ts` — generate 5 tutorial panels
3. Update `hooks/useStory.ts` — handle tutorial panels
4. Update `app/game/page.tsx` — awakening phase UI, restricted actions
5. Update `oracle-engine.ts` — cooldown system, power curve logic

### Step 1.3: Location & Character Consistency (4-5 hours)
1. Update `lib/types/cell.ts` — add canonicalImageUrl
2. Update `oracle-engine.ts` generateCell() — create canonical landscape
3. Update `story/action/route.ts` — pass cell canonical image as reference
4. Update `items/equip/route.ts` — regenerate character anchor on equip
5. Update `visual-forge.ts` — add generateConsistentPanel, regenerateAnchor methods
6. Update `hooks/useStory.ts` — update characterAnchorImage on equip

### Step 2.1: NPC Persistence & Relationships (3-4 hours)
1. Create `app/api/npcs/dialogue/route.ts`
2. Create `app/api/npcs/shop/route.ts`
3. Update `story/action/route.ts` — add NPC context to LLM prompt
4. Update `support-services.ts` — relationship tracking

### Step 2.2: Party System (3-4 hours)
1. Create `app/api/party/create/route.ts`
2. Create `app/api/party/invite/route.ts`
3. Create `app/api/party/join/route.ts`
4. Create `app/api/party/leave/route.ts`
5. Update `story/action/route.ts` — party context
6. Update `hooks/useStory.ts` — party subscription
7. Update `context/StoryContext.tsx` — party state

### Step 2.3: Legacy & Death Systems (5-6 hours)
1. Create `app/api/library/route.ts`
2. Create `app/api/library/[legacyId]/route.ts`
3. Create `app/api/library/annotate/route.ts`
4. Create `app/api/graves/[cellId]/route.ts`
5. Create `app/api/graves/visit/route.ts`
6. Full implement `death-legacy-handler.ts`
7. Update `story/action/route.ts` — death detection and handler call
8. Create `components/GraveMarker.tsx`
9. Create `components/EternalTomeViewer.tsx`
10. Create `app/library/page.tsx`

### Step 3.1: Frontend Overhaul (4-5 hours)
1. Rewrite `app/globals.css` — manhwa theme
2. Update `app/layout.tsx`
3. Rewrite `components/ComicPanel.tsx`
4. Rewrite `components/SpeechBubble.tsx`
5. Rewrite `components/LoadingSpinner.tsx`
6. Update `app/game/page.tsx`

### Step 3.2: Missing UI (4-5 hours)
1. Rewrite `app/inventory/page.tsx`
2. Rewrite `app/economy/page.tsx`
3. Rewrite `app/factions/page.tsx`
4. Rewrite `app/tower/page.tsx`
5. Update `components/AtlasMap.tsx` — cell backgrounds, faction emblems, graves, astrolabe

**Total estimated implementation time: 35-45 hours across all phases**