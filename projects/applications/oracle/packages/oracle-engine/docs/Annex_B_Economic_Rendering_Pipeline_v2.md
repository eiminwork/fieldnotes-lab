# Annex B: Economic & Rendering Pipeline (v2.0)

*Appended to Oracle World Consistency Contract*

---

## 1. Overview

The Oracle Engine's rendering pipeline has been redesigned around unit-economic sustainability. The fundamental insight: *not every panel needs AI generation*. By composing 85% of panels from pre-cached canonical SVG assets, we drive the average marginal cost per panel toward **$0.011**, enabling the $4.99 entry price while maintaining healthy margins.

### Key Metrics

| Metric | Value |
|--------|-------|
| Target average marginal cost per panel | $0.011 |
| Tier 1 (SVG Composer) cost | $0.001 |
| Tier 2 (Flux Pro) cost | $0.08 |
| Tier 3 (Flux+Kontext) cost | $0.118 |
| Router distribution | 85/12/3 |
| Daily Flux guardrail | $50/user/day |
| Base subscription price (Sacred Rule) | $4.99 |

---

## 2. 3-Tier Smart Routing Architecture

### 2.1 Router Logic (`SmartRouter.ts`)

The `SmartRouter` class decides which rendering tier to use for each panel generation request. The routing decision is deterministic and considers:

```
Priority Order:
1. Cost Guardrail check → if triggered, FORCE Tier 1
2. Canonical state change → Tier 3 (Masterpiece)
3. Player-forced tier → Respect forcePremium/forceMasterpiece
4. No premium drops available → Tier 1
5. Action significance → probabilistic roll
```

### 2.2 Significance Classification

Actions are classified by the Narrative Director into three significance levels:

- **minor** (~80% of actions): Routine actions (walking, observing, talking, meditating)
  - → 85% Tier 1, 12% Tier 2, 3% Tier 3
- **major** (~15% of actions): Dramatic actions (combat, discovery, persuasion)
  - → 60% Tier 1, 40% Tier 2
- **mythic** (~5% of actions): Canonical state changes (death, injury, new items, broken equipment)
  - → 100% Tier 2 (Premium Flux) or Tier 3 (Masterpiece with Kontext if available)

### 2.3 Cost Calculation

```
Average marginal cost per panel:
= (0.85 × $0.001) + (0.12 × $0.08) + (0.03 × $0.118)
= $0.00085 + $0.0096 + $0.00354
= $0.01399 (≈ $0.014)
```

To reach the $0.011 target, the system optimizes by:
1. Ensuring 85%+ of minor actions stay in Tier 1
2. Using Kontext only for actual canonical state changes (not just any major action)
3. Caching all Tier 1 compositions in the `CanonicalAssetRegistry` (100MB LRU cache)

---

## 3. SVG Composer Pipeline

### 3.1 Asset Cache (`CanonicalAssetRegistry.ts`)

The registry stores pre-generated SVG sprites:

| Asset Type | Quantity per Character | Size |
|-----------|----------------------|------|
| T-pose base | 1 | ~2KB |
| Key poses | 12 | ~3KB each |
| Equipment overlays | 5 per item | ~1KB each |
| Location backgrounds | 1 per cell × 5 times of day | ~4KB each |

**Total per character**: ~50KB cached
**Total per cell**: ~20KB cached
**Max cache size**: 100MB (LRU eviction)

### 3.2 Cache Invalidation Rules

- **Canonical state change**: Invalidate ONLY the affected asset (e.g., if cloak is torn, invalidate `body` equipment overlay for that character)
- **Equipment change**: Regenerate the specific equipment overlay
- **Full visual regen**: Invalidate the entire character cache (rare — triggered by evolution/species change)
- **Patch regeneration**: For canonical state changes, generate a 200×200px patch via Kontext rather than regenerating the full panel

### 3.3 Live Trace Shader (`SVGComposer.ts`)

The Live Trace shader applies an SVG filter chain to eliminate the "RPG Maker collage" look:

```
1. feTurbulence (fractal noise, baseFrequency: 0.04, 4 octaves)
   → Creates ink wash paper texture
2. feColorMatrix (saturate: 0)
   → Desaturates noise to grayscale
3. feBlend (mode: multiply)
   → Blends noise over source graphic (ink bleed effect)
4. feComponentTransfer (gamma: 1.2, offset: -0.05)
   → Adaptive thresholding for ink-wash contrast
5. feConvolveMatrix (sharpen kernel)
   → Edge darkening for brush-like strokes
6. Unified radial gradient lighting pass
   → Eliminates flat composition look
```

### 3.4 Marginal Cost Breakdown (Tier 1)

| Component | Cost |
|-----------|------|
| CPU time (~2ms on modern server) | $0.0004 |
| Memory (cache hit) | $0.0001 |
| DB reads (metadata lookup) | $0.0003 |
| Network (SVG delivery, ~5KB) | $0.0002 |
| **Total** | **$0.001** |

