import { useEffect, useState } from "react";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function load() {
      const data = await t.get("board", "shared", "readme");

      if (data) {
        setContent(data);
      }
    }

    load();
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h2>Board Read Me</h2>

      <div
        style={{
          whiteSpace: "pre-wrap",
          background: "#1f1f1f",
          padding: "12px",
          borderRadius: "6px",
          marginTop: "10px",
        }}
      >
        {content || "No Read Me configured yet."}
      </div>
    </div>
  );
}
