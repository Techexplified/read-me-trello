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
      "board-header-buttons": function (t) {
        return t.get("board", "shared", "readme").then((content) => {
          if (!content) return [];

          return [
            {
              text: "📖 Read Me",
              callback: (t) => {
                return t
                  .get("member", "private", "dismissedReadme", false)
                  .then((dismissed) => {
                    if (!dismissed) {
                      t.set("member", "private", "dismissedReadme", true);
                      return t.modal({
                        title: "Board Read Me",
                        url: "./index.html?view",
                        height: 500,
                      });
                    }
                  });
              },
            },
          ];
        });
      },
    });
  }, []);

  return <div>Initializing Power-Up...</div>;
}

export default App;
