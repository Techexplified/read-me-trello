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

export async function saveDraft(text) {
  if (!t) return "local";
  await t.set("member", "private", draftKey(), text);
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
export async function sendSummaryToMembers(text, usernames) {
  if (!t) return { id: "preview", cardId: null, preview: true };
  const cardId = await resolveTargetCardId();
  if (!cardId) throw new Error("No card available to post to");
  const res = await postComment(cardId, buildBriefBody(text, usernames));
  return { id: res.id, cardId, preview: false };
}

function buildBriefBody(text, usernames) {
  const mentions = (usernames || []).filter(Boolean).map((u) => "@" + u).join(" ");
  return mentions ? mentions + "\n\n" + text : text;
}

// Edit a brief that's already been sent (updates the Trello comment in place),
// keeping the same recipient mentions so they stay tagged.
export async function updateSentBrief(actionId, text, usernames) {
  if (!t || !actionId || actionId === "preview") return "preview";
  const token = getStoredToken();
  if (!token) throw new Error("Not authorized yet — sign in with Trello first");

  const url =
    "https://api.trello.com/1/actions/" + actionId + "/text" +
    "?value=" + encodeURIComponent(buildBriefBody(text, usernames)) +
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
const BRIEF_LIMIT = 50;
const LOCAL_BRIEFS_KEY = "boardbrief_briefs";

export async function loadBriefs() {
  if (!t) {
    try { return JSON.parse(localStorage.getItem(LOCAL_BRIEFS_KEY) || "[]"); }
    catch { return []; }
  }
  try {
    const list = await t.get("board", "shared", BRIEFS_KEY);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function writeBriefs(list) {
  const trimmed = list.slice(0, BRIEF_LIMIT);
  if (!t) {
    try { localStorage.setItem(LOCAL_BRIEFS_KEY, JSON.stringify(trimmed)); } catch { /* ignore */ }
    return trimmed;
  }
  await t.set("board", "shared", BRIEFS_KEY, trimmed);
  return trimmed;
}

export async function addBrief(entry) {
  const list = await loadBriefs();
  return writeBriefs([entry, ...list]);
}

export async function updateBrief(id, text) {
  const list = await loadBriefs();
  return writeBriefs(list.map((e) => (e.id === id ? { ...e, text, editedAt: Date.now() } : e)));
}

export async function deleteBrief(id) {
  const list = await loadBriefs();
  return writeBriefs(list.filter((e) => e.id !== id));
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
  await t.set("member", "private", READ_KEY, now);
  return now;
}