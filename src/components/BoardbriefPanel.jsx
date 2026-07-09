import { useMemo, useRef, useState } from "react";

const INSIGHTS_PLACEHOLDER =
  "**Board insights**\n- 12 cards completed this cycle\n- 3 cards blocked, awaiting review\n- 2 items overdue on the Design list\n";

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function BoardbriefPanel({ onSignOut, onSaveDraft, onSend }) {
  const [draft, setDraft] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  const [sending, setSending] = useState(false);
  const textareaRef = useRef(null);

  const wordCount = useMemo(() => countWords(draft), [draft]);

  const insertInsights = () => {
    setDraft((prev) => (prev ? `${prev.trim()}\n\n${INSIGHTS_PLACEHOLDER}` : INSIGHTS_PLACEHOLDER));
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const clearCanvas = () => {
    if (!draft.trim() || window.confirm("Clear the draft canvas? This can't be undone.")) {
      setDraft("");
      textareaRef.current?.focus();
    }
  };

  const handleSaveDraft = () => {
    onSaveDraft?.(draft);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1600);
  };

  const handleSend = async () => {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      await onSend?.(draft);
    } finally {
      setSending(false);
    }
  };

  const handleSignOut = () => {
    if (window.confirm("Sign out of Boardbrief?")) {
      onSignOut?.();
    }
  };

  return (
    <div className="bbp-wrap">
      <style>{STYLES}</style>

      <div className="bbp-modal">
        <div className="bbp-header-glow" />

        <div className="bbp-header">
          <div className="bbp-brand">
            <div className="bbp-brand-mark">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M6 3.5C6 2.67157 6.67157 2 7.5 2H16.5C17.3284 2 18 2.67157 18 3.5V20.5C18 21.3284 17.3284 22 16.5 22H7.5C6.67157 22 6 21.3284 6 20.5V3.5Z" stroke="#241705" strokeWidth="1.6" />
                <path d="M9 7H15M9 11H15M9 15H12.5" stroke="#241705" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="bbp-brand-text">
              <h1>Boardbrief</h1>
              <p>Draft this cycle's board update</p>
            </div>
          </div>
          <button className="bbp-close-btn" aria-label="Sign out" title="Sign out" onClick={handleSignOut}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="bbp-actions-row">
          <span className="bbp-actions-label">Quick actions</span>
          <div className="bbp-actions-buttons">
            <button className="bbp-btn-insert" onClick={insertInsights}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Insert board insights
            </button>
            <button
              className="bbp-btn-icon-danger"
              aria-label="Clear canvas"
              title="Clear canvas"
              onClick={clearCanvas}
            >
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M9 7V4.5C9 3.67 9.67 3 10.5 3H13.5C14.33 3 15 3.67 15 4.5V7M18.5 7L17.8 18.5C17.75 19.3 17.07 20 16.26 20H7.74C6.93 20 6.25 19.3 6.2 18.5L5.5 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className="bbp-canvas-wrap">
          <div className="bbp-canvas-label-row">
            <span className="bbp-canvas-label">Draft canvas</span>
            <span className="bbp-md-badge">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
                <path d="M6.5 15V9L9.5 12.5L12.5 9V15M15.5 9V15L18 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Markdown enabled
            </span>
          </div>
          <div className="bbp-canvas-box">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Start typing, or insert a metric block from the left panel to drop it in instantly."
            />
            <div className="bbp-canvas-footer-hint">
              <span className="bbp-hint-text">
                Use <kbd>**bold**</kbd> and <kbd>-</kbd> for lists
              </span>
              <span className="bbp-word-count">{wordCount} word{wordCount === 1 ? "" : "s"}</span>
            </div>
          </div>
        </div>

        <div className="bbp-footer">
          <button className="bbp-btn-secondary" onClick={handleSaveDraft}>
            {savedFlash ? "Saved ✓" : "Save as draft"}
          </button>
          <button className="bbp-btn-send" onClick={handleSend} disabled={!draft.trim() || sending}>
            {sending ? (
              <span className="bbp-spinner" />
            ) : (
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 12L20 4L13 20L11 13L4 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            )}
            {sending ? "Sending…" : "Send to board"}
          </button>
        </div>
      </div>
    </div>
  );
}

