import { useEffect } from "react";

function App() {
  async function autoShowReadme() {
    try {
      const t = window.TrelloPowerUp.iframe();

      const content = await t.get("board", "shared", "readme");

      const seen = await t.get("member", "private", "seenReadme");

      if (content && !seen) {
        await t.modal({
          title: "Board Read Me",
          url: "./index.html?view",
          height: 500,
        });

        await t.set("member", "private", "seenReadme", true);
      }
    } catch (err) {
      console.log("Auto modal blocked:", err);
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

    // run auto-show after Trello finishes initialization
    setTimeout(autoShowReadme, 800);
  }, []);

  return (
    <div style={{ padding: 20, color: "#9ca3af", fontSize: 12 }}>
      Read Me Power-Up Active
    </div>
  );
}

export default App;
