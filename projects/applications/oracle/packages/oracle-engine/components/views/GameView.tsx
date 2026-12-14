"use client";

import { useEffect, useRef } from "react";
import ComicPanel from "@/components/ComicPanel";
import LoadingSpinner from "@/components/LoadingSpinner";
import InputBar from "@/components/InputBar";
import { getCellDisplayName, realmFromCellId } from "@/lib/cell-helpers";
import type { ModalType } from "@/lib/page-types";

export function GameView({ state, submitAction, travelToCell, onOpenModal, onLogout }: {
  state: any; submitAction: (action: string) => Promise<void>; travelToCell: any; onOpenModal: (m: ModalType) => void; onLogout: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const realm = state.currentCellId ? realmFromCellId(state.currentCellId) : undefined;
  const cellName = getCellDisplayName(state.knownCells, state.currentCellX, state.currentCellY, realm);

  const realmLabel = realm ? realm.charAt(0).toUpperCase() + realm.slice(1) : "Unknown";

  useEffect(() => {
    if (scrollRef.current && state.panels.length > 0) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [state.panels.length, state.isLoading]);

  const handleAction = async (action: string) => {
    if (!action.trim() || state.isLoading) return;
    await submitAction(action);
  };

  if (!state.hasCharacter) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background: "#14120e" }}>
      <div style={{ textAlign: "center", padding: "2rem" }}>
        <p style={{ color: "#c9bd9c", fontStyle: "italic", fontSize: "1.125rem", marginBottom: "1.5rem" }}>The scroll is blank, awaiting your first stroke...</p>
        <button onClick={() => onOpenModal("creation")}
          style={{ fontFamily: "'Ma Shan Zheng',cursive", fontSize: "1.25rem", background: "none", border: "1px solid #c39a3d", color: "#c39a3d", padding: "0.75rem 2rem", cursor: "pointer", borderRadius: "4px" }}>
          Inscribe Your Character
        </button>
      </div>
    </div>;
  }

  const playerId = state.playerId || (typeof window !== 'undefined' ? localStorage.getItem("oracle_player_id") : null);
  const standardDropsRemaining: number | undefined = state.subscription?.standardDropsRemaining;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#14120e" }}>
      <header style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 20, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0.75rem clamp(1rem,4vw,2rem)", background: "rgba(29,26,20,0.95)", borderBottom: "1px solid rgba(233,223,196,0.14)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontFamily: "'Ma Shan Zheng',cursive", fontSize: "1.25rem", color: "#c39a3d" }}>卷</span>
          <span style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.24em", color: "#c9bd9c" }}>
            {cellName || "Unknown"} · ({state.currentCellX}, {state.currentCellY}) · {realmLabel}
          </span>
          {state.worldState && (
            <span style={{
              display: "flex", alignItems: "center", gap: "0.3rem",
              fontFamily: "'JetBrains Mono',monospace", fontSize: "0.6rem",
              color: "#8a7f65", marginLeft: "0.5rem",
              borderLeft: "1px solid rgba(233,223,196,0.14)", paddingLeft: "0.5rem",
            }}>
              <span>{state.worldState.season} · Y{state.worldState.gameYear}.{state.worldState.gameMonth}</span>
              <span>· {state.worldState.moonPhase.replace('_', ' ')}</span>
              {state.worldState.globalTension > 0 && (
                <span style={{ color: state.worldState.globalTension > 50 ? "#c74a37" : "#c39a3d" }}>
                  · ⚡{state.worldState.globalTension}
                </span>
              )}
            </span>
          )}
        </div>
        <nav style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
          {typeof standardDropsRemaining === "number" && (
            <button
              onClick={() => onOpenModal("settings")}
              title="Ink Drops remaining — open Settings to top up or change plan"
              style={{
                display: "flex", alignItems: "center", gap: "0.35rem",
                fontFamily: "'JetBrains Mono',monospace", fontSize: "0.7rem", color: "#e9dfc4",
                background: "none", border: "1px solid rgba(233,223,196,0.18)", borderRadius: 999,
                padding: "0.3rem 0.7rem", cursor: "pointer", marginRight: "0.4rem",
              }}
            >
              <span style={{ color: "#c39a3d" }}>⬥</span>
              {standardDropsRemaining.toLocaleString()}
            </button>
          )}
          {[["輿","atlas"],["囊","pouch"],["樓","tower"],["卷","scroll"],["設","settings"]].map(([glyph, key]) => (
            <button key={key} onClick={() => onOpenModal(key as ModalType)}
              style={{ width: 36, height: 36, background: "none", border: "none", color: "#c9bd9c", cursor: "pointer", fontFamily: "'Ma Shan Zheng',cursive", fontSize: "1.1rem" }}>
              {glyph}
            </button>
          ))}
        </nav>
      </header>

      {state.isLoading && (
        <>
          <div style={{
            position: "fixed", top: "3.5rem", left: 0, right: 0, zIndex: 15,
            height: "3px", background: "rgba(233,223,196,0.08)",
          }}>
            <div style={{
              height: "100%", width: "30%",
              background: "linear-gradient(90deg, transparent, #c39a3d, transparent)",
              animation: "shimmer 1.5s ease-in-out infinite",
            }} />
          </div>
          <div style={{
            position: "fixed", top: "calc(3.5rem + 3px)", left: 0, right: 0, zIndex: 15,
            textAlign: "center", padding: "0.4rem 1rem",
            background: "linear-gradient(180deg, rgba(29,26,20,0.95), transparent)",
            fontFamily: "'JetBrains Mono',monospace", fontSize: "0.65rem",
            color: "#c39a3d", letterSpacing: "0.12em", textTransform: "uppercase",
          }}>
            The brush is painting your tale...
          </div>
        </>
      )}

      <main ref={scrollRef} className="flex-1 overflow-y-auto" style={{ paddingTop: "4rem", paddingBottom: "10rem" }}>
        {state.panels.length === 0 && !state.isLoading && (
          <div style={{ textAlign: "center", padding: "6rem 1rem", color: "#c9bd9c" }}>
            <p style={{ fontSize: "1.125rem", fontStyle: "italic" }}>The scroll is blank, awaiting your first stroke...</p>
          </div>
        )}
        <div style={{ maxWidth: "36rem", margin: "0 auto" }}>
          {state.panels.map((panel: any, i: number) => {
            const isOwn = panel.playerId === state.playerId;
            return (
              <div key={panel.id || i}>
                <ComicPanel panel={{ ...panel, sequence: i }} index={i} isOwn={isOwn} />
                {panel.groupId && panel.groupIndex !== undefined && panel.groupIndex < (panel.groupTotal || 1) - 1 && (
                  <div style={{ display: "flex", justifyContent: "center", gap: 8, padding: "0.5rem 0", opacity: 0.4 }}>
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c39a3d" }} />
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c39a3d" }} />
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#c39a3d" }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {state.isLoading && <LoadingSpinner />}
        {state.error && <p style={{ textAlign: "center", color: "#c74a37", padding: "1rem", fontSize: "0.85rem" }}>{state.error}</p>}
      </main>

      <InputBar
        onSubmit={handleAction}
        isLoading={state.isLoading}
        inputMode="free-quill"
        onToggleMode={() => {}}
        characterId={playerId || undefined}
        cellId={state.currentCellId || undefined}
        realm={realm}
      />
    </div>
  );
}