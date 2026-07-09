import { useEffect, useRef, useState } from "react";
import LoginScreen from "./components/LoginScreen";
import BoardbriefPanel from "./components/BoardbriefPanel";
import { t, reportSize } from "./trello";
import { getStoredToken, storeToken, clearToken } from "./utils/auth";

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());
  const rootRef = useRef(null);

  // Keep the Trello iframe sized to whatever we're actually rendering. Content
  // height changes with auth state and with textarea/status changes, so we
  // observe the rendered element rather than sizing once.
  useEffect(() => {
    if (!t || !rootRef.current) return;
    const el = rootRef.current;

    reportSize(el);
    // One more pass after layout/fonts settle — closes the gap between the
    // panel and the modal edge.
    const settle = requestAnimationFrame(() => reportSize(el));

    const observer = new ResizeObserver(() => reportSize(el));
    observer.observe(el);

    return () => {
      cancelAnimationFrame(settle);
      observer.disconnect();
    };
  }, [token]);

  const handleAuth = async (newToken) => {
    storeToken(newToken);
    setToken(newToken);
    // Mirror the token into Trello's per-member private storage so the
    // Power-Up's authorization-status capability stays in sync.
    if (t) {
      try {
        await t.set("member", "private", "token", newToken);
      } catch { /* ignore */ }
    }
  };

  const handleSignOut = async () => {
    clearToken();
    setToken(null);
    if (t) {
      try {
        await t.set("member", "private", "token", null);
      } catch { /* ignore */ }
    }
  };

  return (
    <div className="modal" ref={rootRef}>
      <div className="header-glow" />
      {token ? (
        <BoardbriefPanel onSignOut={handleSignOut} />
      ) : (
        <LoginScreen onAuth={handleAuth} />
      )}
    </div>
  );
}
