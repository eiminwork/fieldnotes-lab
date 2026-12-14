"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useStory } from "@/hooks/useStory";
import { LS_PLAYER_SESSION_KEY } from "@/lib/constants";
import { GLOBAL_STYLES } from "@/lib/page-types";
import type { AppView, ModalType, RealmId } from "@/lib/page-types";
import { LandingView } from "@/components/views/LandingView";
import { AuthModal } from "@/components/views/AuthModal";
import { CreationModal } from "@/components/views/CreationModal";
import { GameView } from "@/components/views/GameView";
import { SidePanel, AtlasContent, PouchContent, TowerContent, ScrollContent } from "@/components/views/PanelContent";
import { SettingsContent } from "@/components/views/SettingsContent";

export default function OracleEnginePage() {
  const story = useStory();
  const { state, createCharacter, submitAction, travelToCell, fetchAllCells, fetchWorldState, fetchChronicles, fetchWorldEvents, hydrateFromStorage, resetStory } = story;

  const [view, setView] = useState<AppView>("landing");
  const [modal, setModal] = useState<ModalType>(null);
  const [bootChecked, setBootChecked] = useState(false);
  const [selectedRealm, setSelectedRealm] = useState<RealmId | null>(null);
  const [stripeLoading, setStripeLoading] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  const stripeConfigured = typeof process !== 'undefined' && !!process.env.NEXT_PUBLIC_STRIPE_KEY;

  useEffect(() => {
    const init = async () => {
      await hydrateFromStorage();
      await fetchAllCells();
      await Promise.allSettled([
        fetchWorldState(),
        fetchChronicles(),
        fetchWorldEvents(),
      ]);
      setBootChecked(true);
    };
    init();
    const interval = setInterval(() => {
      fetchWorldState();
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (state.hasCharacter && view === "landing") setView("game");
  }, [state.hasCharacter, view]);

  const closeModal = () => setModal(null);
  const handleAuthSuccess = useCallback(async () => {
    await hydrateFromStorage();
    await fetchAllCells();
    setView("game");
    closeModal();
  }, [hydrateFromStorage, fetchAllCells]);

  const handleCharacterCreated = async (concept: string, realm?: string) => {
    await createCharacter(concept, realm || selectedRealm || "murim");
    closeModal();
  };

  const handleLogout = useCallback(() => {
    try { if (typeof window !== "undefined") window.localStorage.removeItem(LS_PLAYER_SESSION_KEY); } catch {}
    try { localStorage.removeItem("oracle_player_id"); } catch {}
    try { localStorage.removeItem("oracle_session"); } catch {}
    resetStory();
    setModal(null);
    setView("landing");
  }, [resetStory]);

  const handleChangePlan = useCallback(async (tier: string) => {
    if (!stripeConfigured) throw new Error("Stripe is not configured. Contact the administrator.");
    const playerId = localStorage.getItem("oracle_player_id") || state.playerId;
    if (!playerId) throw new Error("Not authenticated.");
    setStripeLoading(true);
    try {
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, subscriptionTier: tier }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.message || "The Oracle could not complete that request.");
      }
      const { url } = await res.json();
      if (url) window.location.href = url;
    } finally {
      setStripeLoading(false);
    }
  }, [state.playerId, stripeConfigured]);

  const handleBuyTopUp = useCallback(async (packId: string) => {
    if (!stripeConfigured) throw new Error("Stripe is not configured. Contact the administrator.");
    const playerId = localStorage.getItem("oracle_player_id") || state.playerId;
    if (!playerId) throw new Error("Not authenticated.");
    setStripeLoading(true);
    try {
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, packId }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.message || "The Oracle could not complete that request.");
      }
      const { url } = await res.json();
      if (url) window.location.href = url;
    } finally {
      setStripeLoading(false);
    }
  }, [state.playerId, stripeConfigured]);

  if (!bootChecked) {
    return (
      <div className="min-h-screen" style={{ background: "#14120e", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#c9bd9c", fontStyle: "italic", fontSize: "1.125rem" }}>Loading the scroll...</p>
      </div>
    );
  }

  return (
    <>
      <div className="grain" />
      <div className="ink-vignette" />
      <style>{GLOBAL_STYLES}</style>

      {view === "landing" && <LandingView onEnter={() => setModal("auth")} galleryRef={galleryRef} />}
      {view === "game" && (
        <GameView
          state={state}
          submitAction={submitAction}
          travelToCell={travelToCell}
          onOpenModal={setModal}
          onLogout={handleLogout}
        />
      )}

      {modal === "auth" && <AuthModal onClose={closeModal} onSuccess={handleAuthSuccess} />}
      {modal === "creation" && (
        <CreationModal
          selectedRealm={selectedRealm}
          setSelectedRealm={setSelectedRealm}
          isLoading={state.isLoading}
          error={state.error}
          onSubmit={handleCharacterCreated}
          onClose={closeModal}
        />
      )}
      {modal === "atlas" && <SidePanel title="Atlas" cnTitle="輿圖" onClose={closeModal}><AtlasContent state={state} travelToCell={travelToCell} onTravel={closeModal} /></SidePanel>}
      {modal === "pouch" && <SidePanel title="Story Pouch" cnTitle="行囊" onClose={closeModal}><PouchContent state={state} /></SidePanel>}
      {modal === "tower" && <SidePanel title="The Tower" cnTitle="樓閣" onClose={closeModal}><TowerContent /></SidePanel>}
      {modal === "scroll" && <SidePanel title="Character Scroll" cnTitle="人物卷" onClose={closeModal}><ScrollContent state={state} /></SidePanel>}
      {modal === "settings" && (
        <SidePanel title="Settings" cnTitle="設置" onClose={closeModal}>
          <SettingsContent
            state={state}
            onLogout={handleLogout}
            onChangePlan={handleChangePlan}
            onBuyTopUp={handleBuyTopUp}
            stripeConfigured={stripeConfigured}
            stripeLoading={stripeLoading}
          />
        </SidePanel>
      )}
    </>
  );
}