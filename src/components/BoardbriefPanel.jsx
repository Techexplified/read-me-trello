import { useCallback, useEffect, useRef, useState } from "react";
import { t, mode, listId, initialView } from "../trello";
import {
  saveDraft,
  loadDraft,
  sendToBoard,
  fetchBoardMembers,
  sendSummaryToMembers,
  updateSentBrief,
  loadBriefs,
  addBrief,
  updateBrief,
  deleteBrief,
  currentMember,
  inboxFor,
  BRIEF_LIMIT,
  getReadAt,
  markInboxRead,
  fetchBriefText,
} from "../utils/trelloApi";

/* ══════════════════════════════════════════════════════════════════════════
   Board insights — computed from live Trello data (no AI).
   Status (Completed / In progress / Blocked) is inferred from list names and
   labels, since Trello has no native status. Tweak the keyword rules below.
   ══════════════════════════════════════════════════════════════════════════ */

const DONE_RE =
  /\b(done|complete|completed|shipped|resolved|closed|archive)\b/i;
const PROGRESS_RE =
  /\b(progress|doing|active|wip|working|in review|review|dev)\b/i;
const BLOCK_RE = /block/i;

const SAMPLE = {
  boardName: "My Trello board",
  listName: null,
  total: 24,
  completed: 8,
  inProgress: 6,
  blocked: 2,
  overdue: 3,
  dueToday: 1,
  unassigned: 4,
  noDueDate: 5,
  warnings: [
    { key: "overdue", label: "overdue", count: 3, tone: "warning" },
    { key: "blocked", label: "blocked", count: 2, tone: "warning" },
    {
      key: "unassigned",
      label: "without an assignee",
      count: 4,
      tone: "caution",
    },
    {
      key: "noDueDate",
      label: "without a due date",
      count: 5,
      tone: "caution",
    },
  ],
};

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

async function fetchStructuredInsights() {
  if (!t) return { ...SAMPLE };

  const [board, cards, lists, currentList] = await Promise.all([
    t.board("name").catch(() => ({ name: "this board" })),
    // Ask for the exact fields we use. NOTE: the Power-Up client exposes
    // `members` (an array of member objects) — NOT `idMembers`, which is the
    // REST API's field name. Using idMembers made every card look unassigned.
    t.cards("id", "name", "closed", "due", "dueComplete", "idList", "labels", "members")
      .catch(() => []),
    t.lists("id", "name").catch(() => []),
    mode === "board" || !listId
      ? Promise.resolve(null)
      : t.list("all").catch(() => null),
  ]);

  const listName = {};
  (lists || []).forEach((l) => {
    listName[l.id] = l.name || "";
  });

  const now = new Date();
  const nowMs = now.getTime();
  const open = (cards || []).filter((c) => !c.closed);

  let completed = 0,
    inProgress = 0,
    blocked = 0,
    overdue = 0,
    dueToday = 0,
    unassigned = 0,
    noDueDate = 0;

  for (const c of open) {
    const lname = listName[c.idList] || "";
    const labels = c.labels || [];
    const isDone = c.dueComplete || DONE_RE.test(lname);
    const isBlocked =
      BLOCK_RE.test(lname) ||
      labels.some((l) => l.name && BLOCK_RE.test(l.name));
    if (isDone) completed++;
    if (isBlocked) blocked++;
    if (!isDone && PROGRESS_RE.test(lname)) inProgress++;
    // `members` is the Power-Up field; keep idMembers as a fallback in case a
    // future client version returns it instead.
    const assignees = c.members || c.idMembers || [];
    if (assignees.length === 0) unassigned++;
    if (!c.due) {
      noDueDate++;
    } else if (!c.dueComplete) {
      const due = new Date(c.due);
      // Order matters: test "is it today?" FIRST. Previously we tested
      // `due < now` first, so a card due today at 9am and checked at 3pm was
      // counted as overdue and never as due-today — which made "Due today"
      // permanently read 0 for anything but future-time-today cards.
      if (sameDay(due, now)) dueToday++;
      else if (due.getTime() < nowMs) overdue++;
    }
  }

  const warnings = [
    { key: "overdue", label: "overdue", count: overdue, tone: "warning" },
    { key: "blocked", label: "blocked", count: blocked, tone: "warning" },
    { key: "dueToday", label: "due today", count: dueToday, tone: "caution" },
    {
      key: "unassigned",
      label: "without an assignee",
      count: unassigned,
      tone: "caution",
    },
    {
      key: "noDueDate",
      label: "without a due date",
      count: noDueDate,
      tone: "caution",
    },
  ].filter((w) => w.count > 0);

  return {
    boardName: board?.name || "this board",
    listName: currentList?.name || null,
    total: open.length,
    completed,
    inProgress,
    blocked,
    overdue,
    dueToday,
    unassigned,
    noDueDate,
    warnings,
  };
}

