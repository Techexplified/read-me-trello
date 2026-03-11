import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const [autoShow, setAutoShow] = useState(true);
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function loadData() {
      const saved = await t.get("board", "shared", "readme");
      const settings = await t.get("board", "shared", "settings");
      if (saved) setContent(saved);
      if (settings) setAutoShow(settings.autoShow);
    }
    loadData();
  }, []);

  const handleSave = async () => {
    await t.set("board", "shared", "readme", content);
    await t.set("board", "shared", "settings", { autoShow });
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
      </div>

      <button onClick={handleSave} style={{ marginTop: 20 }}>
        Save
      </button>
    </div>
  );
}
