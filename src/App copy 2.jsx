import { useEffect } from "react";

function App() {
  useEffect(() => {
    const t = window.TrelloPowerUp.initialize({
      "board-buttons": function (t) {
        return [
          {
            text: "Read Me",
            callback: (t) =>
              t.popup({
                title: "Read Me",
                url: "./index.html?menu",
                height: 200,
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

    // --- ENHANCED AUTO-SHOW LOGIC ---
    async function checkAndShowReadme() {
      // 1. Check if we already showed it during this browser session
      const hasSeenThisSession = sessionStorage.getItem("readme-shown-session");
      if (hasSeenThisSession) return;

      // 2. Get the content and the "permanently seen" status
      const [content, isSeenMember] = await Promise.all([
        t.get("board", "shared", "readme"),
        t.get("member", "private", "seenReadme"),
      ]);

      // 3. Logic: Show if content exists AND user hasn't seen it (or you can remove !isSeenMember to show always)
      if (content && !isSeenMember) {
        try {
          await t.modal({
            title: "Board Read Me",
            url: "./index.html?view",
            height: 500,
          });
          // Mark as shown so it doesn't pop again until they refresh or you want it to
          sessionStorage.setItem("readme-shown-session", "true");
        } catch (e) {
          console.warn(
            "Trello blocked the automatic modal. This usually happens if the user hasn't interacted with the board yet.",
          );
        }
      }
    }

    // Run the check after a tiny delay to ensure Trello UI is ready
    setTimeout(checkAndShowReadme, 500);
  }, []);

  return (
    <div style={{ color: "#888", padding: 20 }}>Read Me Power-Up Active</div>
  );
}

export default App;
