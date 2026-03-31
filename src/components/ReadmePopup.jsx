import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

export default function ReadmePopup() {
  const [content, setContent] = useState("");
  const [checked, setChecked] = useState(false);
  const t = window.TrelloPowerUp.iframe();

  const THEME = {
    bg: "#1d2125", // Trello Dark Modal BG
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
        height: "100vh",
        color: THEME.text,
        backgroundColor: THEME.bg,
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        position: "relative",
        overflow: "hidden", // Removes the extra side scrollbar
      }}
    >
      {/* SVG Edit Icon */}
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
          transition: "background-color 0.2s",
        }}
        onMouseOver={(e) =>
          (e.currentTarget.style.backgroundColor = THEME.iconHover)
        }
        onMouseOut={(e) =>
          (e.currentTarget.style.backgroundColor = "transparent")
        }
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
      </div>

      <div
        className="markdown-body"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "32px",
          lineHeight: "1.6",
          fontSize: "14px",
        }}
      >
        <style>
          {`
            .markdown-body h1, .markdown-body h2 { color: ${THEME.header}; border-bottom: 1px solid ${THEME.border}; padding-bottom: 8px; margin-top: 24px; }
            .markdown-body a { color: ${THEME.link}; text-decoration: none; }
            .markdown-body code { background: #22272b; padding: 2px 4px; borderRadius: 3px; font-family: monospace; }
            .markdown-body ul, .markdown-body ol { padding-left: 20px; }
            /* Hide scrollbar for Chrome, Safari and Opera */
            .markdown-body::-webkit-scrollbar { display: none; }
            .markdown-body { -ms-overflow-style: none; scrollbar-width: none; }
          `}
        </style>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      <div
        style={{
          flexShrink: 0,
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
