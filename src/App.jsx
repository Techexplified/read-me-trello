import { useEffect } from "react";

function App() {
  useEffect(() => {
    window.TrelloPowerUp.initialize({
      "board-buttons": async function (t) {
        const settings = await t.get("board", "shared", "settings");
        const boardId = t.getContext().board;
        const sessionKey = `readme-autoshow-${boardId}`;

        // --- AUTO-SHOW EVALUATION ---
        if (!sessionStorage.getItem(sessionKey) && settings?.autoShow) {
          let shouldShow = false;

          switch (settings.showType) {
            case "always":
              shouldShow = true;
              break;

            case "non-members": {
              // Braces added here
              const context = t.getContext();
              // Only show to users who are 'observers' or not logged in as full members
              shouldShow = context.permissions?.board === "observer";
              break;
            }

            case "first-visit": {
              // Braces added here
              const hasSeen = await t.get("member", "private", "hasSeenReadme");
              if (!hasSeen) {
                await t.set("member", "private", "hasSeenReadme", true);
                shouldShow = true;
              }
              break;
            }

            case "updated": {
              // Braces added here
              const lastSeenTime = await t.get(
                "member",
                "private",
                "lastSeenUpdateTime",
              );
              // Compare the user's last seen time with the board's last updated time
              if (!lastSeenTime || lastSeenTime < settings.lastUpdated) {
                await t.set(
                  "member",
                  "private",
                  "lastSeenUpdateTime",
                  Date.now(),
                );
                shouldShow = true;
              }
              break;
            }

            default:
              shouldShow = true;
          }

          if (shouldShow) {
            t.modal({
              title: "Read Me",
              url: "./index.html?view",
              height: 500,
            });
            sessionStorage.setItem(sessionKey, "true");
          }
        }

        // --- BUTTON VISIBILITY LOGIC ---
        // Only return the button if 'Show "Read Me" button' is checked
        if (settings?.showButton === false) return [];

        return [
          {
            text: "Read Me",
            callback: (t) =>
              t.modal({
                title: "Read Me",
                url: "./index.html?view",
                height: 500,
              }),
          },
        ];
      },
      "show-settings": (t) =>
        t.modal({
          title: "Read Me Configuration",
          url: "./index.html?edit",
          height: 600,
        }),
    });
  }, []);

  return null;
}

export default App;
