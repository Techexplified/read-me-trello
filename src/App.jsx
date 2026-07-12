import { useState } from "react";
import LoginScreen from "./components/LoginScreen";
import BoardbriefPanel from "./components/BoardbriefPanel";
import { t } from "./trello";
import { getStoredToken, storeToken, clearToken } from "./utils/auth";
import { queuedSet } from "./utils/trelloApi";

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());

  // Note: we deliberately do NOT call t.sizeTo() to grow the iframe to the
  // content height. For a modal, Trello fixes the iframe to the height passed
  // to t.modal() in connector.html; the app fills that height (height:100% in
  // CSS) and scrolls its middle section internally. Growing to content is what
  // caused Trello's outer scrollbar and pushed the footer below the fold.

  const handleAuth = async (newToken) => {
    storeToken(newToken);
    setToken(newToken);
    // Mirror the token into Trello's per-member private storage so the
    // Power-Up's authorization-status capability stays in sync.
    if (t) {
      try {
        await queuedSet("member", "private", "token", newToken);
      } catch { /* ignore */ }
    }
  };

  const handleSignOut = async () => {
    clearToken();
    setToken(null);
    if (t) {
      try {
        await queuedSet("member", "private", "token", null);
      } catch { /* ignore */ }
    }
  };

  return (
    <div className="modal">
      <div className="header-glow" />
      {token ? (
        <BoardbriefPanel onSignOut={handleSignOut} />
      ) : (
        <LoginScreen onAuth={handleAuth} />
      )}
    </div>
  );
}