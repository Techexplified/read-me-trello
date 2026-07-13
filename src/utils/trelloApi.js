import { t, mode, listId, TRELLO_API_KEY } from "../trello";
import { getStoredToken } from "./auth";

const draftKey = () => "draft:" + (listId ? "list:" + listId : "board");

// Pull live counts from the board/list this Power-Up is attached to and return
// a markdown metrics block ready to drop into the draft.
export async function fetchBoardInsights() {
  if (!t) {
    return "### Board insights\n- Open cards: **12**\n- Cards with a due date: **4**\n\n";
  }

  const [board, list, cards] = await Promise.all([
    t.board("name"),
    t.list("all"),
    t.cards("all"),
  ]);

  const open = (cards || []).filter((c) => !c.closed);
  const due = open.filter((c) => !!c.due).length;

  return (
    "### Board insights — " + board.name + "\n" +
    "- List: **" + list.name + "**\n" +
    "- Open cards: **" + open.length + "**\n" +
    "- Cards with a due date: **" + due + "**\n\n"
  );
}

/* ── Serialized plugin-data writes ─────────────────────────────────────────
   Trello stores ALL of a member's plugin data for this Power-Up as ONE record.
   Every t.set() is therefore a read-modify-write of that same record — so two
   writes to *different keys* (e.g. the draft and the read marker) still collide
   if they overlap, and Trello answers HTTP 409 Conflict. The losing write is
   silently discarded.

   That's what kept the notification stuck: markInboxRead() raced saveDraft(),
   the read marker never persisted, and every brief stayed unread forever.

   Funnelling every write through one promise chain applies them one at a time.
   ────────────────────────────────────────────────────────────────────────── */
let writeQueue = Promise.resolve();

export function queuedSet(scope, visibility, key, value) {
  writeQueue = writeQueue
    .catch(() => {}) // a failed write must not poison the queue
    .then(() => t.set(scope, visibility, key, value));
  return writeQueue;
}

export async function saveDraft(text) {
  if (!t) return "local";
  await queuedSet("member", "private", draftKey(), text);
  return "trello";
}

export async function loadDraft() {
  if (!t) return null;
  try {
    return await t.get("member", "private", draftKey());
  } catch {
    return null;
  }
}

// board/list modes have no single "current card", so post to the first open
// card in scope; card mode posts to the open card itself.
async function resolveTargetCardId() {
  if (mode === "card") {
    const c = await t.card("id");
    return c.id;
  }
  const cards = await t.cards("id", "closed");
  const open = (cards || []).filter((c) => !c.closed);
  return open.length ? open[0].id : null;
}

async function postComment(cardId, text) {
  const token = getStoredToken();
  if (!token) throw new Error("Not authorized yet — sign in with Trello first");

  const url =
    "https://api.trello.com/1/cards/" + cardId + "/actions/comments" +
    "?text=" + encodeURIComponent(text) +
    "&token=" + encodeURIComponent(token) +
    "&key=" + encodeURIComponent(TRELLO_API_KEY);

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) throw new Error("Trello API returned " + res.status);
  return res.json();
}

export async function sendToBoard(text) {
  if (!t) return "preview";
  const cardId = await resolveTargetCardId();
  if (!cardId) throw new Error("No card available to post to");
  await postComment(cardId, text);
  return "sent";
}

const initialsFrom = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

// Sample members for standalone "preview" mode (opened outside Trello).
const SAMPLE_MEMBERS = [
  { id: "1", fullName: "Samruddhi Barahate", username: "samruddhi", initials: "SB" },
  { id: "2", fullName: "Alex Kim", username: "alexk", initials: "AK" },
  { id: "3", fullName: "Priya Nair", username: "priyan", initials: "PN" },
  { id: "4", fullName: "Jordan Lee", username: "jlee", initials: "JL" },
  { id: "5", fullName: "Chris Doyle", username: "cdoyle", initials: "CD" },
];

// All members of the board this Power-Up is attached to.
export async function fetchBoardMembers() {
  if (!t) return SAMPLE_MEMBERS;
  const res = await t.board("members");
  const list = (res && res.members) || [];
  return list.map((m) => ({
    id: m.id,
    fullName: m.fullName || m.username || "Member",
    username: m.username || "",
    initials: m.initials || initialsFrom(m.fullName || m.username || "M"),
  }));
}

