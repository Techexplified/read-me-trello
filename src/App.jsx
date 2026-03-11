import { useEffect } from "react";

function App() {
  useEffect(() => {
    window.TrelloPowerUp.initialize({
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
      // We use this capability to trigger the "On Load" logic
      "board-header-buttons": function (t) {
        // We use t.get directly here because Trello provides 't' to this function
        return t
          .get("board", "shared", "readme")
          .then(async (content) => {
            const seen = await t.get("member", "private", "seenReadme");

            // Check session storage to prevent a loop
            // (The connector runs every time a button is rendered)
            const sessionKey = `readme-shown-${t.getContext().board}`;
            if (content && !seen && !sessionStorage.getItem(sessionKey)) {
              sessionStorage.setItem(sessionKey, "true");

              // We launch the modal from here
              t.modal({
                title: "Board Read Me",
                url: "./index.html?view",
                height: 500,
              });
            }
            return []; // Return empty array so no extra button appears in header
          })
          .catch(() => []);
      },
    });
  }, []);

  return null;
}

export default App;
