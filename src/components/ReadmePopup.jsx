import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    t.get("board", "shared", "readme").then((data) =>
      setContent(data || "Welcome"),
    );
  }, []);

  const goToEditor = () => {
    // Navigate within the same modal to the editor
    window.location.search = "?edit";
  };

  const handleDontShowAgain = async (e) => {
    // Updates shared settings so autoShow becomes false
    const isChecked = e.target.checked;
    await t.set("board", "shared", "settings", { autoShow: !isChecked });
  };

  return (
    <div
      style={{
        padding: "30px",
        color: "#b6c2cf",
        background: "#1d2125",
        minHeight: "100vh",
      }}
    >
      {/* Pencil Icon for Editing */}
      <div
        onClick={goToEditor}
        style={{
          cursor: "pointer",
          position: "absolute",
          top: 15,
          left: 15,
          fontSize: "18px",
          opacity: 0.6,
        }}
        title="Edit Read Me"
      >
        ✏️
      </div>

      <div style={{ marginTop: "10px" }}>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      {/* "Do not show me this again" Footer */}
      <div
        style={{
          position: "fixed",
          bottom: 20,
          right: 20,
          fontSize: "13px",
          color: "#8c9bab",
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            onChange={handleDontShowAgain}
            style={{ cursor: "pointer" }}
          />
          Do not show me this again.
        </label>
      </div>
    </div>
  );
}