const STYLES = `
html, body, #root { margin:0; height:auto; }

.bbp-wrap{
  --ink:#0A1526;
  --navy-900:#0D1B30;
  --navy-800:#132A4A;
  --paper:#F7F5EF;
  --bg:#080E1A;
  --line: rgba(255,255,255,0.09);
  --line-strong: rgba(255,255,255,0.16);
  --muted: rgba(230,232,240,0.56);
  --muted-soft: rgba(230,232,240,0.38);
  --gold:#D2A24C;
  --gold-bright:#E8BE6E;
  --gold-dim: rgba(210,162,76,0.16);
  --brick:#C96B4F;
  --brick-dim: rgba(201,107,79,0.16);
  --focus: rgba(210,162,76,0.30);

  display:flex;
  align-items:center;
  justify-content:center;
  min-height:100vh;
  background:
    radial-gradient(ellipse 900px 500px at 15% 0%, rgba(44,79,124,0.35), transparent 60%),
    radial-gradient(ellipse 700px 500px at 100% 100%, rgba(210,162,76,0.10), transparent 55%),
    var(--bg);
  font-family:'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  padding: 40px 16px;
  box-sizing:border-box;
}
.bbp-wrap *{ box-sizing:border-box; }

.bbp-modal{
  width: 100%;
  max-width: 640px;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0) 12%),
    linear-gradient(155deg, var(--navy-800) 0%, var(--navy-900) 55%, var(--ink) 100%);
  border-radius: 22px;
  border: 1px solid var(--line-strong);
  box-shadow:
    0 40px 80px -24px rgba(0,0,0,0.65),
    0 8px 24px -8px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,255,255,0.06);
  overflow: hidden;
  position: relative;
}

.bbp-header-glow{
  position:absolute;
  top:-40px; left:40px;
  width:220px; height:120px;
  background: radial-gradient(ellipse, rgba(210,162,76,0.18), transparent 70%);
  pointer-events:none;
}

.bbp-header{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  padding: 26px 30px 20px;
  border-bottom: 1px solid var(--line);
  position:relative;
}

.bbp-brand{ display:flex; align-items:center; gap:14px; position:relative; }

.bbp-brand-mark{
  width:42px; height:42px;
  border-radius:12px;
  background: linear-gradient(155deg, var(--gold-bright), var(--gold) 70%);
  display:flex; align-items:center; justify-content:center;
  flex-shrink:0;
  box-shadow: 0 6px 16px -4px rgba(210,162,76,0.45), inset 0 1px 0 rgba(255,255,255,0.4);
}
.bbp-brand-mark svg{ width:20px; height:20px; }

.bbp-brand-text h1{
  font-family:'Source Serif 4', serif;
  font-weight:600;
  font-size: 21px;
  color: #FBF9F4;
  margin:0 0 3px;
  letter-spacing:-0.01em;
}
.bbp-brand-text p{
  margin:0;
  font-size:12.5px;
  color:var(--muted);
  font-weight:500;
}

.bbp-close-btn{
  width:34px; height:34px;
  border-radius:9px;
  border:1px solid var(--line);
  background: rgba(255,255,255,0.03);
  display:flex; align-items:center; justify-content:center;
  color: var(--muted);
  cursor:pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.bbp-close-btn:hover{ background: rgba(255,255,255,0.08); color: #FBF9F4; border-color: var(--line-strong); }

.bbp-actions-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding: 18px 30px;
  position:relative;
}
.bbp-actions-label{
  font-size:10.5px;
  font-weight:700;
  letter-spacing:0.1em;
  text-transform:uppercase;
  color: var(--muted-soft);
  flex-shrink:0;
}
.bbp-actions-buttons{ display:flex; align-items:center; gap:8px; }

.bbp-btn-insert{
  display:flex;
  align-items:center;
  gap:7px;
  padding: 10px 17px;
  border-radius: 10px;
  border: 1px solid rgba(210,162,76,0.5);
  background: linear-gradient(160deg, var(--gold-bright), var(--gold));
  color: #241705;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: filter .15s ease, transform .1s ease;
  white-space:nowrap;
  box-shadow: 0 6px 18px -6px rgba(210,162,76,0.5);
  font-family: inherit;
}
.bbp-btn-insert:hover{ filter: brightness(1.06); }
.bbp-btn-insert:active{ transform: translateY(1px); }
.bbp-btn-insert svg{ width:15px; height:15px; }

.bbp-btn-icon-danger{
  display:flex;
  align-items:center;
  justify-content:center;
  width:38px; height:38px;
  border-radius:10px;
  border:1px solid var(--line);
  background: rgba(255,255,255,0.03);
  color: var(--muted);
  cursor:pointer;
  transition: all .15s ease;
}
.bbp-btn-icon-danger:hover{
  color: var(--brick);
  border-color: rgba(201,107,79,0.4);
  background: var(--brick-dim);
}
.bbp-btn-icon-danger svg{ width:16px; height:16px; }

.bbp-canvas-wrap{ margin: 4px 30px 22px; }

.bbp-canvas-label-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:9px;
}
.bbp-canvas-label{ font-size:12.5px; font-weight:600; color: #EDEBE3; }

.bbp-md-badge{
  display:flex;
  align-items:center;
  gap:5px;
  font-size:11px;
  font-weight:600;
  color: var(--gold-bright);
  background: var(--gold-dim);
  border: 1px solid rgba(210,162,76,0.25);
  padding: 4px 10px;
  border-radius: 20px;
}
.bbp-md-badge svg{ width:11px; height:11px; }

.bbp-canvas-box{
  position:relative;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: rgba(4,10,20,0.45);
  box-shadow: inset 0 2px 10px rgba(0,0,0,0.35);
  transition: border-color .15s ease, box-shadow .15s ease;
}
.bbp-canvas-box:focus-within{
  border-color: var(--gold);
  box-shadow: 0 0 0 4px var(--focus), inset 0 2px 10px rgba(0,0,0,0.35);
}

.bbp-canvas-box textarea{
  width: 100%;
  min-height: 168px;
  max-height: 320px;
  resize: vertical;
  border: none;
  background: transparent;
  outline: none;
  padding: 17px 19px;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  line-height: 1.65;
  color: #F1EFE9;
  display:block;
}
.bbp-canvas-box textarea::placeholder{ color: rgba(230,232,240,0.32); }

.bbp-canvas-footer-hint{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding: 9px 19px 11px;
  border-top: 1px solid var(--line);
}
.bbp-hint-text{ font-size:11.5px; color: var(--muted-soft); }
.bbp-hint-text kbd{
  font-family:'JetBrains Mono', monospace;
  font-size:10.5px;
  background: rgba(255,255,255,0.06);
  border: 1px solid var(--line-strong);
  border-radius:4px;
  padding: 1px 5px;
  color: var(--gold-bright);
}
.bbp-word-count{
  font-size:11.5px;
  color: var(--muted-soft);
  font-variant-numeric: tabular-nums;
}

.bbp-footer{
  display:flex;
  align-items:center;
  justify-content:flex-end;
  gap:10px;
  padding: 18px 30px 26px;
  border-top: 1px solid var(--line);
  position:relative;
}

.bbp-btn-secondary{
  padding: 11px 19px;
  border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: rgba(255,255,255,0.03);
  color: #EDEBE3;
  font-size: 13.5px;
  font-weight: 600;
  cursor:pointer;
  transition: background .15s ease;
  font-family: inherit;
}
.bbp-btn-secondary:hover{ background: rgba(255,255,255,0.07); }

.bbp-btn-send{
  display:flex;
  align-items:center;
  gap:8px;
  padding: 11px 21px;
  border-radius: 10px;
  border: 1px solid rgba(210,162,76,0.5);
  background: linear-gradient(160deg, var(--gold-bright), var(--gold));
  color: #241705;
  font-size: 13.5px;
  font-weight: 700;
  cursor:pointer;
  transition: filter .15s ease, transform .1s ease;
  box-shadow: 0 8px 22px -6px rgba(210,162,76,0.55);
  font-family: inherit;
}
.bbp-btn-send:hover{ filter: brightness(1.06); }
.bbp-btn-send:active{ transform: translateY(1px); }
.bbp-btn-send:disabled{ cursor:not-allowed; filter:saturate(0.7) brightness(0.9); }
.bbp-btn-send svg{ width:15px; height:15px; }

.bbp-spinner{
  width:14px; height:14px;
  border:2px solid rgba(36,23,5,0.35);
  border-top-color:#241705;
  border-radius:50%;
  animation:bbp-spin .7s linear infinite;
  display:inline-block;
}
@keyframes bbp-spin{ to{ transform:rotate(360deg); } }

@media (max-width: 480px){
  .bbp-header, .bbp-actions-row, .bbp-canvas-wrap, .bbp-footer{ padding-left:20px; padding-right:20px; }
  .bbp-actions-row{ flex-wrap:wrap; }
}
`;