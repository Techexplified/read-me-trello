import { useState } from "react";
import LoginScreen from "./components/LoginScreen";
import BoardbriefPanel from "./components/BoardbriefPanel";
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
    <BoardbriefPanel
      onSignOut={signOut}
      onSaveDraft={(draft) => {
        // TODO: persist the draft (e.g. Trello card/board plugin storage).
        console.log("Saved draft:", draft);
      }}
      onSend={async (draft) => {
        // TODO: wire this up to the backend endpoint that posts to the board.
        console.log("Sending to board:", draft);
      }}
    />
  );
}