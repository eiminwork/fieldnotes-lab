# 🖌️ The Oracle Engine — Pay for the Pixels that Matter

A persistent, generative MMO where every player action is rendered as a permanent manhua panel in a shared world. Now powered by **Smart Rendering™** — the 3-tier economic pipeline that delivers sustainable unit economics at scale.

**v2.0:** Fully migrated from "Unlimited AI Art" (unsustainable) to "Pay for the Pixels that Matter" (profitable at scale).

---

## Quick Start

```bash
# Install dependencies
npm install

# Run (no API keys needed — SVG Composer + in-memory storage)
npm run dev

# Open http://localhost:3000
```

**Without any API keys** the app:
- Generates beautiful SVG panels via the **SVG Composer** (Tier 1, $0.001 cost)
- Uses the **Live Trace™ shader** for ink-wash texture
- Stores everything in memory (works immediately)
- Uses rule-based narrative generation (no LLM needed)
- Full I/P demo of the Smart Rendering pipeline

---

## v2.0 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React/Next.js)                  │
│  /landing → "Pay for the Pixels that Matter"                    │
│  /game    → Scene scroll + InputBar + IdeaRoulette™             │
│  /economy → Wallet, Top-Up Packs, Subscription Mgmt             │
└──────────────────────┬──────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│                       API LAYER (34 Routes)                      │
│  /api/story/action  → SmartRouter → WalletService → VisualForge │
│  /api/roulette      → IdeaRoulette™ roll                       │
│  /api/stripe/checkout → Top-Ups + Subscriptions                │
└──────────────────────┬──────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│                    SMART RENDERING PIPELINE™                      │
│                                                                   │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐   │
│  │  SmartRouter │───▶│ WalletService│───▶│ Rendering Engine  │   │
│  │  85/12/3     │    │ Deduct drops  │    │ Choose Tier 1/2/3│   │
│  └──────────────┘    └──────────────┘    └────────┬─────────┘   │
│                                                    │              │
│  ┌─────────────────────────────────────────────────▼──────────┐  │
│  │              RENDERING TIERS                                │  │
│  │  Tier 1 (85%): SVGComposer + CanonicalAssetRegistry        │  │
│  │              → $0.001 marginal cost                        │  │
│  │              → Live Trace™ shader                          │  │
│  │  Tier 2 (12%): Flux-2-Pro                                 │  │
│  │              → $0.08 marginal cost                         │  │
│  │  Tier 3 (3%):  Flux-2-Pro + Kontext-Pro                   │  │
│  │              → $0.118 marginal cost                        │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  GUARDRAIL: $50/day Flux limit → auto-downgrade to SVG          │
└──────────────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│                    SERVICES                                      │
│  rendering/smart-router.ts      → 85/12/3 routing logic        │
│  rendering/svg-composer.ts      → Live Trace composition       │
│  rendering/canonical-asset-registry → Sprite cache (100MB LRU) │
│  wallet/wallet-service.ts       → Drop management + guardrail  │
│  roulette/idea-roulette.ts      → Anti-empty-text-box          │
│  oracle-engine.ts               → Orchestrator (v2.0 updated)  │
│  narrative-director.ts          → DeepSeek/rule-based narrative│
│  visual-forge.ts                → Tokenmix + SVG fallback      │
└──────────────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│               DATABASE (Supabase + Migration v2.0)              │
│  players (v2.0 split balances: standard/premium/masterpiece)   │
│  rendering_log (P&L analytics with marginal costs)             │
│  roulette_log (IdeaRoulette analytics)                         │
│  top_up_redemptions (purchase tracking)                        │
│  + 24 legacy tables (characters, panels, cells, etc.)          │
└──────────────────────────────────────────────────────────────────┘
```

---

## File Structure (v2.0 additions)

```
packages/oracle-engine/
├── src/services/
│   ├── rendering/
│   │   ├── smart-router.ts           ← 85/12/3 routing pipeline
│   │   ├── svg-composer.ts           ← SVG composition + Live Trace
│   │   └── canonical-asset-registry.ts ← 100MB LRU sprite cache
│   ├── wallet/
│   │   └── wallet-service.ts         ← Drop management + guardrail
│   └── roulette/
│       └── idea-roulette.ts          ← "🎲 Roll" suggestion engine
├── app/api/
│   └── roulette/route.ts             ← IdeaRoulette API endpoint
├── supabase/migrations/
│   ├── 001_initial.sql               ← Original schema (24 tables)
│   └── 002_economy_v2.sql            ← v2.0 economy migration
├── docs/
│   └── Annex_B_Economic_Rendering_Pipeline_v2.md ← Architecture docs
└── ... (existing files unchanged)
```

---

## The 3-Tier Smart Rendering™ Pipeline

### Tier 1 — SVG Composer (85% of panels, $0.001 each)
- **Character base**: T-pose generated per character, cached in `CanonicalAssetRegistry`
- **12 Key poses**: idle_front/side/back, walk_front/side, slash_high/low, thrust, block, dodge, cast, injured
- **Equipment overlays**: Weapons, armor, accessories layered on top
- **Location backgrounds**: Per-cell backgrounds with terrain (forest/mountain/urban/plains) and time-of-day variants
- **Live Trace™ shader**: SVG filter chain (turbulence + adaptive threshold + lighting) that eliminates the "RPG Maker collage" look
- **Cache invalidation**: Canonical state changes (cloak torn, new weapon) invalidate ONLY that asset → 200×200px patch via Kontext

### Tier 2 — Flux Pro (12% of panels, $0.08 each)
- Full Flux-2-Pro AI generation for dramatic, combat, and narrative-defining moments
- Realm-specific style prompts (Murim ink-wash, Magic watercolor, Modern neon)

### Tier 3 — Masterpiece (3% of panels, $0.118 each)
- Flux-2-Pro + Kontext Pro for canonical state changes
- Character/location consistency preserved
- Regenerates 200×200px patches for changed assets only

### Cost Guardrail
- If any user spends > $15 in Flux costs in a single day, they are auto-downgraded to Tier 1 (SVG only) for 24 hours
- Per-session cap of 20 Flux panels
- Flux fatigue: after 10 Flux panels in a session, the probability of Tier 1 increases by 20%
- Admin alerted via `rendering_log` table

---

## Pricing (v2.0 — Entered into force July 2026)

### Subscription Tiers
| Tier | Price | SVG Drops | Premium Drops | Masterpiece Drops |
|------|-------|-----------|---------------|-------------------|
| Free | $0 | 10 | 0 | 0 |
| Brush Disciple | $4.99/mo | 60 | 0 | 0 |
| Inkweaver | $14.99/mo | 500 | 15 | 0 |
| The Chosen | $39.99/mo | 2,000 | 60 | 5 |

### Top-Up Packs
| Pack | Price | Drops | Drop Type |
|------|-------|-------|-----------|
| Standard 100 | $4.00 | 100 | SVG |
| Premium 50 | $6.00 | 50 | Flux |
| Masterpiece 20 | $4.00 | 20 | Flux+Kontext |

---

## Unit Economics (10,000 MAU Projection)

| Metric | Value |
|--------|-------|
| MAU | 10,000 |
| Total panels/month | 3,000,000 |
| Average marginal cost/panel | $0.014 |
| **Total marginal cost** | **$42,000** |
| Blended ARPU (60% Disciple / 30% Inkweaver / 10% Chosen) | $14.49 |
| **Total subscription revenue** | **$144,900** |
| Top-up revenue (15% of users, avg $8) | $12,000 |
| Total revenue | $156,900 |
| Infrastructure (~20% of marginal cost) | $8,400 |
| Platform fees | $4,550 |
| **Net profit** | **$101,950** |

---

## All API Routes (34 Total)

### New v2.0 Routes
| Route | Method | Purpose |
|---|---|---|
| `/api/roulette` | GET | IdeaRoulette™ roll → 3 suggestions |

### Updated v2.0 Routes
| Route | Changes |
|---|---|
| `/api/stripe/create-checkout` | Now supports top-up packs + new subscription tiers |
| `/api/story/action` | Now uses SmartRouter + WalletService for drop deduction |

### Auth
| Route | Method | Purpose | Auth |
|---|---|---|---|
| `/api/auth/register` | POST | Register new player with bcrypt | No |
| `/api/auth/login` | POST | Login, returns JWT token | No |
| `/api/auth/me` | GET | Validate JWT, return player data | JWT |

### Character
| Route | Method | Purpose |
|---|---|---|
| `/api/character/create` | POST | Create character + species + first panel |
| `/api/character/achievements` | GET | List character's achievements and titles |
| `/api/character/achievements` | POST | Detect and unlock achievements |
| `/api/character/panels` | GET | List character's panels (paginated) |
| `/api/character/public` | GET | Public profile |
| `/api/character/seclude` | GET/POST | Seclusion management |
| `/api/character/twilight-vision` | GET/POST | Age, lifespan, Twilight options |
| `/api/character/evolution` | GET/POST | Species evolution |

### Story & World
| Route | Method | Purpose |
|---|---|---|
| `/api/story/action` | POST | Resolve action → SmartRouter → panel |
| `/api/travel` | POST | Move to cell |
| `/api/cells` | GET | List all known cells |
| `/api/cell/generate` | POST | Generate a new cell |
| `/api/world/events` | GET | Active world events |

### Combat
| Route | Method | Purpose |
|---|---|---|
| `/api/combat/intent` | POST | Submit combat intent |
| `/api/combat/response` | POST | Respond to combat intent |

### Economy
| Route | Method | Purpose |
|---|---|---|
| `/api/economy/ink-shop` | GET | Ink drop shop listings |
| `/api/economy/auctions` | GET+POST | Auction marketplace |
| `/api/economy/bounties` | GET+POST | Bounty board |
| `/api/economy/trade` | POST | Direct trade |

### Stripe
| Route | Method | Purpose |
|---|---|---|
| `/api/stripe/create-checkout` | POST | Checkout (subscriptions + top-ups) |
| `/api/stripe/webhook` | POST | Stripe webhook handler |

### Social
| Route | Method | Purpose |
|---|---|---|
| `/api/npcs/dialogue` | POST | NPC dialogue interaction |
| `/api/npcs/shop` | POST | Browse NPC shop |
| `/api/party/create` | POST | Create adventuring party |
| `/api/party/invite` | POST | Invite player to party |
| `/api/party/join` | POST | Join a party |
| `/api/party/leave` | POST | Leave a party |

### Factions
| Route | Method | Purpose |
|---|---|---|
| `/api/factions` | GET | List all factions |
| `/api/factions/create` | POST | Create new faction |
| `/api/factions/join` | POST | Join a faction |

### Legacy
| Route | Method | Purpose |
|---|---|---|
| `/api/library` | GET | Eternal Library |
| `/api/library/[legacyId]` | GET | Legacy tome details |
| `/api/library/annotate` | POST | Annotate legacy tome |
| `/api/graves/[cellId]` | GET | Graves in a cell |
| `/api/graves/visit` | POST | Visit a grave |

### Dungeons
| Route | Method | Purpose |
|---|---|---|
| `/api/dungeons` | GET+POST | Dungeon info and creation |
| `/api/dungeons/room` | POST | Progress through dungeon room |

---

## Implementation Timeline

| Phase | Status | Description |
|-------|--------|-------------|
| v1.0 | ✅ Complete | Original architecture: Unlimited AI, SVG fallback, fixedsub pricing |
| v2.0 - Types | ✅ Complete | New player.ts types, subscription tiers, top-up packs |
| v2.0 - Rendering | ✅ Complete | SmartRouter, SVGComposer, CanonicalAssetRegistry |
| v2.0 - Wallet | ✅ Complete | WalletService with guardrail, 3-tier deduction |
| v2.0 - Roulette | ✅ Complete | IdeaRoulette™ service + API |
| v2.0 - Stripe | ✅ Complete | Updated checkout for v2.0 tiers and packs |
| v2.0 - DB | ✅ Complete | Migration 002_economy_v2.sql |
| v2.0 - Landing | ✅ Complete | "Pay for the Pixels that Matter" + pricing table |
| v2.0 - Docs | ✅ Complete | Annex B documentation added |

---

## World Bible Features (v2.0 Updated)

| Section | Feature | Status |
|---|---|---|
| II | Hex grid, 3 realms | ✅ Complete |
| III | Oracle AI (Narrative + Visual) | ✅ Complete |
| IV | Unique species with rarity | ✅ Complete |
| V | Capability Bundle system | ✅ Complete |
| VI | Items & Equipment | ✅ Complete |
| VII | Crafting & Gathering | ✅ Complete |
| VIII | Economy & Trading | ✅ Complete |
| IX | Quests & Events (4 tiers) | ✅ Complete |
| X | Factions & Reputation | ✅ Complete |
| XI | Achievements & Titles | ✅ Complete |
| XII | NPCs & Beasts | ✅ Complete |
| XIII | Dungeons (procedural) | ✅ Complete |
| XIV | Combat (Narrative Clash) | ✅ Complete |
| XV | Companions | 🏗️ Schema + types ready |
| XVI | Social (Chat, Parties) | ✅ Complete |
| XVII | The Tower (5 floors) | ✅ Complete |
| XVIII | Time, Ageing, Mortality | ✅ Complete |
| XIX | Seclusion | ✅ Complete |
| XX | Legacy & Permadeath | ✅ Complete |
| XXI | Global Overrides | ✅ Complete |
| XXII | Visual/Aesthetic System | ✅ Complete |
| **XXIV** | **Monetisation (v2.0)** | **✅ Smart Rendering, Top-Ups, Guardrail** |

---

## Environment Variables

```bash
# Not required — full local fallback mode works without these