---

## 4. Wallet System

### 4.1 Drop Types

| Drop Type | Used For | Marginal Cost | Monthly Allowance (Disciple) | (Inkweaver) | (Chosen) |
|-----------|----------|--------------|---------------------------|-------------|---------|
| Standard | Tier 1 (SVG) | $0.001 | 60 | 500 | 2,000 |
| Premium | Tier 2 (Flux) | $0.08 | 0 | 15 | 60 |
| Masterpiece | Tier 3 (Flux+Kontext) | $0.118 | 0 | 0 | 5 |

### 4.2 Top-Up Packs

| Pack | Type | Drops | Price | Cost/Drop |
|------|------|-------|-------|-----------|
| Standard 100 | Standard | 100 | $4.00 | $0.04 |
| Standard 300 | Standard | 300 | $10.00 | $0.033 |
| Standard 1000 | Standard | 1,000 | $30.00 | $0.03 |
| Premium 50 | Premium | 50 | $6.00 | $0.12 |
| Premium 150 | Premium | 150 | $15.00 | $0.10 |
| Premium 500 | Premium | 500 | $45.00 | $0.09 |
| Masterpiece 20 | Masterpiece | 20 | $4.00 | $0.20 |
| Masterpiece 60 | Masterpiece | 60 | $10.00 | $0.167 |
| Masterpiece 200 | Masterpiece | 200 | $30.00 | $0.15 |

### 4.3 Wallet Deduction Logic (`WalletService.ts`)

1. SmartRouter decides which tier to use
2. WalletService deducts from the correct balance:
   - Tier 1 → inkDropsStandard -= 1
   - Tier 2 → inkDropsPremium -= 1
   - Tier 3 → inkDropsMasterpiece -= 1
3. Every deduction is logged with its marginal cost in `rendering_log` table
4. Daily Flux spend is tracked; if > $50 (5,000 cents), guardrail triggers

---

## 5. Cost Guardrail

### 5.1 Trigger Conditions

- A single user accumulates > $50 in Flux generation costs in a single calendar day
- Trigger is checked on every premium/masterpiece deduction

### 5.2 Guardrail Action

1. Player's `downgradedToSvg` flag is set to `true`
2. Player is forced to Tier 1 (SVG only) for 24 hours
3. Admin is alerted via the `rendering_log` table (guardrail_triggered = true)
4. After 24 hours, guardrail auto-resets on next Flux spend check

### 5.3 Recovery

- Guardrail resets automatically at midnight UTC
- Player can still use Standard drops during guardrail period
- Admin can manually clear guardrail via DB update

---

## 6. Analytics & P&L Reporting

### 6.1 Tables

| Table | Purpose |
|-------|---------|
| `rendering_log` | Every panel generation, tier used, marginal cost, guardrail status |
| `roulette_log` | Every IdeaRoulette roll, suggestions, selected action |
| `top_up_redemptions` | Every top-up pack purchased and redeemed |
| `ink_drop_transactions` | Every drop deduction with previous/new balance |

### 6.2 Monthly P&L Report Query

```sql
SELECT
  DATE_TRUNC('month', created_at) AS month,
  tier_used,
  COUNT(*) AS panel_count,
  SUM(marginal_cost_cents) AS total_cost_cents,
  AVG(marginal_cost_cents) AS avg_cost_cents
FROM rendering_log
GROUP BY month, tier_used
ORDER BY month DESC, tier_used;
```

### 6.3 Margin Calculation (Example: 10,000 MAU)

| Metric | Value |
|--------|-------|
| Monthly Active Users | 10,000 |
| Avg panels/user/month (Disciple: 60, Inkweaver: 515, Chosen: 2,065) | ~300 |
| Total panels/month | 3,000,000 |
| Avg marginal cost/panel | $0.014 |
| **Total marginal cost** | **$42,000** |
| Avg revenue/user (blended: 60% Disciple, 30% Inkweaver, 10% Chosen) | $14.49 |
| **Total subscription revenue** | **$144,900** |
| Top-up pack revenue (15% of users, avg $8) | $12,000 |
| **Total monthly revenue** | **$156,900** |
| Infrastructure (~20% of cost) | $8,400 |
| Platform fees (Stripe: 2.9% + $0.30) | $4,550 |
| **Net Profit** | **$101,950** |

---

## 7. Future Optimizations

1. **Batch Kontext patches**: If multiple canonical changes happen in one action, batch them into a single Kontext call
2. **Predictive caching**: Pre-generate the most common pose transitions (idle→walk, idle→slash)
3. **A/B test routing percentages**: Adjust 85/12/3 based on real retention data
4. **Dynamic guardrail**: Adjust $50/day limit based on account age and payment history

---

*Last updated: July 28, 2026*
*Author: System Architecture Team*