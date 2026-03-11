import { useEffect } from "react";

function App() {
  useEffect(() => {
    window.TrelloPowerUp.initialize({
      "board-buttons": function (t) {
        // --- ENHANCED AUTO-SHOW LOGIC ---
        const autoShowLogic = async () => {
          const boardId = t.getContext().board;
          const sessionKey = `readme-autoshow-${boardId}`;

          // 1. Don't run if already shown this session
          if (sessionStorage.getItem(sessionKey)) return;

          try {
            const settings = await t.get("board", "shared", "settings");

            // Check if user has "Always" or "Pop-up when board loads" enabled
            if (!settings || settings.autoShow !== false) {
              // Attempt to open the modal
              await t.modal({
                title: "Read Me",
                url: "./index.html?view",
                height: 500,
              });

              // If successful, mark as shown
              sessionStorage.setItem(sessionKey, "true");
            }
          } catch (error) {
            // 2. If blocked by browser (User Activation error), retry in 1.5 seconds
            console.warn("Modal blocked or Trello not ready, retrying...");
            setTimeout(autoShowLogic, 1500);
          }
        };

        autoShowLogic();

        // Header Button Logic
        return [
          {
            text: "Read Me",
            callback: (t) =>
              t.modal({
                title: "Read Me",
                url: "./index.html?view", // Opens View directly as requested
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