function insightsToMarkdown(d) {
  const lines = [`### Board insights — ${d.boardName}`];
  if (d.listName) lines.push(`_List: ${d.listName}_`);
  lines.push(
    "",
    "**Overview**",
    `- Total cards: **${d.total}**`,
    `- Completed: **${d.completed}**`,
    `- In progress: **${d.inProgress}**`,
    `- Blocked: **${d.blocked}**`,
    "",
    "**Timing**",
    `- Overdue: **${d.overdue}**`,
    `- Due today: **${d.dueToday}**`,
    `- No due date: **${d.noDueDate}**`,
    "",
    "**Ownership**",
    `- Unassigned: **${d.unassigned}**`,
  );
  if (d.warnings?.length) {
    lines.push("", "**Needs attention**");
    d.warnings.forEach((w) => lines.push(`- ${w.count} ${w.label}`));
  }
  return lines.join("\n") + "\n\n";
}

/* ── Icons ────────────────────────────────────────────────────────────── */
const Icon = {
  brief: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 3.5C6 2.67157 6.67157 2 7.5 2H16.5C17.3284 2 18 2.67157 18 3.5V20.5C18 21.3284 17.3284 22 16.5 22H7.5C6.67157 22 6 21.3284 6 20.5V3.5Z"
        stroke="#241705"
        strokeWidth="1.6"
      />
      <path
        d="M9 7H15M9 11H15M9 15H12.5"
        stroke="#241705"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  ),
  close: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 6L18 18M6 18L18 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
  sparkle: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L13.9 7.6L18.5 9L13.9 10.9L12 15L10.1 10.9L5.5 9L10.1 7.6L12 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  ),
  plus: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5V19M5 12H19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  warn: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L21 19H3L12 3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M12 9V13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16" r="1" fill="currentColor" />
    </svg>
  ),
  md: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M6.5 15V9L9.5 12.5L12.5 9V15M15.5 9V15L18 12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  check: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 13L9 17L19 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  alert: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 8V13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16" r="1" fill="currentColor" />
    </svg>
  ),
  send: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 12L20 4L13 20L11 13L4 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  ),
  trash: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7H20M9 7V4.5C9 3.67 9.67 3 10.5 3H13.5C14.33 3 15 3.67 15 4.5V7M18.5 7L17.8 18.5C17.75 19.3 17.07 20 16.26 20H7.74C6.93 20 6.25 19.3 6.2 18.5L5.5 7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  search: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M20 20L16.5 16.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  ),
  save: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 4H16L20 8V19A1 1 0 0 1 19 20H5A1 1 0 0 1 4 19V5A1 1 0 0 1 5 4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M8 4V9H15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 20V14H16V20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  ),
  history: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M3.5 4.5V9H8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.5V12l3 1.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  back: () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 5L8 12l7 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

/* ── Reusable primitives ──────────────────────────────────────────────── */
const Badge = ({ variant = "neutral", dot, children }) => (
  <span className={`bp-badge bp-badge--${variant}`}>
    {dot && <span className="bp-badge__dot" />}
    {children}
  </span>
);

function Button({
  variant = "secondary",
  loading = false,
  icon = null,
  children,
  className = "",
  type = "button",
  ...rest
}) {
  const iconOnly = variant === "icon" || variant === "icon-danger";
  return (
    <button
      type={type}
      className={`bp-btn bp-btn--${variant} ${className}`}
      disabled={loading || rest.disabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && !iconOnly ? (
        <span className="bp-spinner" aria-hidden="true" />
      ) : (
        icon
      )}
      {!iconOnly && children}
    </button>
  );
}

const Skeleton = ({ width = "100%", height = 14, radius = 6, style = {} }) => (
  <span
    className="bp-skeleton"
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);

/* ── Section pieces ───────────────────────────────────────────────────── */
const SummaryCard = ({ label, value, tone = "neutral", index = 0 }) => (
  <div className="bp-summary" style={{ animationDelay: `${index * 45}ms` }}>
    <div className="bp-summary__label">{label}</div>
    <div className={`bp-summary__value bp-summary__value--${tone}`}>
      {value}
    </div>
  </div>
);

