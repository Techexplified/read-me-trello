import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState(false);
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

    t.closeModal();
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ marginBottom: 10 }}>
        <button onClick={() => setPreview(false)}>Edit</button>
        <button onClick={() => setPreview(true)}>Preview</button>
      </div>

      {!preview && (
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
      )}

      {preview && (
        <div
          style={{
            background: "#1f1f1f",
            padding: "10px",
            marginTop: "10px",
          }}
        >
          {content}
        </div>
      )}

      <br />

      <button onClick={handleSave}>Save</button>
    </div>
  );

  // return (
  //   <div style={{ padding: 20 }}>
  //     <textarea
  //       value={content}
  //       onChange={(e) => setContent(e.target.value)}
  //       rows={12}
  //       style={{
  //         width: "100%",
  //         background: "#1f1f1f",
  //         color: "white",
  //         border: "1px solid #444",
  //         padding: "10px",
  //       }}
  //     />

  //     <br />
  //     <br />

  //     <button onClick={handleSave}>Save</button>
  //   </div>
  // );
}
