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
    // Navigate directly to the edit view within the same modal
    window.location.search = "?edit";
  };

  const handleCheckboxChange = async (e) => {
    // If checked, we set autoShow to false so it stops popping up
    await t.set("board", "shared", "settings", { autoShow: !e.target.checked });
  };

  return (
    <div style={{ padding: "20px", color: "#b6c2cf", position: "relative" }}>
      {/* Edit Pencil Icon (Top Left) */}
      <div
        onClick={goToEditor}
        style={{
          cursor: "pointer",
          position: "absolute",
          top: 10,
          left: 10,
          fontSize: "18px",
        }}
      >
        Edit
      </div>

      <div style={{ marginTop: "20px", minHeight: "300px" }}>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      {/* Footer Checkbox */}
      <div
        style={{ position: "fixed", bottom: 20, right: 20, fontSize: "12px" }}
      >
        <label>
          <input type="checkbox" onChange={handleCheckboxChange} /> Do not show
          me this again.
        </label>
      </div>
    </div>
  );
}
