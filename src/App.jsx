import { useEffect, useState } from "react";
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

  // Keep the Trello iframe sized to whatever we're actually rendering.
  // Content height changes with auth state, and later with textarea resizing,
  // save-draft toasts, etc. — so we watch the whole body rather than sizing once.
  useEffect(() => {
    if (!trelloT) return;

    const resize = () => trelloT.sizeTo(document.body).catch(() => {});
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(document.body);

    return () => observer.disconnect();
  }, [token]);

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