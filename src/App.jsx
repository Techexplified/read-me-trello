import { useEffect } from "react";

function App() {
  // useEffect(() => {
  //   const TrelloPowerUp = window.TrelloPowerUp;

  //   TrelloPowerUp.initialize({
  //     "board-buttons": function (t) {
  //       return [
  //         {
  //           text: "Read Me",

  //           callback: function (t) {
  //             return t.popup({
  //               title: "Read Me",
  //               url: "./index.html?menu",
  //               height: 200,
  //             });
  //           },
  //         },
  //       ];
  //     },

  //     "show-settings": function (t) {
  //       return t.modal({
  //         title: "Read Me Configuration",
  //         url: "./index.html?edit",
  //         height: 600,
  //       });
  //     },
  //   });
  // }, []);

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

    // AUTO POPUP WHEN BOARD LOADS
    const t = window.TrelloPowerUp.iframe();

    async function showReadme() {
      const data = await t.get("board", "shared", "readme");

      const seen = await t.get("member", "private", "seenReadme");

      if (data && !seen) {
        t.modal({
          title: "Board Read Me",
          url: "./index.html?view",
          height: 500,
        });

        await t.set("member", "private", "seenReadme", true);
      }
    }

    showReadme();
  }, []);
  return <div>Initializing Power-Up...</div>;
}

export default App;
