"use client";

import { useState } from "react";
import { SUBSCRIPTION_PLANS, TOP_UP_PACKS, FREE_TIER } from "@/lib/types/player";

const subscriptionPlans = Object.values(SUBSCRIPTION_PLANS);
const topUpPacks = TOP_UP_PACKS;

const sectionLabelStyle = {
  fontFamily: "'JetBrains Mono',monospace",
  fontSize: "0.68rem",
  letterSpacing: "0.16em",
  textTransform: "uppercase",
  color: "#c39a3d",
  display: "block",
  marginBottom: "0.75rem",
};

function DropMeter({ label, used, total, color }: { label: string; used: number; total: number; color: string }) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  return (
    <div style={{ marginBottom: "0.9rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#c9bd9c", marginBottom: "0.3rem" }}>
        <span>{label}</span>
        <span>{used.toLocaleString()} / {total.toLocaleString()}</span>
      </div>
      <div style={{ height: 6, background: "rgba(233,223,196,0.1)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function PlanRow({ name, price, isCurrent, isLoading, onSelect }: {
  name: string; price: number; isCurrent: boolean; isLoading: boolean; onSelect: () => void;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      border: isCurrent ? "1px solid #c39a3d" : "1px solid rgba(233,223,196,0.14)",
      background: isCurrent ? "rgba(195,154,61,0.08)" : "transparent",
      padding: "0.85rem 1rem",
    }}>
      <div>
        <span style={{ color: "#e9dfc4", fontSize: "0.9rem" }}>{name}</span>
        <span style={{ color: "#c9bd9c", fontSize: "0.75rem", marginLeft: "0.6rem" }}>
          {price > 0 ? `$${(price / 100).toFixed(2)}/mo` : "Free"}
        </span>
      </div>
      {isCurrent ? (
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.65rem", color: "#c39a3d", textTransform: "uppercase" }}>Current</span>
      ) : (
        <button
          onClick={onSelect}
          disabled={isLoading}
          style={{
            fontFamily: "'JetBrains Mono',monospace", fontSize: "0.68rem", padding: "0.4rem 0.9rem",
            border: "1px solid #c39a3d", color: "#c39a3d", background: "transparent", cursor: "pointer",
            opacity: isLoading ? 0.5 : 1,
          }}
        >
          {isLoading ? "…" : "Select"}
        </button>
      )}
    </div>
  );
}

