import { BASE_URL, TRELLO_API_KEY } from "../trello";

const TOKEN_KEY = "boardbrief_trello_token";

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const storeToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch { /* ignore */ }
};

export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore */ }
};

function authorizeUrl() {
  return (
    "https://trello.com/1/authorize" +
    "?expiration=never" +
    "&name=" + encodeURIComponent("BoardBrief") +
    "&scope=" + encodeURIComponent("read,write") +
    "&response_type=token" +
    "&key=" + encodeURIComponent(TRELLO_API_KEY) +
    "&return_url=" + encodeURIComponent(BASE_URL + "/auth.html") +
    "&callback_method=fragment"
  );
}

// Opens the Trello authorize page in a real popup (it can't be framed) and
// resolves once auth.html captures the token from the redirect fragment and
// postMessages it back. Rejects if the popup is blocked or closed early.
export function authorizeWithTrello() {
  return new Promise((resolve, reject) => {
    const popup = window.open(
      authorizeUrl(),
      "boardbrief-auth",
      "width=520,height=680,menubar=no,toolbar=no,status=no"
    );

    if (!popup) {
      reject(new Error("Popup blocked — allow popups for Trello, then try again."));
      return;
    }

    let settled = false;

    const onMessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!data || !data.token) return;

      settled = true;
      window.removeEventListener("message", onMessage);
      clearInterval(watchClosed);
      storeToken(data.token);
      resolve(data.token);
    };
    window.addEventListener("message", onMessage);

    // Stop waiting if the user closes the popup without finishing.
    const watchClosed = setInterval(() => {
      if (popup.closed && !settled) {
        clearInterval(watchClosed);
        window.removeEventListener("message", onMessage);
        reject(new Error("Authorization was cancelled."));
      }
    }, 500);
  });
}
