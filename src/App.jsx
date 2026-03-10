import { useEffect } from "react";

function App() {
  useEffect(() => {
    const TrelloPowerUp = window.TrelloPowerUp;

    TrelloPowerUp.initialize({
      // HEADER BUTTON
      "board-buttons": function (t) {
        return [
          {
            text: "Read Me",

            callback: function (t) {
              return t.popup({
                title: "Read Me",
                url: "./index.html?menu",
                height: 180,
              });
            },
          },
        ];
      },

      // SETTINGS OPTION IN DROPDOWN
      "show-settings": function (t) {
        return t.modal({
          title: "Read Me Configuration",
          url: "./index.html?edit",
          height: 600,
        });
      },
    });

    // AUTO POPUP WHEN BOARD LOADS
    async function autoShowReadme() {
      const t = window.TrelloPowerUp.iframe();

      const content = await t.get("board", "shared", "readme");

      if (content) {
        t.modal({
          title: "Board Read Me",
          url: "./index.html?view",
          height: 500,
        });
      }
    }

    autoShowReadme();
  }, []);

  return <div>Initializing Read Me...</div>;
}

export default App;
