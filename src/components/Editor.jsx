import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function loadReadme() {
      const saved = await t.get("board", "shared", "readme");

      if (saved) {
        setContent(saved);
      }
    }

    loadReadme();
  }, []);

  const handleSave = async () => {
    await t.set("board", "shared", "readme", content);

    alert("Read Me saved!");
  };

  return (
    <div style={{ padding: 20 }}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={12}
        style={{
          width: "100%",
          background: "#1f1f1f",
          color: "white",
          border: "1px solid #444",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <button onClick={handleSave}>Save</button>
    </div>
  );
}
