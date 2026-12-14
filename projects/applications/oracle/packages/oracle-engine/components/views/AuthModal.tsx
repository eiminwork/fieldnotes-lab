"use client";

import { useState, type FormEvent, type ReactNode } from "react";

export function ModalBackdrop({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(20,18,14,0.8)" }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null); setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { email, password };
      if (mode === "register") body.displayName = displayName;
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const p = await res.json().catch(() => ({})); throw new Error(p.message || "Authentication failed."); }
      const d = await res.json();
      localStorage.setItem("oracle_player_id", d.playerId);
      onSuccess();
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setLoading(false); }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={{ width: "100%", maxWidth: "28rem", padding: "2rem", background: "#14120e", border: "1px solid #c39a3d" }}>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
            {(["login", "register"] as const).map(m => (
              <button key={m} type="button" onClick={() => setMode(m)}
                style={{ color: mode === m ? "#c39a3d" : "#c9bd9c", borderBottom: mode === m ? "2px solid #c39a3d" : "none", fontFamily: "'JetBrains Mono',monospace", fontSize: "0.75rem", background: "none", border: "none", cursor: "pointer", paddingBottom: "0.5rem" }}>
                {m === "login" ? "Return" : "Begin"}
              </button>
            ))}
          </div>
          {mode === "register" && (
            <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Display name" required
              style={{ width: "100%", background: "#0c0a08", border: "1px solid rgba(233,223,196,0.14)", padding: "0.75rem", color: "#e9dfc4", outline: "none" }} />
          )}
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required
            style={{ width: "100%", background: "#0c0a08", border: "1px solid rgba(233,223,196,0.14)", padding: "0.75rem", color: "#e9dfc4", outline: "none" }} />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required
            style={{ width: "100%", background: "#0c0a08", border: "1px solid rgba(233,223,196,0.14)", padding: "0.75rem", color: "#e9dfc4", outline: "none" }} />
          {error && <p style={{ color: "#c74a37", fontSize: "0.85rem" }}>{error}</p>}
          <button type="submit" disabled={loading}
            style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: "0.75rem", background: "#a23a2c", color: "#e9dfc4", border: "none", padding: "0.75rem", cursor: "pointer" }}>
            {loading ? "Consulting the Oracle..." : mode === "login" ? "Return" : "Enter the World"}
          </button>
        </form>
      </div>
    </ModalBackdrop>
  );
}