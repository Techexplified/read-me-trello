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

      "board-header-buttons": async function (t) {
        const content = await t.get("board", "shared", "readme");
        if (!content) return [];

        return [
          {
            icon: {
              light:
                "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDFMOCA1IDQgMSAxIDMgMyAxMiA5IDggMTIgMTIgMTMgMTIiIGZpbGw9IiM3RjdBMEYiLz4KPC9zdmc+",
            }, // 📖 icon base64
            text: "Read Me",
            callback: (t) =>
              t.modal({
                title: "Board Read Me",
                url: "./index.html?view",
                height: 500,
              }),
          },
        ];
      },
    });
  }, []);

  return <div>Initializing Power-Up...</div>;
}

export default App;