const WarningCard = ({ title, warnings = [] }) => (
  <div className="bp-warning" role="status">
    <span className="bp-warning__icon">
      <Icon.warn />
    </span>
    <div className="bp-warning__body">
      <p className="bp-warning__title">{title}</p>
      <ul className="bp-warning__chips">
        {warnings.map((w) => (
          <li key={w.key} className={`bp-chip bp-chip--${w.tone || "warning"}`}>
            <strong>{w.count}</strong> {w.label}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const STAT_FIELDS = [
  { key: "total", label: "Total cards", tone: "neutral" },
  { key: "completed", label: "Completed", tone: "good" },
  { key: "inProgress", label: "In progress", tone: "neutral" },
  { key: "blocked", label: "Blocked", tone: "warning" },
  { key: "overdue", label: "Overdue", tone: "warning" },
  { key: "dueToday", label: "Due today", tone: "caution" },
  { key: "unassigned", label: "Unassigned", tone: "caution" },
  { key: "noDueDate", label: "No due date", tone: "caution" },
];

function BoardInsights({ status, data, onRetry }) {
  const isEmpty = status === "ready" && data && data.total === 0;

  return (
    <section className="bp-section" aria-labelledby="bp-insights-label">
      <div className="bp-section__head">
        <span className="bp-section__label" id="bp-insights-label">
          <Icon.sparkle />
          Board insights
        </span>
      </div>

      {status === "loading" && (
        <>
          <div className="bp-stat-grid" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div className="bp-summary bp-summary--skeleton" key={i}>
                <Skeleton width={64} height={11} />
                <Skeleton width={34} height={22} style={{ marginTop: 8 }} />
              </div>
            ))}
          </div>
          <Skeleton
            width="100%"
            height={64}
            radius={12}
            style={{ marginTop: 10 }}
          />
          <span className="sr-only" role="status">
            Analyzing board…
          </span>
        </>
      )}

      {status === "error" && (
        <div className="bp-insights-error" role="alert">
          <p>Couldn’t analyze this board.</p>
          <Button variant="ghost" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}

      {isEmpty && (
        <div className="bp-empty">
          <p className="bp-empty__title">No cards to analyze yet</p>
          <p className="bp-empty__desc">
            Add cards to this board and the stats will appear here.
          </p>
        </div>
      )}

      {status === "ready" && !isEmpty && data && (
        <>
          {data.warnings?.length > 0 && (
            <WarningCard
              title={`${data.warnings.reduce((n, w) => n + w.count, 0)} items need attention`}
              warnings={data.warnings}
            />
          )}
          <div className="bp-stat-grid">
            {STAT_FIELDS.map((f, i) => (
              <SummaryCard
                key={f.key}
                label={f.label}
                value={data[f.key]}
                tone={f.tone}
                index={i}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

const MIN_H = 150;
const countWords = (s) => {
  const x = s.trim();
  return x ? x.split(/\s+/).length : 0;
};

// Minimal, safe markdown → HTML for the preview (headings, bold, italic, code,
// bullet lists). Input is HTML-escaped first, so it's safe to inject.
function renderMarkdown(src) {
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) =>
    s
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");

  let html = "",
    inList = false;
  for (const raw of esc(src).split("\n")) {
    const h = raw.match(/^(#{1,6})\s+(.*)$/);
    const li = raw.match(/^\s*[-*]\s+(.*)$/);
    if (h) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
    } else if (li) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${inline(li[1])}</li>`;
    } else {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      if (raw.trim() === "") html += "<div class='md-gap'></div>";
      else html += `<p>${inline(raw)}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html;
}

function MarkdownCanvas({
  value,
  onChange,
  textareaRef,
  onInsert,
  canInsert,
  onClear,
  hasDraft,
  title,
  onTitleChange,
}) {
  const [preview, setPreview] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Grow to fit the content (no inner scrollbar). The panel body is the single
  // scroll area, so long drafts scroll there instead of inside the textarea.
  useEffect(() => {
    if (preview) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.max(el.scrollHeight, MIN_H) + "px";
  }, [value, preview, textareaRef]);

  // Drop out of the confirm state if the draft empties by another path.
  useEffect(() => {
    if (!hasDraft) setConfirming(false);
  }, [hasDraft]);

  const words = countWords(value);
  return (
    <section className="bp-section" aria-labelledby="bp-canvas-label">
      <div className="bp-section__head">
        <div className="bp-canvas-lead">
          <span className="bp-canvas-label" id="bp-canvas-label">
            Draft canvas
          </span>
          <div className="bp-seg" role="tablist" aria-label="Editor mode">
            <button
              type="button"
              role="tab"
              aria-selected={!preview}
              className={`bp-seg__btn ${!preview ? "is-active" : ""}`}
              onClick={() => setPreview(false)}
            >
              Write
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={preview}
              className={`bp-seg__btn ${preview ? "is-active" : ""}`}
              onClick={() => setPreview(true)}
            >
              Preview
            </button>
          </div>
        </div>
        <div className="bp-section__actions">
          {confirming ? (
            <div
              className="bp-confirm"
              role="group"
              aria-label="Confirm delete draft"
            >
              <span className="bp-confirm__text">Delete draft?</span>
              <button
                type="button"
                className="bp-confirm__btn bp-confirm__btn--del"
                onClick={() => {
                  onClear();
                  setConfirming(false);
                }}
                autoFocus
              >
                Delete
              </button>
              <button
                type="button"
                className="bp-confirm__btn bp-confirm__btn--cancel"
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <Button
                variant="ghost"
                icon={<Icon.plus />}
                onClick={onInsert}
                disabled={!canInsert}
              >
                Insert insights
              </Button>
              <Button
                variant="icon-danger"
                icon={<Icon.trash />}
                aria-label="Delete draft"
                title="Delete draft"
                onClick={() => setConfirming(true)}
                disabled={!hasDraft}
              />
            </>
          )}
        </div>
      </div>
      <input
        type="text"
        className="bp-title-input"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Name this brief (optional)"
        maxLength={70}
        aria-label="Brief title"
      />

      <div className="bp-canvas">
        {preview ? (
          value.trim() ? (
            <div
              className="bp-canvas__preview"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
            />
          ) : (
            <div className="bp-canvas__preview bp-canvas__preview--empty">
              Nothing to preview yet.
            </div>
          )
        ) : (
          <>
            <label htmlFor="bp-draft-text" className="sr-only">
              Draft canvas
            </label>
            <textarea
              id="bp-draft-text"
              ref={textareaRef}
              className="bp-canvas__input"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              spellCheck="true"
              placeholder="Start typing, or insert board insights above to drop them in instantly."
            />
          </>
        )}
        <div className="bp-canvas__foot">
          <span className="bp-canvas__hint">
            Use <kbd>**bold**</kbd> and <kbd>-</kbd> for lists
          </span>
          <span className="bp-canvas__count">
            {words} {words === 1 ? "word" : "words"}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Member picker — searchable, multi-select overlay shown on "Send to board"
   ══════════════════════════════════════════════════════════════════════════ */

function MemberPicker({ onClose, onSend, sending, atLimit }) {
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [members, setMembers] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set());

  const load = useCallback(() => {
    setStatus("loading");
    fetchBoardMembers()
      .then((m) => {
        setMembers(m);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // Close on Escape.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const filtered = members.filter(
    (m) =>
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.username.toLowerCase().includes(q),
  );

  const toggle = (id) =>
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((m) => selected.has(m.id));
  const toggleAll = () =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (allVisibleSelected) filtered.forEach((m) => n.delete(m.id));
      else filtered.forEach((m) => n.add(m.id));
      return n;
    });

  const count = selected.size;
  const send = () => onSend(members.filter((m) => selected.has(m.id)));

  return (
    <div
      className="bp-picker"
      role="dialog"
      aria-modal="true"
      aria-label="Send brief to members"
    >
      <div className="bp-picker__backdrop" onClick={onClose} />
      <div className="bp-picker__panel">
        <div className="bp-picker__head">
          <div>
            <h2 className="bp-picker__title">Send to members</h2>
            <p className="bp-picker__sub">
              Search and select who gets this brief.
            </p>
          </div>
          <Button
            variant="icon"
            icon={<Icon.close />}
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        <div className="bp-picker__search">
          <Icon.search />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or username"
            aria-label="Search members"
          />
        </div>

        {status === "ready" && members.length > 0 && (
          <div className="bp-picker__meta">
            <span>
              {filtered.length} {filtered.length === 1 ? "member" : "members"}
            </span>
            <button
              type="button"
              className="bp-linkbtn"
              onClick={toggleAll}
              disabled={filtered.length === 0}
            >
              {allVisibleSelected ? "Clear all" : "Select all"}
            </button>
          </div>
        )}

        <div className="bp-picker__list">
          {status === "loading" &&
            Array.from({ length: 5 }).map((_, i) => (
              <div className="bp-member bp-member--skeleton" key={i}>
                <Skeleton width={32} height={32} radius={999} />
                <div style={{ flex: 1 }}>
                  <Skeleton width={120} height={11} />
                  <Skeleton width={80} height={10} style={{ marginTop: 6 }} />
                </div>
              </div>
            ))}

          {status === "error" && (
            <div
              className="bp-insights-error"
              role="alert"
              style={{ margin: 4 }}
            >
              <p>Couldn’t load members.</p>
              <Button variant="ghost" onClick={load}>
                Try again
              </Button>
            </div>
          )}

          {status === "ready" && filtered.length === 0 && (
            <div className="bp-empty" style={{ margin: 4 }}>
              <p className="bp-empty__title">
                {query ? "No members match" : "No members on this board"}
              </p>
              {query && (
                <p className="bp-empty__desc">
                  Try a different name or username.
                </p>
              )}
            </div>
          )}

          {status === "ready" &&
            filtered.map((m) => {
              const on = selected.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  className={`bp-member ${on ? "is-selected" : ""}`}
                  onClick={() => toggle(m.id)}
                >
                  <span className="bp-member__avatar">{m.initials}</span>
                  <span className="bp-member__meta">
                    <span className="bp-member__name">{m.fullName}</span>
                    {m.username && (
                      <span className="bp-member__user">@{m.username}</span>
                    )}
                  </span>
                  <span className={`bp-member__check ${on ? "is-on" : ""}`}>
                    {on && <Icon.check />}
                  </span>
                </button>
              );
            })}
        </div>

        {atLimit && (
          <div className="bp-limit-note" role="note">
            <Icon.alert />
            <span>
              Brief history is full ({BRIEF_LIMIT} max). Sending this brief will
              remove your oldest brief from the list.
            </span>
          </div>
        )}

        <div className="bp-picker__foot">
          <span className="bp-picker__count">{count} selected</span>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={<Icon.send />}
            loading={sending}
            disabled={count === 0}
            onClick={send}
          >
            Send to {count > 0 ? count : ""}{" "}
            {count === 1 ? "member" : "members"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Sent review — confirmation + recipients + editable brief (Save updates it)
   ══════════════════════════════════════════════════════════════════════════ */

function SentReview({ recipients, initialText, onSave, onNewBrief }) {
  const [value, setValue] = useState(initialText);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ message: "", kind: "idle" });
  const ref = useRef(null);

  // initialText starts as a truncated preview and gets replaced with the full
  // brief text once it's fetched (see handleOpenEntry). useState only reads it
  // once, so without this the editor stayed stuck showing the truncated
  // preview forever. Only re-sync while the user hasn't started editing, so
  // we never clobber in-progress changes.
  useEffect(() => {
    if (!dirty) setValue(initialText);
  }, [initialText]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.max(el.scrollHeight, MIN_H) + "px";
  }, [value]);

  const save = async () => {
    setSaving(true);
    setStatus({ message: "Saving changes…", kind: "info" });
    try {
      await onSave(value);
      setDirty(false);
      setStatus({ message: "Changes saved.", kind: "ok" });
    } catch (err) {
      setStatus({
        message: "Couldn't save: " + (err?.message || "unknown error"),
        kind: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const words = countWords(value);
  const showIcon = status.kind === "ok" || status.kind === "error";
  const n = recipients.length;

  return (
    <>
      <div className="bp-panel__body">
        <div className="bp-sent" role="status">
          <span className="bp-sent__icon">
            <Icon.check />
          </span>
          <div>
            <p className="bp-sent__title">BoardBrief sent</p>
            <p className="bp-sent__sub">
              Delivered to {n} {n === 1 ? "member" : "members"}. You can still
              edit it below.
            </p>
          </div>
        </div>

        <section className="bp-section">
          <div className="bp-section__head">
            <span className="bp-section__label">Recipients</span>
          </div>
          <div className="bp-recipients">
            {recipients.map((r) => (
              <span className="bp-recipient" key={r.id}>
                <span className="bp-recipient__av">{r.initials}</span>
                <span className="bp-recipient__name">{r.fullName}</span>
              </span>
            ))}
          </div>
        </section>

        <section className="bp-section">
          <div className="bp-section__head">
            <span className="bp-canvas-label">BoardBrief</span>
            <span className="bp-canvas__count">
              {words} {words === 1 ? "word" : "words"}
            </span>
          </div>
          <div className="bp-canvas">
            <label htmlFor="bp-sent-text" className="sr-only">
              Sent BoardBrief
            </label>
            <textarea
              id="bp-sent-text"
              ref={ref}
              className="bp-canvas__input"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setDirty(true);
              }}
              spellCheck="true"
            />
          </div>
        </section>
      </div>

      <footer className="bp-footer">
        <span
          className={`bp-status bp-status--${status.kind || "idle"}`}
          role="status"
          aria-live="polite"
        >
          {showIcon && (status.kind === "ok" ? <Icon.check /> : <Icon.alert />)}
          {status.message}
        </span>
        <Button variant="secondary" onClick={onNewBrief}>
          New brief
        </Button>
        <Button
          variant="primary"
          icon={<Icon.save />}
          loading={saving}
          disabled={!dirty}
          onClick={save}
        >
          Save changes
        </Button>
      </footer>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   History — persisted list of sent briefs (open one to view / edit / re-save)
   ══════════════════════════════════════════════════════════════════════════ */

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

// Briefs in shared storage are lightweight pointers — they carry a short
// `preview`, not the full body (Trello caps plugin data at 8KB). The body is
// fetched on demand from the Trello comment.
// Briefs stored before the compressed-pointer change have no `preview`, so
// they'd all render as "Untitled brief". Fall back to something meaningful
// (who it went to / who it came from) rather than a blank label.
// Prefer the name the SENDER gave the brief — it's stable and never changes as
// the body is edited. Fall back to the first line of the preview (for briefs
// sent before titles existed), then to something meaningful rather than blank.
const briefTitle = (b) => {
  if (b.title && b.title.trim()) return b.title.trim();

  const fromPreview = (b.preview || "")
    .split("\n")
    .map((l) => l.trim())
    .find(Boolean);
  if (fromPreview) return fromPreview;

  if (b.sender && b.sender.fullName) return `Brief from ${b.sender.fullName}`;
  if (b.recipients && b.recipients.length) {
    const names = b.recipients.map((r) => r.fullName.split(" ")[0]).join(", ");
    return `Brief to ${names}`;
  }
  return "Board brief";
};

// The Trello comment stores the title as a leading "## <title>" heading, which
// duplicates the title already shown above the body (bp-brief-title). Strip it
// so it isn't rendered twice.
function stripLeadingTitleHeading(text, title) {
  const t = (title || "").trim();
  if (!t) return text;
  const lines = text.split("\n");
  let i = 0;
  while (i < lines.length && lines[i].trim() === "") i++;
  const m = lines[i] && lines[i].match(/^#{1,6}\s+(.*)$/);
  if (m && m[1].trim() === t) {
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    return lines.slice(j).join("\n");
  }
  return text;
}

function InboxView({
  briefs,
  sentBriefs,
  status,
  tab,
  onTab,
  selectedId,
  onSelect,
  onOpen,
  onDelete,
  onBack,
}) {
  const list = tab === "inbox" ? briefs : sentBriefs;
  const selected = list.find((b) => b.id === selectedId) || list[0] || null;

  // Shared storage only holds a pointer; pull the full body from the Trello
  // comment when a brief is selected.
  const [body, setBody] = useState({ status: "idle", text: "" });
  useEffect(() => {
    if (!selected) return;
    let alive = true;
    setBody({ status: "loading", text: "" });
    fetchBriefText(selected.actionId)
      .then((text) => {
        if (!alive) return;
        const raw = text || selected.preview || "";
        setBody({
          status: "ready",
          text: stripLeadingTitleHeading(raw, briefTitle(selected)),
        });
      })
      .catch(() => {
        if (alive) setBody({ status: "error", text: "" });
      });
    return () => {
      alive = false;
    };
  }, [selected]);

  return (
    <>
      <div className="bp-inbox">
        {/* Left — notification list */}
        <aside className="bp-inbox__side">
          <div className="bp-inbox__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "inbox"}
              className={`bp-seg__btn ${tab === "inbox" ? "is-active" : ""}`}
              onClick={() => onTab("inbox")}
            >
              Received{briefs.length ? ` (${briefs.length})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "sent"}
              className={`bp-seg__btn ${tab === "sent" ? "is-active" : ""}`}
              onClick={() => onTab("sent")}
            >
              Sent{sentBriefs.length ? ` (${sentBriefs.length})` : ""}
            </button>
          </div>

          <div className="bp-inbox__list">
            {status === "loading" &&
              Array.from({ length: 3 }).map((_, i) => (
                <div className="bp-note" key={i}>
                  <Skeleton width="70%" height={12} />
                  <Skeleton width="45%" height={10} style={{ marginTop: 8 }} />
                </div>
              ))}

            {status === "ready" && list.length === 0 && (
              <div className="bp-empty">
                <p className="bp-empty__title">
                  {tab === "inbox" ? "No briefs received" : "No briefs sent"}
                </p>
                <p className="bp-empty__desc">
                  {tab === "inbox"
                    ? "Briefs teammates send you on this board will appear here."
                    : "Briefs you send will be saved here."}
                </p>
              </div>
            )}

            {status === "ready" &&
              list.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`bp-note ${selected && selected.id === b.id ? "is-active" : ""}`}
                  onClick={() => onSelect(b.id)}
                >
                  <span className="bp-note__title">{briefTitle(b)}</span>
                  <span className="bp-note__meta">
                    <span className="bp-note__time">{timeAgo(b.sentAt)}</span>
                    <span className="bp-note__by">
                      {tab === "inbox"
                        ? `Sent by: ${b.sender?.fullName || "Someone"}`
                        : `To: ${b.recipients.map((r) => r.fullName.split(" ")[0]).join(", ")}`}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        </aside>

        {/* Right — the brief itself */}
        <div className="bp-inbox__main">
          {!selected ? (
            <div className="bp-empty" style={{ margin: "auto" }}>
              <p className="bp-empty__title">Nothing selected</p>
              <p className="bp-empty__desc">
                Pick a brief on the left to read it.
              </p>
            </div>
          ) : (
            <>
              <div className="bp-brief-head">
                <div>
                  <h2 className="bp-brief-title">{briefTitle(selected)}</h2>
                  <p className="bp-brief-sub">
                    {new Date(selected.sentAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {" · "}
                    {tab === "inbox"
                      ? `Sent by: ${selected.sender?.fullName || "Someone"}`
                      : `To ${selected.recipients.length} ${selected.recipients.length === 1 ? "member" : "members"}`}
                    {selected.editedAt ? " · edited" : ""}
                  </p>
                </div>
                {tab === "sent" && (
                  <div className="bp-brief-actions">
                    <Button variant="ghost" onClick={() => onOpen(selected)}>
                      Edit
                    </Button>
                    <Button
                      variant="icon-danger"
                      icon={<Icon.trash />}
                      aria-label="Remove from history"
                      title="Remove"
                      onClick={() => onDelete(selected.id)}
                    />
                  </div>
                )}
              </div>

              <div className="bp-brief-body">
                {body.status === "loading" && (
                  <>
                    <Skeleton width="90%" height={12} />
                    <Skeleton
                      width="75%"
                      height={12}
                      style={{ marginTop: 10 }}
                    />
                    <Skeleton
                      width="82%"
                      height={12}
                      style={{ marginTop: 10 }}
                    />
                  </>
                )}
                {body.status === "error" && (
                  <p style={{ color: "#F2A18F" }}>Couldn’t load this brief.</p>
                )}
                {body.status === "ready" && (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: renderMarkdown(body.text),
                    }}
                  />
                )}
              </div>

            
            </>
          )}
        </div>
      </div>

      <footer className="bp-footer">
        <span className="bp-status" />
        <Button variant="secondary" onClick={onBack}>
          Back to draft
        </Button>
      </footer>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Orchestrator
   ══════════════════════════════════════════════════════════════════════════ */

const SUBTITLES = {
  card: "Draft an update for this card",
  board: "Draft this cycle's board update",
  list: "Draft an update for this list",
};

export default function BoardbriefPanel() {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState({ message: "", kind: "idle" });
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [sent, setSent] = useState(null); // { recipients, actionId, usernames, text } after send
  const [view, setView] = useState(initialView === "inbox" ? "inbox" : "draft"); // draft | inbox
  const [tab, setTab] = useState("inbox"); // inbox | sent
  const [briefs, setBriefs] = useState([]);
  const [briefsStatus, setBriefsStatus] = useState("loading");
  const [me, setMe] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [unread, setUnread] = useState(0);
  const textareaRef = useRef(null);

  // Board-shared briefs + who I am. This is what lets a recipient see a brief
  // another member sent them on this board.
  const refreshBriefs = useCallback(async () => {
    setBriefsStatus("loading");
    try {
      const [list, whoami, readAt] = await Promise.all([
        loadBriefs(),
        currentMember(),
        getReadAt(),
      ]);
      setBriefs(list);
      setMe(whoami);
      setUnread(
        inboxFor(list, whoami).filter((b) => (b.sentAt || 0) > readAt).length,
      );
      setBriefsStatus("ready");
    } catch {
      setBriefs([]);
      setBriefsStatus("ready");
    }
  }, []);
  useEffect(() => {
    refreshBriefs();
  }, [refreshBriefs]);

  const inbox = me ? inboxFor(briefs, me) : [];
  const sentByMe = me ? briefs.filter((b) => b.sender?.id === me.id) : [];

  // Board insights are fetched here (lifted) so the Insert button can live in
  // the Draft canvas header while the cards render in the insights section.
  const [insights, setInsights] = useState(null);
  const [insightsStatus, setInsightsStatus] = useState("loading"); // loading | ready | error
  const loadInsights = useCallback(() => {
    setInsightsStatus("loading");
    fetchStructuredInsights()
      .then((d) => {
        setInsights(d);
        setInsightsStatus("ready");
      })
      .catch(() => setInsightsStatus("error"));
  }, []);
  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const subtitle =
    listId && mode !== "board"
      ? SUBTITLES.list
      : SUBTITLES[mode] || SUBTITLES.list;
  const setOk = (message) => setStatus({ message, kind: "ok" });
  const setErr = (message) => setStatus({ message, kind: "error" });
  const setInfo = (message) => setStatus({ message, kind: "info" });

  useEffect(() => {
    let alive = true;
    loadDraft().then((saved) => {
      if (alive && saved) setText(saved);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleInsert = (markdown) => {
    const ta = textareaRef.current;
    if (!ta) {
      setText((p) => p + markdown);
    } else {
      const s = ta.selectionStart ?? ta.value.length;
      const e = ta.selectionEnd ?? ta.value.length;
      setText(ta.value.slice(0, s) + markdown + ta.value.slice(e));
      requestAnimationFrame(() => {
        const caret = s + markdown.length;
        ta.focus();
        ta.setSelectionRange(caret, caret);
      });
    }
    setOk("Inserted board insights.");
  };

  const handleInsertInsights = () => {
    if (insights) handleInsert(insightsToMarkdown(insights));
  };
  const canInsert =
    insightsStatus === "ready" && insights && insights.total > 0;

  const handleSave = async () => {
    setSaving(true);
    setInfo("Saving draft…");
    try {
      const where = await saveDraft(text);
      setOk(
        where === "local" ? "Saved locally (preview mode)." : "Draft saved.",
      );
    } catch (err) {
      setErr("Couldn't save draft: " + (err?.message || "unknown error"));
    } finally {
      setSaving(false);
    }
  };

  const handleSend = () => {
    if (!text.trim()) {
      setErr("Write a draft before sending.");
      return;
    }
    setPicking(true);
  };

  const handleConfirmSend = async (recipients) => {
    const usernames = recipients.map((r) => r.username).filter(Boolean);
    setSending(true);
    setInfo("Sending brief…");
    try {
      // Optional title: if the user left it blank, derive one from the first
      // meaningful line of the body so the brief is never "Untitled".
      const finalTitle =
        title.trim() ||
        (text || "")
          .split("\n")
          .map((l) => l.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim())
          .find(Boolean) ||
        "Board brief";

      const res = await sendSummaryToMembers(text, usernames, finalTitle);
const entry = {
  id: String(res.id || Date.now()),
  actionId: res.id,
  text,
  title: finalTitle,
  sender: me,
  recipients,
  usernames,
  sentAt: Date.now(),
  editedAt: null,
};
      setBriefs(await addBrief(entry));
      setSent(entry);
      setPicking(false);
      setStatus({ message: "", kind: "idle" });
    } catch (err) {
      setErr("Couldn't send: " + (err?.message || "unknown error"));
    } finally {
      setSending(false);
    }
  };

  const handleSaveSent = async (editedText) => {
    await updateSentBrief(sent.actionId, editedText, sent.usernames, sent.title);
    setBriefs(await updateBrief(sent.id, editedText, sent.title));
    setSent((prev) => ({ ...prev, text: editedText, editedAt: Date.now() }));
  };

  const handleNewBrief = async () => {
    setSent(null);
    setTitle("");
    setView("draft");
    setText("");
    try {
      await saveDraft("");
    } catch {
      /* ignore */
    }
    setStatus({ message: "", kind: "idle" });
  };

  const handleOpenInbox = () => {
    setSent(null);
    setView("inbox");
  };

  // Mark received briefs as read once, as soon as the Power-Up is open and we
  // know what's in the inbox — regardless of which view is showing.
  //
  // Runs AT MOST ONCE. It must not depend on `briefs` (a new array identity on
  // every render) or it re-fires in a loop, firing concurrent t.set() writes
  // that Trello rejects with HTTP 409 — the read marker is then never saved and
  // the notification can never clear.
  const markedRef = useRef(false);
  useEffect(() => {
    if (markedRef.current) return;
    if (briefsStatus !== "ready" || !me) return;
    if (inboxFor(briefs, me).length === 0) return;

    markedRef.current = true;
    markInboxRead()
      .then(() => setUnread(0))
      .catch((err) => {
        markedRef.current = false; // allow a retry on genuine failure
        console.error("BoardBrief: couldn't save read marker", err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefsStatus, me]);

  const handleBackToDraft = () => {
    setSent(null);
    setView("draft");
  };
  // Stored briefs are pointers — pull the body from the Trello comment before
  // handing it to the editor.
  const handleOpenEntry = async (entry) => {
    setView("draft");
    setSent({ ...entry, text: entry.preview || "" });
    setTitle(entry.title || "");
    try {
      const full = await fetchBriefText(entry.actionId);
      if (full)
        setSent((prev) =>
          prev && prev.id === entry.id ? { ...prev, text: full } : prev,
        );
    } catch {
      /* keep the preview as a fallback */
    }
  };
  const handleDeleteEntry = async (id) => {
    setBriefs(await deleteBrief(id));
    setSelectedId(null);
  };

  const handleClear = async () => {
    setText("");
    try {
      await saveDraft("");
    } catch {
      /* ignore */
    }
    setInfo("Draft deleted.");
  };

  const showStatusIcon = status.kind === "ok" || status.kind === "error";

  return (
    <div className="bp-panel">
      <header className="bp-header">
        <div className="bp-brand">
          <span className="bp-brand__mark">
            <Icon.brief />
          </span>
          <div className="bp-brand__text">
            <h1>Board Brief</h1>
            <p>{subtitle}</p>
          </div>
        </div>
        <div className="bp-header__actions">
          {view !== "inbox" && (
            <Button
              variant="ghost"
              icon={<Icon.history />}
              onClick={handleOpenInbox}
              className="bp-bell"
            >
              Briefs
              {unread > 0 && <span className="bp-bell__dot">{unread}</span>}
            </Button>
          )}
          <Badge variant={t ? "ok" : "neutral"} dot>
            {t ? "Connected" : "Preview"}
          </Badge>
        </div>
      </header>

      {view === "inbox" ? (
        <InboxView
          briefs={inbox}
          sentBriefs={sentByMe}
          status={briefsStatus}
          tab={tab}
          onTab={(x) => {
            setTab(x);
            setSelectedId(null);
          }}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onOpen={handleOpenEntry}
          onDelete={handleDeleteEntry}
          onBack={handleBackToDraft}
        />
      ) : sent ? (
        <SentReview
          recipients={sent.recipients}
          initialText={sent.text}
          onSave={handleSaveSent}
          onNewBrief={handleNewBrief}
        />
      ) : (
        <>
          <div className="bp-panel__body">
            <BoardInsights
              status={insightsStatus}
              data={insights}
              onRetry={loadInsights}
            />
            <MarkdownCanvas
              title={title}
              onTitleChange={setTitle}
              value={text}
              onChange={setText}
              textareaRef={textareaRef}
              onInsert={handleInsertInsights}
              canInsert={canInsert}
              onClear={handleClear}
              hasDraft={text.trim().length > 0}
            />
          </div>

          <footer className="bp-footer">
            <span
              className={`bp-status bp-status--${status.kind || "idle"}`}
              role="status"
              aria-live="polite"
            >
              {showStatusIcon &&
                (status.kind === "ok" ? <Icon.check /> : <Icon.alert />)}
              {status.message}
            </span>
            <Button variant="secondary" loading={saving} onClick={handleSave}>
              Save as draft
            </Button>
            <Button
              variant="primary"
              loading={sending}
              icon={<Icon.send />}
              onClick={handleSend}
            >
              Send to board
            </Button>
          </footer>
        </>
      )}

      {picking && (
        <MemberPicker
          onClose={() => setPicking(false)}
          onSend={handleConfirmSend}
          sending={sending}
          atLimit={briefs.length >= BRIEF_LIMIT}
        />
      )}
    </div>
  );
}