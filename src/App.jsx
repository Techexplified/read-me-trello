import { useEffect, useRef, useState } from "react";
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
  const rootRef = useRef(null);

  // Keep the Trello iframe sized to whatever we're actually rendering.
  // Content height changes with auth state, and later with textarea resizing,
  // save-draft toasts, etc. — so we watch the rendered element rather than
  // sizing once. We measure #root's own child, not document.body — body can
  // report a stale/larger height for a frame while fonts/layout settle.
  useEffect(() => {
    if (!trelloT || !rootRef.current) return;
    const el = rootRef.current;

    const resize = () => trelloT.sizeTo(el).catch(() => {});
    resize();
    // One more pass after the browser's had a chance to finish layout/fonts —
    // this is what closes the gap you see between the panel and the modal edge.
    const settle = requestAnimationFrame(resize);

    const observer = new ResizeObserver(resize);
    observer.observe(el);

    return () => {
      cancelAnimationFrame(settle);
      observer.disconnect();
    };
  }, [token]);

  // ── Auth gate ──────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <div ref={rootRef}>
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
      </div>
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
    <div ref={rootRef}>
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
    </div>
  );
}