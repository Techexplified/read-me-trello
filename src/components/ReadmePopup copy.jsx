import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function load() {
      const data = await t.get("board", "shared", "readme");
      if (data) setContent(data);
    }
    load();
  }, []);

  const handleDismiss = async () => {
    // Set a flag so it never auto-pops for this member again
    await t.set("member", "private", "seenReadme", true);
    t.closeModal();
  };

  return (
    <div
      style={{
        padding: 20,
        color: "#b6c2cf",
        background: "#1d2125",
        minHeight: "100vh",
      }}
    >
      <h2>Board Read Me</h2>
      <div
        style={{
          background: "#22272b",
          padding: "15px",
          borderRadius: "8px",
          border: "1px solid #38414a",
        }}
      >
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      <button
        onClick={handleDismiss}
        style={{
          marginTop: 20,
          background: "#0079BF",
          color: "white",
          border: "none",
          padding: "8px 16px",
          borderRadius: "3px",
          cursor: "pointer",
        }}
      >
        I've read this
      </button>
    </div>
  );
}
