import { useState } from "react";

export default function DraftPanel({ onClose, onInsertInsights, onDelete, onSaveDraft, onSendToBoard }) {
  const [draftText, setDraftText] = useState("");

  const wordCount = draftText.trim().length === 0 ? 0 : draftText.trim().split(/\s+/).length;

  return (
    <div className="bb-panel">
      <style>{STYLES}</style>

      <div className="bb-panel-header">
        <div className="bb-panel-header-left">
          <div className="bb-panel-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M6 3.5C6 2.67157 6.67157 2 7.5 2H16.5C17.3284 2 18 2.67157 18 3.5V20.5C18 21.3284 17.3284 22 16.5 22H7.5C6.67157 22 6 21.3284 6 20.5V3.5Z" stroke="#241705" strokeWidth="1.6" />
              <path d="M9 7H15M9 11H15M9 15H12.5" stroke="#241705" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="bb-panel-title">Boardbrief</p>
            <p className="bb-panel-subtitle">Draft this cycle&apos;s board update</p>
          </div>
        </div>
        <button className="bb-panel-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="bb-panel-body">
        <div className="bb-quick-actions-row">
          <span className="bb-quick-actions-label">Quick actions</span>
          <div className="bb-quick-actions-buttons">
            <button className="bb-btn-insert" onClick={onInsertInsights}>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Insert board insights
            </button>
            <button className="bb-btn-icon-only" onClick={onDelete} aria-label="Delete draft">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 7H20M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m2 0v13a1 1 0 01-1 1H8a1 1 0 01-1-1V7h10z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className="bb-canvas-header">
          <span className="bb-canvas-label">Draft canvas</span>
          <span className="bb-markdown-badge">
            <svg viewBox="0 0 24 24" fill="none">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M6 15V9l3 3 3-3v6M15 9v6M13.5 13.5L15 15l1.5-1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Markdown enabled
          </span>
        </div>

        <textarea
          className="bb-textarea"
          placeholder="Start typing, or insert a metric block from the left panel to drop it in instantly."
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
        />

        <div className="bb-canvas-footer">
          <span className="bb-hint">
            Use <code className="bb-code">**bold**</code> and <span className="bb-dash">-</span> for lists
          </span>
          <span className="bb-word-count">{wordCount} words</span>
        </div>
      </div>

      <div className="bb-panel-footer">
        <button className="bb-btn-secondary" onClick={() => onSaveDraft && onSaveDraft(draftText)}>
          Save as draft
        </button>
        <button className="bb-btn-primary" onClick={() => onSendToBoard && onSendToBoard(draftText)}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M4 12L20 4L13 20L11 13L4 12Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          Send to board
        </button>
      </div>
    </div>
  );
}

