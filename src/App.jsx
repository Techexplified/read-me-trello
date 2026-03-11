import { useEffect } from "react";

function App() {
  useEffect(() => {
    // 1. Initialize first - this tells Trello what your Power-Up can do
    const tInstance = window.TrelloPowerUp.initialize({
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
      // Adding a dummy card-button implementation to stop the console error
      "card-buttons": function (t, options) {
        return [];
      },
    });

    // 2. The Auto-Show Logic
    // We wait for the 'tInstance' to be ready.
    // Trello requires a 'render' or a small delay to ensure the handshake is complete.
    async function checkAutoShow() {
      try {
        // We use the instance from initialize
        const t = window.TrelloPowerUp.iframe();

        // Check session storage so it doesn't pop up every single time you click a button
        const sessionKey = `readme-shown-${t.getContext().board}`;
        if (sessionStorage.getItem(sessionKey)) return;

        const [content, seen] = await Promise.all([
          t.get("board", "shared", "readme"),
          t.get("member", "private", "seenReadme"),
        ]);

        if (content && !seen) {
          await t.modal({
            title: "Board Read Me",
            url: "./index.html?view",
            height: 500,
          });
          sessionStorage.setItem(sessionKey, "true");
        }
      } catch (err) {
        // If it fails because of initialization, we try again in 500ms
        console.log("Retrying initialization...");
        setTimeout(checkAutoShow, 500);
      }
    }

    checkAutoShow();
  }, []);

  return (
    <div style={{ padding: 20, color: "#9ca3af", fontSize: "12px" }}>
      Read Me Power-Up Active
    </div>
  );
}

export default App;
