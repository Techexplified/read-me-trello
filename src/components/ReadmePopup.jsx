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
      <h3>Board Read Me</h3>

      <div
        style={{
          whiteSpace: "pre-wrap",
          background: "#1f1f1f",
          padding: "10px",
        }}
      >
        {content}
      </div>
    </div>
  );
}
