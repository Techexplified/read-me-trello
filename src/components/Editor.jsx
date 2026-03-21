import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const [autoShow, setAutoShow] = useState(true);
  const [trigger, setTrigger] = useState("always");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function loadData() {
      const saved = await t.get("board", "shared", "readme");
      const settings = await t.get("board", "shared", "settings");
      if (saved) setContent(saved);
      if (settings) {
        setAutoShow(settings.autoShow ?? true);
        setTrigger(settings.trigger ?? "always");
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    await t.set("board", "shared", "readme", content);
    await t.set("board", "shared", "updatedAt", Date.now());
    await t.set("board", "shared", "settings", {
      autoShow,
      trigger,
    });
    // Go back to the View screen after saving
    window.location.search = "?view";
  };

  return (
    <div style={{ padding: 20 }}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{
          width: "100%",
          height: "300px",
          background: "#1d2125",
          color: "white",
        }}
      />

      <div style={{ marginTop: 20 }}>
        <label>
          <input
            type="checkbox"
            checked={autoShow}
            onChange={(e) => setAutoShow(e.target.checked)}
          />{" "}
          Pop-up Read Me when board loads
        </label>

        {autoShow && (
          <div style={{ marginLeft: 20, marginTop: 10 }}>
            {[
              { label: "Always", value: "always" },
              { label: "Only to non-members", value: "non-members" },
              { label: "On user's first visit", value: "first" },
              { label: "Whenever Read Me is updated", value: "updated" },
            ].map((opt) => (
              <label
                key={opt.value}
                style={{ display: "block", margin: "5px 0" }}
              >
                <input
                  type="radio"
                  checked={trigger === opt.value}
                  onChange={() => setTrigger(opt.value)}
                />{" "}
                {opt.label}
              </label>
            ))}
          </div>
        )}
      </div>

      <button onClick={handleSave} style={{ marginTop: 20 }}>
        Save
      </button>
    </div>
  );
}
