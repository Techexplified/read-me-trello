import { useEffect } from "react";

function App() {
  async function autoShowReadme(t) {
    const content = await t.get("board", "shared", "readme");

    if (content) {
      return t.modal({
        title: "Board Read Me",
        url: "./index.html?view",
        height: 500,
      });
    }
  }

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

      // THIS RUNS WHEN THE BOARD LOADS
      "board-header-buttons": function (t) {
        autoShowReadme(t);

        return [];
      },
    });
  }, []);

  return <div>Initializing Power-Up...</div>;
}

export default App;