// Post the summary as a card comment that @mentions the chosen members, so
// Trello notifies each of them. Returns the created comment's action id so the
// brief can be edited afterwards. usernames: array of Trello usernames.
export async function sendSummaryToMembers(text, usernames, title) {
  if (!t) return { id: "preview", cardId: null, preview: true };
  const cardId = await resolveTargetCardId();
  if (!cardId) throw new Error("No card available to post to");
  const res = await postComment(cardId, buildBriefBody(text, usernames, title));
  return { id: res.id, cardId, preview: false };
}

// The posted comment is: @mentions, then the user's title as an H2, then body.
function buildBriefBody(text, usernames, title) {
  const mentions = (usernames || []).filter(Boolean).map((u) => "@" + u).join(" ");
  const heading = title && title.trim() ? "## " + title.trim() : "";
  return [mentions, heading, text].filter(Boolean).join("\n\n");
}

// Edit a brief that's already been sent (updates the Trello comment in place),
// keeping the same recipient mentions so they stay tagged.
export async function updateSentBrief(actionId, text, usernames, title) {
  if (!t || !actionId || actionId === "preview") return "preview";
  const token = getStoredToken();
  if (!token) throw new Error("Not authorized yet — sign in with Trello first");

  const url =
    "https://api.trello.com/1/actions/" + actionId + "/text" +
    "?value=" + encodeURIComponent(buildBriefBody(text, usernames, title)) +
    "&token=" + encodeURIComponent(token) +
    "&key=" + encodeURIComponent(TRELLO_API_KEY);

  const res = await fetch(url, { method: "PUT" });
  if (!res.ok) throw new Error("Trello API returned " + res.status);
  return res.json();
}

/* ── Brief inbox — BOARD-SHARED storage ────────────────────────────────────
   Stored on the board (not per-member) so every member of this board can read
   it. That's what lets a recipient see a brief someone else sent them.

   Scope note: Trello plugin storage is per-board. A brief sent on this board
   is only visible on this board — recipients must be board members. Falls back
   to localStorage in standalone preview mode.
   ───────────────────────────────────────────────────────────────────────── */

const BRIEFS_KEY = "briefs";
const READ_KEY = "briefsReadAt";
// Trello caps each plugin-data entry at 8192 characters. We therefore store
// only a lightweight POINTER per brief — never the full text. The body already
// lives (unbounded) in the Trello card comment we post, so readers fetch it on
// demand via fetchBriefText(). Keeps each entry ~200 chars instead of thousands.
export const BRIEF_LIMIT = 15;
const PREVIEW_CHARS = 60;
const TITLE_CHARS = 70;
const MAX_PLUGINDATA = 8000; // headroom under Trello's 8192 limit
const LOCAL_BRIEFS_KEY = "boardbrief_briefs";

// Strip a brief to the smallest useful pointer. Keys are terse because every
// byte counts against Trello's 8192-char plugin-data cap; `id` doubles as the
// comment's actionId (they're the same value), so we don't store it twice.
function toPointer(entry) {
  return {
    i: entry.id,                                        // == actionId
    n: (entry.title || "").slice(0, TITLE_CHARS),       // user-chosen name
    p: (entry.text || "").replace(/[#*_`>\-]/g, "").trim().slice(0, PREVIEW_CHARS),
    s: entry.sender ? [entry.sender.id, entry.sender.fullName] : null,
    r: (entry.recipients || []).map((m) => [m.id, m.fullName, m.initials]),
    t: entry.sentAt,
    e: entry.editedAt || null,
  };
}

// Expand a stored pointer back into the shape the UI expects.
function fromPointer(p) {
  return {
    id: p.i,
    actionId: p.i,
    title: p.n || "",
    preview: p.p || "",
    sender: p.s ? { id: p.s[0], fullName: p.s[1] } : null,
    recipients: (p.r || []).map((m) => ({ id: m[0], fullName: m[1], initials: m[2] })),
    sentAt: p.t,
    editedAt: p.e || null,
  };
}

export async function loadBriefs() {
  if (!t) {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_BRIEFS_KEY) || "[]");
      return raw.map(fromPointer);
    } catch { return []; }
  }
  try {
    const list = await t.get("board", "shared", BRIEFS_KEY);
    return Array.isArray(list) ? list.map(fromPointer) : [];
  } catch {
    return [];
  }
}

