import { useState } from "react";
import { authorizeWithTrello } from "../utils/auth";

export default function LoginScreen({ onAuth, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await authorizeWithTrello();
      onAuth(token);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (onClose) return onClose();
    // Inside a Trello Power-Up modal, dismiss the modal.
    try {
      window.TrelloPowerUp?.iframe?.().closeModal?.();
    } catch { /* ignore when standalone */ }
  };

  return (
    <div className="bb-auth">
      <style>{STYLES}</style>

      <div className="bb-modal">
        <div className="bb-modal-header">
          <span className="bb-header-title">BOARDBRIEF</span>
          <button className="bb-close-btn" aria-label="Close" onClick={handleClose}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
              <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="bb-modal-body">
          <div className="bb-header-glow" />

          <div className="bb-brand-mark">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M6 3.5C6 2.67157 6.67157 2 7.5 2H16.5C17.3284 2 18 2.67157 18 3.5V20.5C18 21.3284 17.3284 22 16.5 22H7.5C6.67157 22 6 21.3284 6 20.5V3.5Z" stroke="#241705" strokeWidth="1.6" />
              <path d="M9 7H15M9 11H15M9 15H12.5" stroke="#241705" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>

          <h1 className="bb-h1">Welcome to Boardbrief</h1>
          <p className="bb-subtitle">
            Turn your Trello boards into clear, shareable briefs — in seconds.
          </p>

          {error && (
            <div className="bb-error-banner" role="alert">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                <path d="M12 8V13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                <circle cx="12" cy="16" r="1" fill="currentColor" />
              </svg>
              <div className="bb-error-text">
                <strong>Couldn’t connect to Trello</strong>
                <span>{error}</span>
              </div>
            </div>
          )}

          <button className="bb-btn-signin" onClick={handleSignIn} disabled={loading}>
            {loading ? (
              <>
                <span className="bb-spinner" />
                Connecting…
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="18" height="18" rx="4" stroke="white" strokeWidth="1.8" />
                  <rect x="6.2" y="6.2" width="5.4" height="8" rx="1.2" fill="white" />
                  <rect x="12.4" y="6.2" width="5.4" height="5" rx="1.2" fill="white" />
                </svg>
                Sign in with Trello
              </>
            )}
          </button>

          <div className="bb-scope-list">
            <div className="bb-scope-item">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M5 13L9.5 17.5L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Read your boards, lists, and cards
            </div>
            <div className="bb-scope-item">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M5 13L9.5 17.5L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Write briefs back to your workspace
            </div>
          </div>

          <p className="bb-fine-print">
            By signing in you grant Boardbrief read &amp; write access to your Trello
            boards. Revoke access anytime in Trello settings.
          </p>
        </div>
      </div>
    </div>
  );
}

