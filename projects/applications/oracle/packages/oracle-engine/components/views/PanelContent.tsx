"use client";

import type { ReactNode } from "react";
import { realmFromCellId } from "@/lib/cell-helpers";
import { HexMap } from "@/components/HexMap";

export function SidePanel({ title, cnTitle, onClose, children }: { title: string; cnTitle: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div style={{ position: "fixed", inset: 0, background: "rgba(20,18,14,0.7)" }} />
      <div onClick={e => e.stopPropagation()} style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 420, height: "100%", overflowY: "auto", background: "#1d1a14", borderLeft: "1px solid rgba(233,223,196,0.14)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.5rem", borderBottom: "1px solid rgba(233,223,196,0.14)", position: "sticky", top: 0, background: "rgba(29,26,20,0.95)" }}>
          <span style={{ fontFamily: "'Ma Shan Zheng',cursive", fontSize: "1.25rem", color: "#c39a3d" }}>{cnTitle}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#c9bd9c", cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ padding: "1.5rem" }}>{children}</div>
      </div>
    </div>
  );
}

export function AtlasContent({ state, travelToCell, onTravel }: { state: any; travelToCell: any; onTravel: () => void }) {
  return (
    <div>
      <p style={{ color: "#c9bd9c", fontSize: "0.85rem", marginBottom: "1rem" }}>
        Realm of {state.currentCellId ? (realmFromCellId(state.currentCellId).charAt(0).toUpperCase() + realmFromCellId(state.currentCellId).slice(1)) : "the Unknown"}.
      </p>
      <HexMap
        knownCells={state.knownCells}
        currentCellX={state.currentCellX}
        currentCellY={state.currentCellY}
        currentCellId={state.currentCellId}
        onTravel={async (x, y) => { await travelToCell(x, y); onTravel(); }}
      />
    </div>
  );
}