// Takes UI-shaped briefs, persists compressed pointers, returns UI-shaped.
async function writeBriefs(list) {
  let packed = list.slice(0, BRIEF_LIMIT).map((b) => (b.i ? b : toPointer(b)));

  // Hard guard: drop the oldest until we're safely under Trello's 8192 cap, so a
  // long recipient list can never wedge the Power-Up into an unsavable state.
  while (packed.length > 1 && JSON.stringify(packed).length > MAX_PLUGINDATA) {
    packed = packed.slice(0, -1);
  }

  if (!t) {
    try { localStorage.setItem(LOCAL_BRIEFS_KEY, JSON.stringify(packed)); } catch { /* ignore */ }
    return packed.map(fromPointer);
  }
  await queuedSet("board", "shared", BRIEFS_KEY, packed);
  return packed.map(fromPointer);
}

export async function addBrief(entry) {
  const list = await loadBriefs();
  return writeBriefs([toPointer(entry), ...list.map(toPointer)]);
}

// The full brief body lives in the Trello comment, not in plugin storage.
// Fetch it on demand, stripping the leading @mentions line we prepend on send.
export async function fetchBriefText(actionId) {
  if (!t || !actionId || actionId === "preview") return null;
  const token = getStoredToken();
  if (!token) throw new Error("Not authorized yet — sign in with Trello first");

  const url =
    "https://api.trello.com/1/actions/" + actionId +
    "?fields=data" +
    "&token=" + encodeURIComponent(token) +
    "&key=" + encodeURIComponent(TRELLO_API_KEY);

  const res = await fetch(url);
  if (!res.ok) throw new Error("Trello API returned " + res.status);
  const json = await res.json();
  const raw = (json && json.data && json.data.text) || "";
  return raw.replace(/^(@\S+\s*)+\n+/, "");
}

// The text itself is updated in the Trello comment (updateSentBrief); here we
// only refresh the pointer's preview + editedAt stamp.
export async function updateBrief(id, text, title) {
  const list = await loadBriefs();
  const preview = (text || "").replace(/[#*_`>\-]/g, "").trim().slice(0, PREVIEW_CHARS);
  return writeBriefs(
    list.map((e) =>
      e.id === id
        ? toPointer({
            ...e,
            text: preview,
            title: title !== undefined ? title : e.title,
            editedAt: Date.now(),
          })
        : toPointer(e)
    )
  );
}

export async function deleteBrief(id) {
  const list = await loadBriefs();
  return writeBriefs(list.filter((e) => e.id !== id).map(toPointer));
}

// Who am I? Used to split "sent by me" from "received by me".
export async function currentMember() {
  if (!t) return { id: "1", username: "samruddhi", fullName: "Samruddhi Barahate" };
  const m = await t.member("id", "username", "fullName");
  return { id: m.id, username: m.username || "", fullName: m.fullName || m.username || "You" };
}

// Briefs addressed to me (I'm a recipient, and I'm not the sender).
export function inboxFor(briefs, me) {
  return (briefs || []).filter(
    (b) => b.sender?.id !== me.id && (b.recipients || []).some((r) => r.id === me.id)
  );
}

// "Unread" = received after the last time I opened the inbox. Read marker is
// per-member (private) — my read state shouldn't affect anyone else's.
export async function getReadAt() {
  if (!t) {
    const v = localStorage.getItem(LOCAL_BRIEFS_KEY + ":readAt");
    return v ? Number(v) : 0;
  }
  try {
    const v = await t.get("member", "private", READ_KEY);
    return typeof v === "number" ? v : 0;
  } catch {
    return 0;
  }
}

export async function markInboxRead() {
  const now = Date.now();
  if (!t) {
    try { localStorage.setItem(LOCAL_BRIEFS_KEY + ":readAt", String(now)); } catch { /* ignore */ }
    return now;
  }
  await queuedSet("member", "private", READ_KEY, now);
  return now;
}