const STYLES = `
.bb-auth{
  --ink:#0A1526;
  --navy-900:#0D1B30;
  --navy-800:#132A4A;
  --bg:#080E1A;
  --line: rgba(255,255,255,0.09);
  --line-strong: rgba(255,255,255,0.16);
  --muted: rgba(230,232,240,0.56);
  --muted-soft: rgba(230,232,240,0.38);
  --gold:#D2A24C;
  --gold-bright:#E8BE6E;
  --brick:#E28270;
  --brick-line: rgba(226,130,112,0.35);
  --brick-bg: rgba(154,69,49,0.16);
  --trello-blue:#2870D8;
  --trello-blue-hi:#3D82ED;

  min-height:100vh;
  display:flex;
  align-items:center;
  justify-content:center;
  background:
    radial-gradient(ellipse 900px 500px at 15% 0%, rgba(44,79,124,0.35), transparent 60%),
    radial-gradient(ellipse 700px 500px at 100% 100%, rgba(210,162,76,0.10), transparent 55%),
    var(--bg);
  font-family:'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  padding:40px 16px;
}
.bb-auth *{ box-sizing:border-box; }

.bb-modal{
  width:100%;
  max-width:440px;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0) 12%),
    linear-gradient(155deg, var(--navy-800) 0%, var(--navy-900) 55%, var(--ink) 100%);
  border-radius:22px;
  border:1px solid var(--line-strong);
  box-shadow:
    0 40px 80px -24px rgba(0,0,0,0.65),
    0 8px 24px -8px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,255,255,0.06);
  overflow:hidden;
  position:relative;
}
.bb-modal::before{
  content:"";
  position:absolute;
  inset:0;
  background-image:
    repeating-linear-gradient(115deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 3px);
  pointer-events:none;
}

.bb-modal-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:18px 20px;
  border-bottom:1px solid var(--line);
  position:relative;
}
.bb-header-title{
  font-size:13px;
  font-weight:700;
  letter-spacing:0.04em;
  color:var(--muted);
}
.bb-close-btn{
  width:30px; height:30px;
  border-radius:8px;
  border:1px solid var(--line);
  background:rgba(255,255,255,0.03);
  display:flex; align-items:center; justify-content:center;
  color:var(--muted);
  cursor:pointer;
  transition:background .15s ease, color .15s ease, border-color .15s ease;
}
.bb-close-btn:hover{ background:rgba(255,255,255,0.08); color:#FBF9F4; border-color:var(--line-strong); }

.bb-modal-body{
  padding:40px 34px 34px;
  text-align:center;
  position:relative;
}
.bb-header-glow{
  position:absolute;
  top:-10px; left:50%;
  transform:translateX(-50%);
  width:260px; height:150px;
  background:radial-gradient(ellipse, rgba(210,162,76,0.20), transparent 70%);
  pointer-events:none;
}

.bb-brand-mark{
  width:60px; height:60px;
  border-radius:16px;
  background:linear-gradient(155deg, var(--gold-bright), var(--gold) 70%);
  display:flex; align-items:center; justify-content:center;
  margin:0 auto 22px;
  box-shadow:0 10px 26px -8px rgba(210,162,76,0.5), inset 0 1px 0 rgba(255,255,255,0.4);
  position:relative;
}
.bb-brand-mark svg{ width:28px; height:28px; }

.bb-h1{
  font-family:'Source Serif 4', serif;
  font-weight:600;
  font-size:25px;
  color:#FBF9F4;
  margin:0 0 10px;
  letter-spacing:-0.01em;
  position:relative;
}
.bb-subtitle{
  margin:0 auto 28px;
  font-size:14px;
  line-height:1.55;
  color:var(--muted);
  max-width:320px;
  position:relative;
}

.bb-error-banner{
  display:flex;
  align-items:center;
  gap:10px;
  text-align:left;
  padding:12px 14px;
  border-radius:12px;
  border:1px solid var(--brick-line);
  background:var(--brick-bg);
  margin-bottom:16px;
}
.bb-error-banner svg{ width:18px; height:18px; color:var(--brick); flex-shrink:0; }
.bb-error-text{ font-size:13px; }
.bb-error-text strong{ display:block; color:#F2D4CB; font-weight:600; margin-bottom:1px; }
.bb-error-text span{ color:rgba(242,212,203,0.75); font-size:12.5px; }

.bb-btn-signin{
  width:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  padding:13px 18px;
  border-radius:12px;
  border:1px solid rgba(61,130,237,0.5);
  background:linear-gradient(160deg, var(--trello-blue-hi), var(--trello-blue));
  color:#fff;
  font-family:inherit;
  font-size:14.5px;
  font-weight:700;
  cursor:pointer;
  transition:filter .15s ease, transform .1s ease;
  box-shadow:0 10px 24px -8px rgba(40,112,216,0.5);
}
.bb-btn-signin:hover{ filter:brightness(1.08); }
.bb-btn-signin:active{ transform:translateY(1px); }
.bb-btn-signin:disabled{ cursor:not-allowed; filter:saturate(0.85) brightness(0.95); }
.bb-btn-signin svg{ width:17px; height:17px; }

.bb-spinner{
  width:16px; height:16px;
  border:2px solid rgba(255,255,255,0.35);
  border-top-color:#fff;
  border-radius:50%;
  animation:bb-spin .7s linear infinite;
  display:inline-block;
}
@keyframes bb-spin{ to{ transform:rotate(360deg); } }

.bb-scope-list{
  display:flex;
  flex-direction:column;
  gap:9px;
  text-align:left;
  margin:22px 0 0;
  padding-top:20px;
  border-top:1px solid var(--line);
}
.bb-scope-item{
  display:flex;
  align-items:flex-start;
  gap:10px;
  font-size:12.5px;
  color:var(--muted);
}
.bb-scope-item svg{ width:15px; height:15px; flex-shrink:0; margin-top:1px; color:var(--gold-bright); }

.bb-fine-print{
  margin:20px auto 0;
  font-size:11.5px;
  line-height:1.5;
  color:var(--muted-soft);
  max-width:300px;
}

@media (max-width:480px){
  .bb-modal-body{ padding:34px 22px 28px; }
}
`;