export function PouchContent({ state }: { state: any }) {
  const slots = ["Head", "Body", "Hands", "Feet", "Accessory", "Weapon", "Off-hand", "Artifact"];
  const equipment: Record<string, any> = state?.equippedItems ?? {};
  const items: any[] = state?.inventory?.items ?? [];

  const sectionLabelStyle = {
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: "0.68rem",
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#c39a3d",
    display: "block",
    marginBottom: "0.75rem",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div>
        <h3 style={sectionLabelStyle}>Equipment</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "0.5rem" }}>
          {slots.map((slot) => (
            <div
              key={slot}
              title={slot}
              style={{
                aspectRatio: "1", border: "1px solid rgba(233,223,196,0.14)", display: "flex",
                alignItems: "center", justifyContent: "center", fontSize: "0.6rem", textAlign: "center",
                color: "#c9bd9c", padding: "0.25rem",
              }}
            >
              {equipment[slot.toLowerCase()]?.name ?? slot}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 style={sectionLabelStyle}>Items</h3>
        {items.length === 0 ? (
          <p style={{ color: "#c9bd9c", fontSize: "0.85rem" }}>Your pouch is empty.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "0.5rem" }}>
            {items.map((item: any, i: number) => (
              <div
                key={item.id ?? i}
                style={{
                  aspectRatio: "1", background: "#e9dfc4", color: "#14120e",
                  display: "flex", alignItems: "flex-end", padding: "0.4rem", fontSize: "0.6rem",
                }}
              >
                {item.name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TowerContent() {
  const sections = [
    { cn: "藏書閣", label: "The Eternal Library", desc: "Read the sealed manhua of the fallen." },
    { cn: "英靈塚", label: "Graveyard of Heroes", desc: "Visit memorial statues of past characters." },
    { cn: "問卜", label: "Oracle Services", desc: "One divination request per day." },
    { cn: "拍賣行", label: "Auction House", desc: "Trade across every realm." },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {sections.map((s) => (
        <div key={s.label} style={{ padding: "1rem 0", borderBottom: "1px solid rgba(233,223,196,0.14)" }}>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
            <span style={{ fontFamily: "'Ma Shan Zheng',cursive", fontSize: "1.3rem", color: "#c39a3d" }}>{s.cn}</span>
            <div>
              <p style={{ color: "#e9dfc4", fontSize: "0.9rem" }}>{s.label}</p>
              <p style={{ color: "#c9bd9c", fontSize: "0.75rem", marginTop: "0.2rem" }}>{s.desc}</p>
              <span style={{ fontSize: "0.6rem", color: "#8a7f65", fontFamily: "'JetBrains Mono',monospace", textTransform: "uppercase" }}>Coming soon</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScrollContent({ state }: { state: any }) {
  const panelCount = state.panels?.length || 0;
  const hasArtifacts = state.inventory?.items?.length > 0;
  const cultivationLevel = panelCount < 5 ? "Mortal Awakening" :
    panelCount < 15 ? "Qi Condensation" :
    panelCount < 30 ? "Core Formation" :
    panelCount < 50 ? "Nascent Soul" :
    panelCount < 100 ? "Soul Transformation" : "Dao Lord";
  
  const powerLevel = Math.min(100, Math.floor(panelCount * 2 + (hasArtifacts ? 10 : 0) + (state.characterDescription?.length > 50 ? 5 : 0)));
  const atk = Math.floor(powerLevel * 0.7);
  const def = Math.floor(powerLevel * 0.5);
  const speed = Math.floor(powerLevel * 0.6);
  const cult = Math.floor(powerLevel * 0.8);

  const items = state.inventory?.items || [];
  const equipment = state.equippedItems || {};

  const sectionLabelStyle = {
    fontFamily: "'JetBrains Mono',monospace",
    fontSize: "0.68rem",
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#c39a3d",
    display: "block",
    marginBottom: "0.75rem",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
        {state.characterAnchorImage && (
          <img src={state.characterAnchorImage} alt={state.characterName}
            style={{ width: 64, height: 64, borderRadius: "50%", border: "1px solid #c39a3d", objectFit: "cover" }} />
        )}
        <div>
          <p style={{ fontSize: "1.125rem", color: "#e9dfc4", fontWeight: 700 }}>{state.characterName || "Unknown"}</p>
          <p style={{ fontSize: "0.68rem", color: "#c39a3d", fontFamily: "'JetBrains Mono',monospace", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            {cultivationLevel}
          </p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
        {[
          { label: "ATK", value: atk, color: "#c74a37" },
          { label: "DEF", value: def, color: "#4a5d4e" },
          { label: "SPD", value: speed, color: "#8a7f65" },
          { label: "CULT", value: cult, color: "#c39a3d" },
        ].map(stat => (
          <div key={stat.label} style={{ border: "1px solid rgba(233,223,196,0.14)", padding: "0.5rem", textAlign: "center" }}>
            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.6rem", color: stat.color, textTransform: "uppercase", display: "block" }}>{stat.label}</span>
            <span style={{ fontSize: "1.3rem", color: "#e9dfc4", fontWeight: 700 }}>{stat.value}</span>
          </div>
        ))}
      </div>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.65rem", color: "#c9bd9c", marginBottom: "0.25rem" }}>
          <span>Power Level</span>
          <span>{powerLevel}/100</span>
        </div>
        <div style={{ height: 6, background: "rgba(233,223,196,0.1)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${powerLevel}%`, height: "100%", background: "linear-gradient(90deg, #c39a3d, #c74a37)", transition: "width 0.5s ease" }} />
        </div>
      </div>

      <div>
        <h3 style={{ ...sectionLabelStyle, marginBottom: "0.3rem" }}>Description</h3>
        <p style={{ fontSize: "0.8rem", color: "#c9bd9c", lineHeight: 1.6, wordBreak: "break-word" }}>{state.characterDescription || "No description."}</p>
      </div>

      {state.storySummary && (
        <div>
          <h3 style={{ ...sectionLabelStyle, marginBottom: "0.3rem" }}>Tale So Far</h3>
          <p style={{ fontSize: "0.75rem", color: "#8a7f65", lineHeight: 1.5, fontStyle: "italic" }}>{state.storySummary.substring(0, 300)}{state.storySummary.length > 300 ? "..." : ""}</p>
        </div>
      )}

      <div style={{ borderTop: "1px solid rgba(233,223,196,0.1)", paddingTop: "0.75rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", fontSize: "0.72rem", color: "#c9bd9c" }}>
          <span>Panels Drawn: <strong style={{ color: "#e9dfc4" }}>{panelCount}</strong></span>
          <span>Items Found: <strong style={{ color: "#e9dfc4" }}>{items.length}</strong></span>
        </div>
      </div>

      {Object.keys(equipment).length > 0 && (
        <div>
          <h3 style={{ ...sectionLabelStyle, marginBottom: "0.3rem" }}>Equipment</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {Object.entries(equipment).map(([slot, item]: [string, any]) => (
              <span key={slot} style={{ fontSize: "0.68rem", padding: "0.2rem 0.5rem", border: "1px solid rgba(233,223,196,0.14)", color: "#c9bd9c" }}>
                {slot}: {item?.name || item || "—"}
              </span>
            ))}
          </div>
        </div>
      )}

      {items.length > 0 && (
        <div>
          <h3 style={{ ...sectionLabelStyle, marginBottom: "0.3rem" }}>Inventory</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
            {items.slice(0, 10).map((item: any, i: number) => (
              <span key={item.id || i} style={{ fontSize: "0.68rem", padding: "0.2rem 0.5rem", border: "1px solid rgba(233,223,196,0.14)", color: "#c9bd9c" }}>
                {item.name || item}
              </span>
            ))}
            {items.length > 10 && <span style={{ fontSize: "0.68rem", color: "#8a7f65" }}>+{items.length - 10} more</span>}
          </div>
        </div>
      )}
    </div>
  );
}