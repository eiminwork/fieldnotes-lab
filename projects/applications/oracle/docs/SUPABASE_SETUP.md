# ☁️ Supabase Integration Guide — Oracle Engine

This document explains exactly how to connect the Oracle Engine to Supabase, replacing Docker-based PostgreSQL + Redis with a managed cloud backend.

---

## 📋 Overview: What Supabase Replaces

| Current Infrastructure | Supabase Service | Why It's Better |
|------------------------|------------------|-----------------|
| PostgreSQL (Docker) | **Supabase Postgres** — managed, auto-backups, connection pooling, point-in-time recovery | No Docker needed. Drizzle ORM works with it by just changing `DATABASE_URL`. |
| Redis (Docker) | **Supabase Realtime** — channels, presence, broadcast over WebSockets, backed by Postgres LISTEN/NOTIFY | No Redis server. Same real-time features. |
| Custom JWT (`/api/auth/*`) | **Supabase Auth** — email/password, OAuth (Google, GitHub, Discord), magic links, password reset, session refresh | Battle-tested. Built-in Row Level Security. No custom auth code. |
| Base64 data URLs / AWS S3 | **Supabase Storage** — buckets, CDN, image transformations, signed URLs | Built-in CDN. No S3 config needed. |
| Custom middleware/auth.ts | **Row Level Security (RLS)** — database-level policies | Security at the data layer. Impossible to bypass. |

**What stays exactly the same:**
- All Express routes (just call Supabase client instead of raw Drizzle)
- Drizzle ORM (same schemas, same queries)
- The entire `@oracle/shared` type system
- All AI services: NarrativeDirector, VisualForge, OracleEngine, etc.
- Socket.IO (optional — can keep or migrate to Realtime channels)
- All frontend React code

---

## 🔧 Step-by-Step Setup

### Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up
2. Click **"New Project"**
3. Fill in:
   - **Name**: `oracle-engine`
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose the closest to your users (e.g., `West EU` for Brussels)
   - **Pricing Plan**: Free tier is enough to start (500 MB database, 1 GB storage, 50,000 monthly active users)
4. Wait ~2 minutes for the database to provision

### Step 2: Get Your API Keys

1. Go to **Project Settings → API** in the Supabase dashboard
2. Copy these values:
   - **Project URL**: `https://xxxxxxxxxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOi...` (safe to expose in frontend)
   - **service_role secret key**: `eyJhbGciOi...` (NEVER expose in frontend — backend only)
3. Go to **Project Settings → Database → Connection string**
4. Copy the **URI** connection string (it looks like: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres`)

### Step 3: Configure Environment Variables

Update `packages/backend/.env` (which is gitignored) with:

```env
# === SUPABASE (replaces Docker + Redis) ===

# Database — use the connection string from Supabase
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres

# Supabase project
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# === ORACLE ENGINE KEYS ===

# Replicate API (AI image + text generation)
# Get yours at: https://replicate.com/account/api-tokens
REPLICATE_API_KEY=r8_your_key_here

# Stripe (payments — optional for now)
# STRIPE_SECRET_KEY=sk_test_...
# STRIPE_WEBHOOK_SECRET=whsec_...

# Session secret — generate a random string:
# node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
SESSION_SECRET=your-random-64-byte-base64-string

# Feature flags
ENABLE_IMAGE_GENERATION=true
ENABLE_LLM_RESOLUTION=true
ENABLE_STRIPE=false
ENABLE_TOXICITY_FILTER=true

# Server
NODE_ENV=development
PORT=3002
HOST=0.0.0.0
CORS_ORIGIN=http://localhost:5173

# Redis is OPTIONAL now — Supabase Realtime handles pub/sub
REDIS_URL=

# Rate limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=60

# Logging
LOG_LEVEL=info
```

For `packages/frontend/.env.local` (create this if it doesn't exist):

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 4: Push Database Schema to Supabase

You have a fully defined Drizzle schema at `packages/backend/src/db/schema.ts` with 16 tables. Push it to Supabase:

```bash
# Install drizzle-kit if not already installed
npm install

# Push schema to Supabase Postgres
cd packages/backend
npx drizzle-kit push
```

This creates all tables (players, characters, panels, cells, items, factions, etc.) on your Supabase database automatically.

### Step 5: Set Up Supabase Auth

Create a Supabase client utility file. You can use the pre-built one in this project or create one:

**packages/backend/src/lib/supabase.ts** (server-side, uses service_role key):
```typescript
import { createClient } from '@supabase/supabase-js';

export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);
```

**packages/frontend/src/lib/supabase.ts** (client-side, uses anon key):
```typescript
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL!,
  import.meta.env.VITE_SUPABASE_ANON_KEY!
);
```

**Replace auth routes** (`packages/backend/src/routes/auth.ts`):
```typescript
// OLD: manual bcrypt hash + JWT
// NEW:
import { supabaseAdmin } from '../lib/supabase';

