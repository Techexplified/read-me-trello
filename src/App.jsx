import { useEffect } from "react";

function App() {
  useEffect(() => {
    const TrelloPowerUp = window.TrelloPowerUp;

    TrelloPowerUp.initialize({
      "board-buttons": function (t, opts) {
        return [
          {
            text: "Read Me",
            callback: function (t) {
              return t.popup({
                title: "Read Me",
                url: window.location.href,
                height: 200,
              });
            },
          },
        ];
      },
    });
  }, []);

  return <div>Read Me Trello Power-Up</div>;
}

export default App;
