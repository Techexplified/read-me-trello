import { useState } from "react";
import LoginScreen from "./components/LoginScreen";
import { getStoredToken, storeToken, clearToken } from "./utils/auth";

// Trello iframe context (set up by power-up.min.js loaded in index.html).
// Returns the live context inside a Trello iframe, or null when standalone.
const trelloT = (() => {
  try {
    return window.TrelloPowerUp?.iframe?.() ?? null;
  } catch {
    return null;
  }
})();

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());

  // ── Auth gate ──────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <LoginScreen
        onAuth={async (t) => {
          storeToken(t);
          setToken(t);
          // Keep the Power-Up's authorization status in sync.
          if (trelloT) {
            try {
              await trelloT.set("member", "private", "token", t);
            } catch { /* ignore */ }
          }
        }}
      />
    );
  }

  // Authenticated — build your app here.
  const signOut = async () => {
    clearToken();
    setToken(null);
    if (trelloT) {
      try {
        await trelloT.set("member", "private", "token", null);
      } catch { /* ignore */ }
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#1a1a1a", color: "#e0e0e0",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", gap: 12, fontFamily: "sans-serif",
    }}>
      <p>Connected to Trello ✓</p>
      <button onClick={signOut} style={{
        background: "#0052cc", color: "#fff", border: "none",
        borderRadius: 8, padding: "10px 20px", cursor: "pointer",
      }}>
        Sign out
      </button>
    </div>
  );
}
