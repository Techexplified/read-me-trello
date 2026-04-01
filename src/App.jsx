import { useEffect } from "react";

let hasAutoShown = false;

function App() {
  useEffect(() => {
    window.TrelloPowerUp.initialize({
      "board-buttons": function (t) {
        // ✅ RUN ONLY ONCE
        if (!hasAutoShown) {
          hasAutoShown = true;

          t.get("board", "shared", "settings").then(async (settings) => {
            const config = {
              autoShow: true,
              trigger: "always",
              ...settings,
            };

            if (!config.autoShow) return;

            const member = await t.member();
            const isMember = member.memberType === "normal";

            const seen = await t.get("member", "private", "seenReadme");
            const lastUpdated = await t.get("board", "shared", "updatedAt");
            const lastSeen = await t.get("member", "private", "lastSeenAt");

            let shouldShow = false;

            // GLOBAL OVERRIDE (IMPORTANT)
            if (seen === true) {
              shouldShow = false;
            } else {
              switch (config.trigger) {
                case "always":
                  shouldShow = true;
                  break;

                case "first":
                  shouldShow = !seen;
                  break;

                case "non-members":
                  shouldShow = !isMember;
                  break;

                case "updated":
                  shouldShow = !lastSeen || lastSeen < lastUpdated;
                  break;

                default:
                  shouldShow = true;
              }
            }

            if (shouldShow) {
              await t.modal({
                title: "Read Me",
                url: "./index.html?view",
                height: 500,
              });

              await t.set("member", "private", "seenReadme", true);
              await t.set("member", "private", "lastSeenAt", Date.now());
            }
          });
        }

        return [
          {
            icon: {
              dark: "https://read-me-trello.vercel.app/read1.svg",
              light: "https://read-me-trello.vercel.app/read2.svg",
            },
            text: "Read Me",
            callback: (t) =>
              t.modal({
                title: "Read Me",
                url: "./index.html?view",
                height: 500,
              }),
          },
        ];
      },

      "show-settings": (t) =>
        t.modal({
          title: "Read Me Configuration",
          url: "./index.html?edit",
          height: 600,
        }),
    });
  }, []);

  return null;
}

export default App;
