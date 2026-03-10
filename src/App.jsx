import { useEffect } from "react";

function App() {
  async function autoShowReadme() {
    const t = window.TrelloPowerUp.iframe();

    try {
      const content = await t.get("board", "shared", "readme");

      if (content) {
        await t.modal({
          title: "Board Read Me",
          url: "./index.html?view",
          height: 500,
        });
      }
    } catch (err) {
      // ignore errors if iframe context not ready
      console.log("Auto popup skipped:", err);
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
    });

    // AUTO OPEN MODAL WHEN BOARD LOADS
    autoShowReadme();
  }, []);

  return <div>Initializing Power-Up...</div>;
}

export default App;
