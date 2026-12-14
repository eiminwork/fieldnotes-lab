"use client";

import { useState, type FormEvent } from "react";
import { ModalBackdrop } from "./AuthModal";
import type { RealmId } from "@/lib/page-types";

interface RealmDef {
  id: RealmId; name: string; cn: string; cssClass: string; tag: string; color: string; blurb: string;
}

const REALM_OPTIONS: RealmDef[] = [
  { id: "murim", name: "Murim", cn: "灰燼", cssClass: "ash", tag: "Combat", color: "#8f8f8f", blurb: "" },
  { id: "magic", name: "Magic", cn: "碧潭", cssClass: "jade-realm", tag: "Politics", color: "#4a5d4e", blurb: "" },
  { id: "modern", name: "Modern", cn: "血刃", cssClass: "blood", tag: "Survival", color: "#c74a37", blurb: "" },
];

export function CreationModal({ selectedRealm, setSelectedRealm, isLoading, error, onSubmit, onClose }: {
  selectedRealm: RealmId | null; setSelectedRealm: (r: RealmId | null) => void;
  isLoading: boolean; error: string | null; onSubmit: (concept: string, realm?: string) => Promise<void>; onClose: () => void;
}) {
  const [concept, setConcept] = useState("");
  const realm = selectedRealm || "murim";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (concept.trim() && !isLoading) {
      onSubmit(concept.trim(), realm);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={{ width: "100%", maxWidth: "32rem", padding: "2rem", background: "#1d1a14", border: "1px solid #c39a3d" }}>
        <h2 style={{ fontFamily: "'Noto Serif SC',serif", fontWeight: 700, fontSize: "1.5rem", color: "#c39a3d", textAlign: "center", marginBottom: "0.5rem" }}>Shape Your Form</h2>
        <p style={{ color: "#c9bd9c", fontSize: "0.85rem", textAlign: "center", marginBottom: "1rem", fontStyle: "italic" }}>Describe who you are. The Oracle will compose a unique species and destiny.</p>
        
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          {REALM_OPTIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRealm(r.id)}
              style={{
                flex: 1, padding: "0.6rem 0.5rem", cursor: "pointer",
                fontFamily: "'JetBrains Mono',monospace", fontSize: "0.72rem",
                textTransform: "uppercase", letterSpacing: "0.1em",
                background: realm === r.id ? r.color : "transparent",
                color: realm === r.id ? "#14120e" : "#c9bd9c",
                border: realm === r.id ? `1px solid ${r.color}` : "1px solid rgba(233,223,196,0.14)",
                transition: "all 0.2s ease",
              }}
            >
              {r.cn}<br /><span style={{ fontSize: "0.6rem" }}>{r.name}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <textarea value={concept} onChange={e => setConcept(e.target.value)} rows={3} maxLength={500} disabled={isLoading}
            placeholder='e.g. "a blind spear-wielder whose eyes see Qi instead of light"'
            style={{ width: "100%", background: "#0c0a08", border: "1px solid rgba(233,223,196,0.14)", padding: "0.75rem", color: "#e9dfc4", resize: "none", outline: "none", fontFamily: "inherit" }} />
          {error && <p style={{ color: "#c74a37", fontSize: "0.85rem", textAlign: "center" }}>{error}</p>}
          <button type="submit" disabled={!concept.trim() || isLoading} className="seal-btn" style={{ alignSelf: "center" }}>
            {isLoading ? "The brush paints..." : "Begin Your Tale"}
          </button>
        </form>
      </div>
    </ModalBackdrop>
  );
}