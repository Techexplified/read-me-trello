import { useEffect } from "react";

function App() {
  useEffect(() => {
    window.TrelloPowerUp.initialize({
      "board-buttons": function (t) {
        // --- AUTO-SHOW LOGIC ---
        const sessionKey = `readme-autoshow-${t.getContext().board}`;

        if (!sessionStorage.getItem(sessionKey)) {
          t.get("board", "shared", "settings").then((settings) => {
            // Default to showing if no settings exist, or check if 'Always' is set
            if (!settings || settings.autoShow !== false) {
              t.modal({
                title: "Read Me",
                url: "./index.html?view",
                height: 500,
              });
              sessionStorage.setItem(sessionKey, "true");
            }
          });
        }

        // --- HEADER BUTTON LOGIC ---
        return [
          {
            text: "Read Me",
            callback: (t) =>
              t.modal({
                title: "Read Me",
                url: "./index.html?view", // Opens VIEW directly, not MENU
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
