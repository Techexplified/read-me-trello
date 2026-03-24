import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const [checked, setChecked] = useState(false);
  const t = window.TrelloPowerUp.iframe();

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
    async function load() {
      const data = await t.get("board", "shared", "readme");
      const seen = await t.get("member", "private", "seenReadme");

      setContent(
        data ||
          "Welcome to the board! Click the edit icon to add instructions.",
      );

      setChecked(seen || false);
    }

    load();
  }, []);

  const goToEditor = () => {
    window.location.search = "?edit";
  };

  const handleCheckboxChange = async (e) => {
    const value = e.target.checked;
    setChecked(value);
    await t.set("member", "private", "seenReadme", value);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh", // Fills the modal exactly
        color: THEME.text,
        backgroundColor: THEME.bg,
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        position: "relative",
        overflow: "hidden", // Prevents the double scrollbar
      }}
    >
      {/* Edit Pencil Button - Kept absolute so it stays at the top-right */}
      <div
        onClick={goToEditor}
        title="Edit Read Me"
        style={{
          cursor: "pointer",
          position: "absolute",
          top: "12px",
          right: "12px",
          zIndex: 10,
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

      {/* Scrollable Markdown Content Area */}
      <div
        className="markdown-body"
        style={{
          flex: 1, // Takes up all available space
          overflowY: "auto", // Only this part scrolls if text is long
          padding: "32px",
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
            /* Custom Scrollbar for Trello look */
            .markdown-body::-webkit-scrollbar { width: 8px; }
            .markdown-body::-webkit-scrollbar-track { background: transparent; }
            .markdown-body::-webkit-scrollbar-thumb { background: #454f59; borderRadius: 10px; }
          `}
        </style>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      {/* Footer Checkbox Area */}
      <div
        style={{
          flexShrink: 0, // Prevents footer from squishing
          padding: "16px 32px",
          backgroundColor: THEME.bg,
          borderTop: `1px solid ${THEME.border}`,
          display: "flex",
          justifyContent: "flex-end",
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
            checked={checked}
            onChange={handleCheckboxChange}
            style={{ cursor: "pointer", width: "15px", height: "15px" }}
          />
          Do not show me this again
        </label>
      </div>
    </div>
  );
}
