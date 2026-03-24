import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const t = window.TrelloPowerUp.iframe();

  // Trello-style Theme Constants
  const THEME = {
    bg: "#1d2125",
    text: "#b6c2cf",
    header: "#ffffff",
    border: "#454f59",
    link: "#579dff",
    muted: "#8c9bab",
    iconHover: "#2c333a",
  };

  useEffect(() => {
    t.get("board", "shared", "readme").then((data) =>
      setContent(
        data ||
          "Welcome to the board! Click the edit icon to add instructions.",
      ),
    );
  }, []);

  const goToEditor = () => {
    window.location.search = "?edit";
  };

  const handleCheckboxChange = async (e) => {
    await t.set("member", "private", "seenReadme", e.target.checked);
  };

  return (
    <div
      style={{
        padding: "24px 32px 80px 32px", // Extra bottom padding for the fixed footer
        color: THEME.text,
        backgroundColor: THEME.bg,
        minHeight: "100vh",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        position: "relative",
      }}
    >
      {/* Edit Pencil Button */}
      <div
        onClick={goToEditor}
        title="Edit Read Me"
        style={{
          cursor: "pointer",
          position: "absolute",
          top: "16px",
          right: "16px", // Moved to top-right to match Trello standard button placement
          padding: "8px",
          borderRadius: "4px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background-color 0.2s",
          fontSize: "18px",
        }}
        onMouseOver={(e) =>
          (e.currentTarget.style.backgroundColor = THEME.iconHover)
        }
        onMouseOut={(e) =>
          (e.currentTarget.style.backgroundColor = "transparent")
        }
      >
        <span role="img" aria-label="edit">
          ✏️
        </span>
      </div>

      {/* Markdown Content Area */}
      <div
        className="markdown-body"
        style={{
          marginTop: "20px",
          lineHeight: "1.6",
          fontSize: "14px",
        }}
      >
        <style>
          {`
            .markdown-body h1, .markdown-body h2 { color: ${THEME.header}; border-bottom: 1px solid ${THEME.border}; padding-bottom: 8px; margin-top: 24px; }
            .markdown-body a { color: ${THEME.link}; text-decoration: none; }
            .markdown-body a:hover { text-decoration: underline; }
            .markdown-body code { background: #2c333a; padding: 2px 4px; borderRadius: 3px; font-family: monospace; }
            .markdown-body ul, .markdown-body ol { padding-left: 20px; }
            .markdown-body blockquote { border-left: 4px solid ${THEME.border}; padding-left: 16px; color: ${THEME.muted}; font-style: italic; }
          `}
        </style>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      {/* Footer Checkbox Area */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "16px 32px",
          backgroundColor: THEME.bg,
          borderTop: `1px solid ${THEME.border}`,
          display: "flex",
          justifyContent: "flex-end", // Aligns to the right like your screenshot
          fontSize: "13px",
          color: THEME.muted,
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          <input
            type="checkbox"
            onChange={handleCheckboxChange}
            style={{ cursor: "pointer", width: "15px", height: "15px" }}
          />
          Do not show me this again
        </label>
      </div>
    </div>
  );
}