const STYLES = `
.bb-panel{
  --ink:#0A1526;
  --bg:#080E1A;
  --panel-bg:#0B1424;
  --line: rgba(255,255,255,0.09);
  --muted: rgba(230,232,240,0.56);
  --muted-soft: rgba(230,232,240,0.38);
  --gold:#D2A24C;
  --gold-bright:#E8BE6E;
  --gold-bg: rgba(210,162,76,0.14);
  --gold-line: rgba(210,162,76,0.4);

  width:100%;
  max-width:480px;
  border-radius:16px;
  background:
    radial-gradient(ellipse 500px 260px at 10% 0%, rgba(44,79,124,0.28), transparent 60%),
    var(--panel-bg);
  border:1px solid var(--line);
  box-shadow:0 24px 60px -20px rgba(0,0,0,0.6);
  font-family:'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow:hidden;
}
.bb-panel *{ box-sizing:border-box; }

.bb-panel-header{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  padding:20px 22px 18px;
  border-bottom:1px solid var(--line);
}
.bb-panel-header-left{
  display:flex;
  align-items:center;
  gap:12px;
}
.bb-panel-icon{
  width:40px; height:40px;
  border-radius:12px;
  background:linear-gradient(155deg, var(--gold-bright), var(--gold) 70%);
  display:flex; align-items:center; justify-content:center;
  flex-shrink:0;
  box-shadow:0 8px 20px -6px rgba(210,162,76,0.5), inset 0 1px 0 rgba(255,255,255,0.4);
}
.bb-panel-icon svg{ width:20px; height:20px; }
.bb-panel-title{
  font-family:'Source Serif 4', serif;
  font-weight:600;
  font-size:17px;
  color:#FBF9F4;
  margin:0;
}
.bb-panel-subtitle{
  font-size:12.5px;
  color:var(--muted);
  margin:2px 0 0;
}
.bb-panel-close{
  width:30px; height:30px;
  border-radius:8px;
  border:1px solid var(--line);
  background:rgba(255,255,255,0.03);
  color:var(--muted);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer;
  flex-shrink:0;
}
.bb-panel-close svg{ width:15px; height:15px; }
.bb-panel-close:hover{ color:#fff; background:rgba(255,255,255,0.07); }

.bb-panel-body{
  padding:20px 22px;
}

.bb-quick-actions-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:16px;
}
.bb-quick-actions-label{
  font-size:11px;
  font-weight:700;
  letter-spacing:0.06em;
  text-transform:uppercase;
  color:var(--muted-soft);
}
.bb-quick-actions-buttons{
  display:flex;
  align-items:center;
  gap:8px;
}
.bb-btn-insert{
  display:flex;
  align-items:center;
  gap:7px;
  padding:9px 14px;
  border-radius:10px;
  border:1px solid var(--gold-line);
  background:linear-gradient(160deg, var(--gold-bright), var(--gold));
  color:#241705;
  font-family:inherit;
  font-size:12.5px;
  font-weight:700;
  cursor:pointer;
}
.bb-btn-insert svg{ width:13px; height:13px; }
.bb-btn-insert:hover{ filter:brightness(1.05); }

.bb-btn-icon-only{
  width:32px; height:32px;
  border-radius:10px;
  border:1px solid var(--line);
  background:rgba(255,255,255,0.03);
  color:var(--muted);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer;
  flex-shrink:0;
}
.bb-btn-icon-only svg{ width:14px; height:14px; }
.bb-btn-icon-only:hover{ color:#F2D4CB; border-color:rgba(226,130,112,0.4); background:rgba(154,69,49,0.12); }

.bb-canvas-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:8px;
}
.bb-canvas-label{
  font-size:13px;
  font-weight:600;
  color:#F0EEE6;
}
.bb-markdown-badge{
  display:flex;
  align-items:center;
  gap:5px;
  font-size:11px;
  font-weight:600;
  color:var(--gold-bright);
  background:var(--gold-bg);
  border:1px solid var(--gold-line);
  padding:4px 9px;
  border-radius:999px;
}
.bb-markdown-badge svg{ width:12px; height:12px; }

.bb-textarea{
  width:100%;
  min-height:150px;
  resize:vertical;
  border-radius:12px;
  border:1px solid var(--line);
  background:rgba(255,255,255,0.02);
  color:#F0EEE6;
  font-family:inherit;
  font-size:13.5px;
  line-height:1.6;
  padding:14px 16px;
  outline:none;
}
.bb-textarea::placeholder{ color:var(--muted-soft); }
.bb-textarea:focus{ border-color:var(--gold-line); }

.bb-canvas-footer{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-top:8px;
}
.bb-hint{
  font-size:11.5px;
  color:var(--muted-soft);
}
.bb-code{
  background:rgba(255,255,255,0.06);
  border-radius:4px;
  padding:1px 5px;
  font-family:'SFMono-Regular', Consolas, monospace;
  font-size:11px;
  color:var(--gold-bright);
}
.bb-dash{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  background:rgba(255,255,255,0.06);
  border-radius:4px;
  padding:1px 6px;
  font-family:'SFMono-Regular', Consolas, monospace;
  font-size:11px;
  color:var(--gold-bright);
  margin:0 1px;
}
.bb-word-count{
  font-size:11.5px;
  color:var(--muted-soft);
}

.bb-panel-footer{
  display:flex;
  align-items:center;
  justify-content:flex-end;
  gap:10px;
  padding:16px 22px;
  border-top:1px solid var(--line);
  background:rgba(255,255,255,0.015);
}
.bb-btn-secondary{
  padding:11px 18px;
  border-radius:10px;
  border:1px solid var(--line);
  background:rgba(255,255,255,0.03);
  color:#F0EEE6;
  font-family:inherit;
  font-size:13.5px;
  font-weight:600;
  cursor:pointer;
}
.bb-btn-secondary:hover{ background:rgba(255,255,255,0.06); }

.bb-btn-primary{
  display:flex;
  align-items:center;
  gap:8px;
  padding:11px 18px;
  border-radius:10px;
  border:1px solid var(--gold-line);
  background:linear-gradient(160deg, var(--gold-bright), var(--gold));
  color:#241705;
  font-family:inherit;
  font-size:13.5px;
  font-weight:700;
  cursor:pointer;
  box-shadow:0 10px 24px -8px rgba(210,162,76,0.4);
}
.bb-btn-primary svg{ width:13px; height:13px; }
.bb-btn-primary:hover{ filter:brightness(1.05); }
`;