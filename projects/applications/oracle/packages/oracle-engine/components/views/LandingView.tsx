"use client";

import { useState, type ReactNode } from "react";
import type { ModalType, RealmId } from "@/lib/page-types";
import { REALMS, GALLERY_PANELS, GLOBAL_STYLES } from "@/lib/page-types";
import { SUBSCRIPTION_PLANS, TOP_UP_PACKS, FREE_TIER } from "@/lib/types/player";

const subscriptionPlans = Object.values(SUBSCRIPTION_PLANS);
const topUpPacks = TOP_UP_PACKS;

export function LandingView({ onEnter, galleryRef }: {
  onEnter: () => void; galleryRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [imgErrored, setImgErrored] = useState<Record<number, boolean>>({});

  return (
    <>
      <header style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.6rem clamp(1.5rem,5vw,4rem)", background: "linear-gradient(to bottom, rgba(20,18,14,0.9), transparent)" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem", fontFamily: "'Noto Serif SC',serif", fontWeight: 700, letterSpacing: "0.04em" }}>
          <span style={{ fontSize: "1.5rem", color: "#c39a3d" }}>卷</span>
          <span style={{ fontSize: "0.95rem", textTransform: "uppercase", letterSpacing: "0.28em", color: "#c9bd9c" }}>Oracle Engine</span>
        </div>
        <nav>
          <ul style={{ listStyle: "none", display: "flex", gap: "2.2rem", fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "#c9bd9c" }}>
            <li><a href="#realms" style={{ textDecoration: "none", paddingBottom: 4 }}>Realms</a></li>
            <li><a href="#gallery" style={{ textDecoration: "none", paddingBottom: 4 }}>The Living Record</a></li>
            <li><a href="#permadeath" style={{ textDecoration: "none", paddingBottom: 4 }}>One Life</a></li>
            <li><a href="#pricing" style={{ textDecoration: "none", paddingBottom: 4 }}>Ink Drops</a></li>
          </ul>
        </nav>
      </header>

      <section className="hero" style={{ position: "relative", minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "6rem 1.5rem 4rem", background: "radial-gradient(ellipse 70% 50% at 50% 20%, rgba(162,58,44,0.10), transparent 60%), linear-gradient(180deg, #14120e 0%, #100e0b 100%)" }}>
        <span className="eyebrow" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.32em", textTransform: "uppercase", color: "#c39a3d", marginBottom: "1.6rem" }}>A Living Murim MMO</span>
        <h1 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 900, lineHeight: 1.02, fontSize: "clamp(2.6rem,7vw,5.6rem)", letterSpacing: "-0.01em", color: "#e9dfc4" }}>
          Every deed, inked forever
          <span className="brushline" style={{ display: "block", fontFamily: "'Ma Shan Zheng',cursive", fontWeight: 400, fontSize: "clamp(2.8rem,8vw,5.4rem)", color: "#c74a37", marginTop: "0.3rem", letterSpacing: "0.02em" }}>琅環錄</span>
        </h1>
        <p className="lede" style={{ maxWidth: "38ch", margin: "1.8rem auto 0", fontSize: "1.08rem", lineHeight: 1.7, color: "#c9bd9c" }}>The Oracle Engine paints each player's path into a shared manhua that never closes. Subscribe and draw — every action becomes a panel.</p>
        <div className="hero-cta" style={{ marginTop: "2.8rem", display: "flex", gap: "1.2rem", alignItems: "center" }}>
          <button onClick={onEnter} className="seal-btn">Enter the World</button>
          <a className="ghost-link" href="#gallery" onClick={(e) => { e.preventDefault(); galleryRef.current?.scrollIntoView({ behavior: "smooth" }); }}>Read the Record →</a>
        </div>
      </section>

      <section id="realms" style={{ position: "relative", padding: "7rem clamp(1.5rem,6vw,5rem)", background: "linear-gradient(180deg, #100e0b, #1d1a14 40%, #100e0b)" }}>
        <div style={{ marginBottom: "4rem" }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.24em", color: "#c39a3d", textTransform: "uppercase", display: "block", marginBottom: "0.9rem" }}>壹 · The Hex World</span>
          <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,2.7rem)", lineHeight: 1.25, color: "#e9dfc4" }}>Three realms, one contested map</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 1, background: "rgba(233,223,196,0.14)", border: "1px solid rgba(233,223,196,0.14)" }}>
          {REALMS.map(r => (
            <div key={r.id} style={{ background: "#14120e", padding: "2.6rem 2rem" }}>
              <h3 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "1.3rem", color: "#e9dfc4" }}>{r.cn} — {r.name}</h3>
              <p style={{ color: "#c9bd9c", fontSize: "0.93rem", lineHeight: 1.7, marginTop: "0.5rem" }}>{r.blurb}</p>
              <span style={{ display: "inline-block", marginTop: "1rem", fontFamily: "'JetBrains Mono',monospace", fontSize: "0.66rem", padding: "0.3rem 0.7rem", border: "1px solid rgba(233,223,196,0.14)", color: "#c9bd9c" }}>{r.tag}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="gallery" ref={galleryRef} style={{ padding: "7rem clamp(1.5rem,6vw,5rem)", background: "#1d1a14" }}>
        <div style={{ marginBottom: "4rem" }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.24em", color: "#c39a3d", textTransform: "uppercase", display: "block", marginBottom: "0.9rem" }}>貳 · The Living Record</span>
          <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,2.7rem)", color: "#e9dfc4" }}>Your session becomes someone else's history</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1.6rem" }}>
          {GALLERY_PANELS.map((p, i) => (
            <div key={i} style={{ background: "#e9dfc4", borderRadius: "4px", overflow: "hidden" }}>
              <div style={{ aspectRatio: "3/4", position: "relative", background: "#1d1a14" }}>
                {!imgErrored[i] && (
                  <img src={p.imageUrl} alt={p.line} style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={() => setImgErrored(prev => ({ ...prev, [i]: true }))} />
                )}
                {imgErrored[i] && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#c9bd9c", fontSize: "0.8rem", padding: "1rem", textAlign: "center" }}>
                    <span>{p.line}</span>
                  </div>
                )}
              </div>
              <div style={{ padding: "0.8rem" }}>
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.6rem", color: "#a23a2c", display: "block", marginBottom: "0.3rem" }}>{p.stamp}</span>
                <span style={{ fontFamily: "'Noto Serif',serif", fontStyle: "italic", fontSize: "0.85rem", color: "#2a251c" }}>{p.line}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="permadeath" style={{ padding: "7rem clamp(1.5rem,6vw,5rem)", background: "radial-gradient(ellipse 60% 50% at 80% 50%, rgba(162,58,44,0.08), transparent 70%)" }}>
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.24em", color: "#c39a3d", textTransform: "uppercase", display: "block", marginBottom: "0.9rem" }}>叁 · One Life</span>
        <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,2.7rem)", color: "#e9dfc4" }}>When you fall, you don't respawn — you become canon</h2>
        <p style={{ color: "#c9bd9c", lineHeight: 1.8, marginTop: "1rem", maxWidth: "48ch" }}>The Oracle Engine has no revive button. One character, one life, one permanent arc.</p>
      </section>

      <section id="pricing" style={{ padding: "7rem clamp(1.5rem,6vw,5rem)", background: "linear-gradient(180deg, #0c0a08, #1d1a14 45%, #0c0a08)" }}>
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", letterSpacing: "0.24em", color: "#c39a3d", textTransform: "uppercase", display: "block", marginBottom: "0.9rem" }}>肆 · Simple Pricing</span>
        <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,2.7rem)", color: "#e9dfc4" }}>Subscribe monthly or buy top-ups</h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 1, background: "rgba(233,223,196,0.14)", border: "1px solid rgba(233,223,196,0.14)", marginTop: "2rem" }}>
          <div style={{ background: "#14120e", padding: "2rem", display: "flex", flexDirection: "column" }}>
            <h3 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "1.2rem", color: "#e9dfc4" }}>{FREE_TIER.name}</h3>
            <p style={{ fontSize: "2.5rem", fontWeight: 900, color: "#e9dfc4", margin: "0.5rem 0" }}>$0</p>
            <p style={{ color: "#c9bd9c", fontSize: "0.85rem", marginBottom: "1rem" }}>{FREE_TIER.standardDropsPerMonth} free drops</p>
            <button onClick={() => window.location.href = "/onboarding"} className="seal-btn" style={{ fontSize: "0.7rem", padding: "0.7rem 1.2rem", alignSelf: "flex-start" }}>Try Free</button>
          </div>
          {subscriptionPlans.map((plan: any) => (
            <div key={plan.tier} style={{ background: plan.tier === 'chosen' ? "#1d1a14" : "#14120e", padding: "2rem", display: "flex", flexDirection: "column", boxShadow: plan.tier === 'chosen' ? "inset 0 0 0 1px #c39a3d" : "none" }}>
              <h3 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "1.2rem", color: "#e9dfc4" }}>{plan.name}</h3>
              <p style={{ fontSize: "2.5rem", fontWeight: 900, color: "#e9dfc4", margin: "0.5rem 0" }}>${(plan.price / 100).toFixed(2)}</p>
              <p style={{ color: "#c9bd9c", fontSize: "0.75rem", marginBottom: "0.8rem" }}>
                {plan.standardDropsPerMonth} SVG{plan.premiumDropsPerMonth > 0 ? ` + ${plan.premiumDropsPerMonth} Premium` : ''}{plan.masterpieceDropsPerMonth > 0 ? ` + ${plan.masterpieceDropsPerMonth} Masterpiece` : ''}
              </p>
              <button onClick={() => window.location.href = `/onboarding?subscribe=${plan.tier}`} className="seal-btn" style={{ fontSize: "0.7rem", padding: "0.7rem 1.2rem", alignSelf: "flex-start" }}>
                {plan.tier === 'chosen' ? 'Become Chosen' : 'Subscribe'}
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem 2rem", fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem", color: "#c9bd9c", justifyContent: "center", marginTop: "2rem" }}>
          {(["standard", "premium", "masterpiece"] as const).map(type => (
            <span key={type}>
              <strong style={{ color: "#c39a3d" }}>{type}:</strong>
              {topUpPacks.filter(p => p.type === type).map((p, i: number) => (
                <span key={p.id}>{i > 0 ? ' ·' : ''} {p.amount}/ ${(p.price / 100).toFixed(2)}</span>
              ))}
            </span>
          ))}
        </div>
      </section>

      <section style={{ textAlign: "center", padding: "7rem clamp(1.5rem,6vw,5rem) 9rem", background: "linear-gradient(180deg, #1d1a14, #0c0a08)" }}>
        <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 900, fontSize: "clamp(2rem,5vw,3.2rem)", color: "#e9dfc4" }}>Your panel hasn't been drawn yet</h2>
        <button onClick={onEnter} className="seal-btn" style={{ marginTop: "2rem" }}>Begin Your Legend</button>
      </section>

      <footer style={{ borderTop: "1px solid rgba(233,223,196,0.14)", padding: "2rem", textAlign: "center", fontFamily: "'JetBrains Mono',monospace", fontSize: "0.68rem", color: "#c9bd9c" }}>
        The Oracle Engine · v2.0
      </footer>
    </>
  );
}