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
                title: "Board Read Me",
                url: window.location.href + "?view",
                height: 400,
              });
            },
          },
        ];
      },

      "show-settings": function (t) {
        return t.popup({
          title: "Edit Read Me",
          url: window.location.href + "?edit",
          height: 500,
        });
      },
    });
  }, []);

  return <div>Loading Read Me....</div>;
}

export default App;
