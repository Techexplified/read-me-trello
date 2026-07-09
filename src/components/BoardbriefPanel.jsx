import { useEffect, useRef, useState } from "react";
import { t, mode, listId } from "../trello";
import { fetchBoardInsights, saveDraft, loadDraft, sendToBoard } from "../utils/trelloApi";

const SUBTITLES = {
  card: "Draft an update for this card",
  board: "Draft this cycle's board update",
  list: "Draft an update for this list",
};

function wordCount(text) {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

export default function BoardbriefPanel({ onClose }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState({ message: "", kind: "" });
  const [inserting, setInserting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const textareaRef = useRef(null);

  const subtitle = listId && mode !== "board" ? SUBTITLES.list : SUBTITLES[mode] || SUBTITLES.list;
  const setOk = (m) => setStatus({ message: m, kind: "ok" });
  const setErr = (m) => setStatus({ message: m, kind: "error" });
  const setInfo = (m) => setStatus({ message: m, kind: "" });

  // Restore any previously saved draft for this list/board on mount.
  useEffect(() => {
    let alive = true;
    loadDraft().then((saved) => {
      if (alive && saved) setText(saved);
    });
    return () => {
      alive = false;
    };
  }, []);

  const insertAtCursor = (snippet) => {
    const ta = textareaRef.current;
    if (!ta) {
      setText((prev) => prev + snippet);
      return;
    }
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const next = ta.value.slice(0, start) + snippet + ta.value.slice(end);
    setText(next);
    requestAnimationFrame(() => {
      const caret = start + snippet.length;
      ta.focus();
      ta.setSelectionRange(caret, caret);
    });
  };

  const handleInsert = async () => {
    setInserting(true);
    setInfo("Pulling board insights…");
    try {
      const block = await fetchBoardInsights();
      insertAtCursor(block);
      setOk("Inserted board insights.");
    } catch (err) {
      setErr("Couldn't load board insights: " + (err?.message || "unknown error"));
    } finally {
      setInserting(false);
    }
  };

  const handleClear = () => {
    if (text.trim().length && !window.confirm("Clear the current draft?")) return;
    setText("");
    setInfo("Draft cleared.");
  };

  const handleSave = async () => {
    setSaving(true);
    setInfo("Saving draft…");
    try {
      const where = await saveDraft(text);
      setOk(where === "local" ? "Saved locally (preview mode)." : "Draft saved.");
    } catch (err) {
      setErr("Couldn't save draft: " + (err?.message || "unknown error"));
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (!text.trim()) {
      setErr("Write a draft before sending.");
      return;
    }
    setSending(true);
    setInfo("Sending to board…");
    try {
      const result = await sendToBoard(text);
      setOk(result === "preview" ? "Sent (preview mode — no live Trello)." : "Posted to board.");
    } catch (err) {
      setErr("Couldn't send: " + (err?.message || "unknown error"));
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    if (onClose) return onClose();
    if (t) t.closeModal();
  };

  const count = wordCount(text);

  return (
    <div className="draft-view">
      <div className="modal-header">
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M6 3.5C6 2.67157 6.67157 2 7.5 2H16.5C17.3284 2 18 2.67157 18 3.5V20.5C18 21.3284 17.3284 22 16.5 22H7.5C6.67157 22 6 21.3284 6 20.5V3.5Z" stroke="#241705" strokeWidth="1.6" />
              <path d="M9 7H15M9 11H15M9 15H12.5" stroke="#241705" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className="brand-text">
            <h1>Board Brief</h1>
            <p>{subtitle}</p>
          </div>
        </div>
        <button className="close-btn" aria-label="Close" title="Close" onClick={handleClose}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M6 6L18 18M6 18L18 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="actions-row">
        <span className="actions-label">Quick actions</span>
        <div className="actions-buttons">
          <button className="btn-insert" onClick={handleInsert} disabled={inserting}>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {inserting ? "Loading…" : "Insert board insights"}
          </button>
          <button className="btn-icon-danger" aria-label="Clear draft" title="Clear draft" onClick={handleClear}>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 7H20M9 7V4.5C9 3.67 9.67 3 10.5 3H13.5C14.33 3 15 3.67 15 4.5V7M18.5 7L17.8 18.5C17.75 19.3 17.07 20 16.26 20H7.74C6.93 20 6.25 19.3 6.2 18.5L5.5 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="canvas-wrap">
        <div className="canvas-label-row">
          <span className="canvas-label">Draft canvas</span>
          <span className="md-badge">
            <svg viewBox="0 0 24 24" fill="none">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <path d="M6.5 15V9L9.5 12.5L12.5 9V15M15.5 9V15L18 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Markdown enabled
          </span>
        </div>
        <div className="canvas-box">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start typing, or insert a metric block from the left panel to drop it in instantly."
          />
          <div className="canvas-footer-hint">
            <span className="hint-text">
              Use <kbd>**bold**</kbd> and <kbd>-</kbd> for lists
            </span>
            <span className="word-count">
              {count} {count === 1 ? "word" : "words"}
            </span>
          </div>
        </div>
      </div>

      <div className="modal-footer">
        <span className={"status-text" + (status.kind ? " " + status.kind : "")}>
          {status.message}
        </span>
        <button className="btn-secondary" onClick={handleSave} disabled={saving}>
          Save as draft
        </button>
        <button className="btn-send" onClick={handleSend} disabled={sending}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M4 12L20 4L13 20L11 13L4 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
          Send to board
        </button>
      </div>
    </div>
  );
}