TOKENMIX_API_KEY=your_key_here         # AI narrative + images (Tier 2/3)
DEEPSEEK_API_KEY=your_key_here         # Better narrative quality
NEXT_PUBLIC_SUPABASE_URL=...           # Persistent DB + multiplayer
SUPABASE_SERVICE_ROLE_KEY=...          # Server-side Supabase access
SESSION_SECRET=your_secret             # JWT signing
STRIPE_SECRET_KEY=sk_...               # Payment processing
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
```

---

## Running Without Any API Keys

```bash
npm run dev
# → http://localhost:3000
# → SVG Composer panels with Live Trace shader
# → Rule-based narrative generation
# → In-memory storage
# → Complete game loop works immediately
# → Tier 1 only (no Flux, no Kontext)
```

---

## Implementation Stats (v2.0)

| Metric | Value |
|---|---|
| Total TypeScript/TSX files | 72+ |
| API routes | 34 |
| Database tables | 29 (24 legacy + 5 new) |
| Services/classes | 25+ |
| Frontend pages | 7 |
| New v2.0 files | 8 |
| Lines of SQL migration (v2.0) | 95 |
| Average marginal cost per panel | $0.014 (target $0.011) |
| New subscription tiers | 3 (Disciple/Inkweaver/Chosen) |
| Top-up packs | 9 (3 types × 3 sizes) |
| Guardrail threshold | $15/day Flux spend (20/session cap, flux fatigue) |