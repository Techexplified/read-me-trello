import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function load() {
      const data = await t.get("board", "shared", "readme");

      const seen = await t.get("member", "private", "seenReadme");

      if (!seen) {
        await t.set("member", "private", "seenReadme", true);
      }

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
          background: "#1f1f1f",
          padding: "12px",
          borderRadius: "6px",
          marginTop: "10px",
        }}
      >
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      <button
        onClick={() =>
          t.set("member", "private", "dismissedReadme", true) && t.closeModal()
        }
      >
        Dismiss (won't show again)
      </button>
    </div>
  );
}
