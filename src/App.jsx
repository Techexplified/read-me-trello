import { useEffect } from "react";

function App() {
  useEffect(() => {
    const TrelloPowerUp = window.TrelloPowerUp;

    TrelloPowerUp.initialize({
      "board-buttons": function (t) {
        return [
          {
            text: "Read Me",

            callback: function (t) {
              return t.modal({
                title: "Board Read Me",
                url: "./index.html?view",
                height: 500,
              });
            },
          },
        ];
      },

      "show-settings": function (t) {
        return t.modal({
          title: "Read Me Configuration",
          url: "./index.html?edit",
          height: 600,
        });
      },

      // THIS RUNS WHEN BOARD LOADS
      "board-header-buttons": async function (t) {
        const content = await t.get("board", "shared", "readme");

        if (content) {
          t.modal({
            title: "Board Read Me",
            url: "./index.html?view",
            height: 500,
          });
        }

        return [];
      },
    });
  }, []);

  return null;
}

export default App;
