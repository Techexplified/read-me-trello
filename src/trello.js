// Trello Power-Up iframe context.
//
// power-up.min.js (loaded in index.html) defines window.TrelloPowerUp.
// TrelloPowerUp.iframe() only resolves when this page was reached through
// t.modal() / t.signUrl() / t.card() from connector.html, so the token
// handshake lines up. Opened directly in a browser tab it throws — we swallow
// that and return null, which puts the app in standalone "preview" mode so the
// UI still renders for design review.
export const t = (() => {
  try {
    return window.TrelloPowerUp?.iframe?.() ?? null;
  } catch {
    return null;
  }
})();

// This page is served from the deployed origin (same one auth.html lives on),
// so location.origin is the correct base for the OAuth return URL.
export const BASE_URL = window.location.origin;

// Which surface opened us: board button, list action, card back, etc.
const params = new URLSearchParams(window.location.search);
export const mode = params.get("mode") || params.get("view") || "list";
export const listId = params.get("listId");
// connector.html appends &view=inbox when there are unread briefs, so the
// Power-Up opens straight into the recipient's inbox.
export const initialView = params.get("view") === "inbox" ? "inbox" : null;

// Public Power-Up API key (an identifier, not a secret — the member token is
// the real credential). Must match KEY in connector.html.
export const TRELLO_API_KEY =
  import.meta.env.VITE_TRELLO_API_KEY || "58d052c2fe19951ee8b712f1cc0efef4";

// Report our rendered height so Trello can fit the iframe to the content.
// Trello does not auto-fit — the Power-Up must call sizeTo() explicitly.
export function reportSize(el) {
  if (!t) return;
  t.sizeTo(el || document.body).catch(() => {});
}