// Registration
const { data, error } = await supabaseAdmin.auth.admin.createUser({
  email, password, email_confirm: true,
  user_metadata: { displayName },
});

// Login
const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });

// Session validation
const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
```

### Step 6: Set Up Supabase Realtime (replaces Redis)

```typescript
// packages/backend/src/lib/realtime.ts
import { supabaseAdmin } from './supabase';

// Broadcast to a cell channel
export async function broadcastToCell(cellId: string, event: string, payload: any) {
  await supabaseAdmin
    .channel(`cell:${cellId}`)
    .send({ type: 'broadcast', event, payload });
}

// Subscribe to cell events (frontend or backend)
supabase
  .channel(`cell:${cellId}`)
  .on('broadcast', { event: 'player_action' }, (payload) => { /* ... */ })
  .subscribe();
```

### Step 7: Set Up Supabase Storage (replaces S3)

```typescript
// Upload a generated panel image
const { data, error } = await supabaseAdmin.storage
  .from('panels')
  .upload(`${characterId}/${panelId}.png`, imageBuffer, {
    contentType: 'image/png',
    upsert: true,
  });

// Get public CDN URL
const { data: { publicUrl } } = supabaseAdmin.storage
  .from('panels')
  .getPublicUrl(`${characterId}/${panelId}.png`);
```

Create buckets via the Supabase dashboard:
1. Go to **Storage** in the sidebar
2. Create bucket: `panels` (public)
3. Create bucket: `avatars` (public)
4. Create bucket: `assets` (public)

### Step 8: Set Up Row Level Security (RLS)

Run these SQL policies in the Supabase SQL Editor:

```sql
-- Players can only read/write their own characters
CREATE POLICY "characters_owner" ON characters
  FOR ALL USING (player_id = auth.uid());

-- Players can only read their own panels
CREATE POLICY "panels_owner" ON panels
  FOR ALL USING (character_id IN (SELECT id FROM characters WHERE player_id = auth.uid()));

-- All players can read all cells (world is shared)
CREATE POLICY "cells_read_all" ON cells
  FOR SELECT USING (true);

-- Only authenticated players can create items
CREATE POLICY "items_read_all" ON items
  FOR SELECT USING (true);

-- Factions are publicly readable
CREATE POLICY "factions_read_all" ON factions
  FOR SELECT USING (true);
```

### Step 9: Remove Docker Dependencies

After Supabase is working, you can stop Docker:

```bash
docker-compose down
```

And optionally remove from `docker-compose.yml` — or keep it for local development fallback.

---

## 🔑 Where to Get Each API Key

| Key | Where To Get It | Cost |
|-----|----------------|------|
| `REPLICATE_API_KEY` | [replicate.com/account/api-tokens](https://replicate.com/account/api-tokens) | Pay-per-use: ~$0.003/image (FLUX Schnell), ~$0.01/request (Claude 3.7) |
| `STRIPE_SECRET_KEY` | [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys) | 2.9% + $0.30 per transaction |
| `SUPABASE_URL` + Keys | Supabase Dashboard → Project Settings → API | Free tier: 500MB DB, 1GB storage, 50K MAU |

---

## 🏗️ Migration Order (Recommended)

1. ✅ Supabase project created → keys in `.env`
2. ✅ `drizzle-kit push` → tables in Supabase
3. ✅ Install `@supabase/supabase-js` → `npm install @supabase/supabase-js`
4. ✅ Replace auth routes → Supabase Auth
5. ✅ Replace Redis → Supabase Realtime
6. ✅ Replace S3 → Supabase Storage
7. ✅ Add RLS policies
8. ✅ Test: create account → create character → play game → panels persist on refresh
9. ✅ Optional: turn off Docker (`docker-compose down`)

---

## ❓ FAQ

**Q: Can I keep using Drizzle ORM with Supabase?**
A: Yes. Supabase Postgres is standard PostgreSQL. Drizzle works normally — just change `DATABASE_URL` to the Supabase connection string.

**Q: Do I need to pay for Supabase?**
A: No. The free tier includes 500MB database, 1GB file storage, 50,000 monthly users, and 2GB bandwidth. Enough for development and early production.

**Q: What if Supabase is down?**
A: The engine already has an in-memory fallback (`getDb()` uses `InMemoryStore` when Postgres is unreachable). Characters/panels will still work in-memory during outages.

**Q: Can I self-host Supabase?**
A: Yes. Supabase is open source. Use `supabase CLI` for local development: `npx supabase init && npx supabase start`.

**Q: Is my Replicate API key safe with this setup?**
A: Yes. The `.env` file is gitignored (added in this project). The key only lives on your server. Never commit it or expose it in client-side code.