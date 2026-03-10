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
    });
  }, []);

  return <div>Initializing Power-Up...</div>;
}

export default App;
