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
              return t.popup({
                title: "Read Me",
                url: "./index.html?menu",
                height: 200,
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

      // SAFE BOARD LOAD TRIGGER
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

  return <div>Initializing Power-Up...</div>;
}

export default App;