export function SettingsContent({ state, onLogout, onChangePlan, onBuyTopUp, stripeConfigured, stripeLoading }: {
  state: any;
  onLogout: () => void;
  onChangePlan: (tier: string) => Promise<void>;
  onBuyTopUp: (packId: string) => Promise<void>;
  stripeConfigured: boolean;
  stripeLoading: boolean;
}) {
  const [changingTier, setChangingTier] = useState<string | null>(null);
  const [buyingPack, setBuyingPack] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const currentTier: string = state.subscription?.tier ?? "free";
  const renewsAt: string | null = state.subscription?.renewsAt ?? null;
  const standardRemaining: number = state.subscription?.standardDropsRemaining ?? 0;
  const premiumRemaining: number = state.subscription?.premiumDropsRemaining ?? 0;
  const masterpieceRemaining: number = state.subscription?.masterpieceDropsRemaining ?? 0;

  const currentPlanDef: any = currentTier === "free"
    ? FREE_TIER
    : subscriptionPlans.find((p: any) => p.tier === currentTier);

  const standardTotal: number = currentPlanDef?.standardDropsPerMonth ?? 0;
  const premiumTotal: number = currentPlanDef?.premiumDropsPerMonth ?? 0;
  const masterpieceTotal: number = currentPlanDef?.masterpieceDropsPerMonth ?? 0;

  const handleSelectPlan = async (tier: string) => {
    if (tier === currentTier || changingTier || stripeLoading) return;
    if (!stripeConfigured) {
      setActionError("Stripe payments are not configured on this instance.");
      return;
    }
    setActionError(null);
    setChangingTier(tier);
    try {
      await onChangePlan(tier);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not change plan.");
    } finally {
      setChangingTier(null);
    }
  };

  const handleBuyPack = async (packId: string) => {
    if (buyingPack || stripeLoading) return;
    if (!stripeConfigured) {
      setActionError("Stripe payments are not configured on this instance.");
      return;
    }
    setActionError(null);
    setBuyingPack(packId);
    try {
      await onBuyTopUp(packId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not complete purchase.");
    } finally {
      setBuyingPack(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      {!stripeConfigured && (
        <div style={{ padding: "0.75rem 1rem", background: "rgba(199,74,55,0.1)", border: "1px solid rgba(199,74,55,0.3)", borderRadius: "4px" }}>
          <p style={{ color: "#c74a37", fontSize: "0.78rem", fontFamily: "'JetBrains Mono',monospace" }}>
            Stripe payments are not configured. Plan changes and top-ups are unavailable.
          </p>
        </div>
      )}

      <section>
        <h3 style={sectionLabelStyle}>Account</h3>
        <p style={{ color: "#e9dfc4", fontSize: "0.95rem" }}>{state.email || state.displayName || "Signed in"}</p>
        <p style={{ color: "#c9bd9c", fontSize: "0.75rem", marginTop: "0.25rem" }}>Player ID: {state.playerId || "—"}</p>
      </section>

      <section>
        <h3 style={sectionLabelStyle}>Current Plan</h3>
        <div style={{ border: "1px solid rgba(233,223,196,0.14)", background: "#14120e", padding: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "1rem" }}>
            <span style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "1.1rem", color: "#c39a3d" }}>
              {currentPlanDef?.name ?? "Free Wanderer"}
            </span>
            {renewsAt && (
              <span style={{ fontSize: "0.68rem", color: "#c9bd9c", fontFamily: "'JetBrains Mono',monospace" }}>
                Renews {new Date(renewsAt).toLocaleDateString()}
              </span>
            )}
          </div>

          <DropMeter label="Standard Drops" used={standardRemaining} total={standardTotal} color="#c39a3d" />
          {premiumTotal > 0 && <DropMeter label="Premium Drops" used={premiumRemaining} total={premiumTotal} color="#4a5d4e" />}
          {masterpieceTotal > 0 && <DropMeter label="Masterpiece Drops" used={masterpieceRemaining} total={masterpieceTotal} color="#a23a2c" />}
        </div>
      </section>

      <section>
        <h3 style={sectionLabelStyle}>Change Plan</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <PlanRow
            name={FREE_TIER.name}
            price={0}
            isCurrent={currentTier === "free"}
            isLoading={changingTier === "free"}
            onSelect={() => handleSelectPlan("free")}
          />
          {subscriptionPlans.map((plan: any) => (
            <PlanRow
              key={plan.tier}
              name={plan.name}
              price={plan.price}
              isCurrent={currentTier === plan.tier}
              isLoading={changingTier === plan.tier}
              onSelect={() => handleSelectPlan(plan.tier)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 style={sectionLabelStyle}>Buy Ink Drops</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {(["standard", "premium", "masterpiece"] as const).map((type) => {
            const packs = topUpPacks.filter((p: any) => p.type === type);
            if (packs.length === 0) return null;
            return (
              <div key={type}>
                <span style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.12em", color: "#c9bd9c", display: "block", marginBottom: "0.5rem" }}>
                  {type}
                </span>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  {packs.map((pack: any) => (
                    <button
                      key={pack.id}
                      onClick={() => handleBuyPack(pack.id)}
                      disabled={buyingPack === pack.id}
                      style={{
                        fontFamily: "'JetBrains Mono',monospace", fontSize: "0.7rem",
                        border: "1px solid rgba(233,223,196,0.2)", background: "transparent", color: "#e9dfc4",
                        padding: "0.6rem 0.9rem", cursor: "pointer", opacity: buyingPack === pack.id ? 0.5 : 1,
                      }}
                    >
                      {buyingPack === pack.id ? "…" : `${pack.amount} · $${(pack.price / 100).toFixed(2)}`}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {actionError && <p style={{ color: "#c74a37", fontSize: "0.8rem" }}>{actionError}</p>}

      <section style={{ borderTop: "1px solid rgba(233,223,196,0.14)", paddingTop: "1.5rem" }}>
        <h3 style={sectionLabelStyle}>Session</h3>
        <button
          onClick={onLogout}
          style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", padding: "0.75rem 1.25rem", border: "1px solid #a23a2c", color: "#c74a37", background: "transparent", cursor: "pointer" }}
        >
          Log out
        </button>
      </section>
    </div>
  );
}