import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const [autoShow, setAutoShow] = useState(true);
  const [trigger, setTrigger] = useState("always");
  const t = window.TrelloPowerUp.iframe();

  const COLORS = {
    bg: "#1d2125", // Container matches modal
    inputBg: "#22272b", // Only the input is different
    border: "#454f59",
    text: "#b6c2cf",
    textMuted: "#8c9bab",
    primary: "#579dff",
    primaryHover: "#85b8ff",
    textareaFocus: "#388bff",
  };

  useEffect(() => {
    async function loadData() {
      const saved = await t.get("board", "shared", "readme");
      const settings = await t.get("board", "shared", "settings");
      if (saved) setContent(saved);
      if (settings) {
        setAutoShow(settings.autoShow ?? true);
        setTrigger(settings.trigger ?? "always");
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    await t.set("board", "shared", "readme", content);
    await t.set("board", "shared", "updatedAt", Date.now());
    await t.set("board", "shared", "settings", { autoShow, trigger });
    window.location.search = "?view";
  };

  return (
    <div
      style={{
        padding: "24px",
        backgroundColor: COLORS.bg,
        height: "100vh",
        color: COLORS.text,
        overflow: "hidden", // Removes outer scrollbar
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Enter your board instructions here (Markdown supported)..."
        style={{
          width: "100%",
          height: "260px",
          background: COLORS.inputBg, // Distinct color for input component
          border: `1px solid ${COLORS.border}`,
          borderRadius: "3px",
          color: "white",
          padding: "12px",
          fontSize: "14px",
          resize: "none",
          outline: "none",
          boxSizing: "border-box",
          transition: "border-color 0.2s ease",
        }}
        onFocus={(e) => (e.target.style.borderColor = COLORS.textareaFocus)}
        onBlur={(e) => (e.target.style.borderColor = COLORS.border)}
      />

      <div style={{ marginTop: "20px", flexShrink: 0 }}>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontWeight: "500",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          <input
            type="checkbox"
            checked={autoShow}
            onChange={(e) => setAutoShow(e.target.checked)}
            style={{ width: "16px", height: "16px", cursor: "pointer" }}
          />
          Pop-up Read Me when board loads
        </label>

        {autoShow && (
          <div
            style={{
              marginLeft: "26px",
              marginTop: "12px",
              paddingLeft: "12px",
              borderLeft: `2px solid ${COLORS.border}`,
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            {[
              { label: "Always", value: "always" },
              { label: "Only to non-members", value: "non-members" },
              { label: "On user's first visit", value: "first" },
              { label: "Whenever Read Me is updated", value: "updated" },
            ].map((opt) => (
              <label
                key={opt.value}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  color: trigger === opt.value ? "white" : COLORS.textMuted,
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="trigger"
                  checked={trigger === opt.value}
                  onChange={() => setTrigger(opt.value)}
                  style={{ cursor: "pointer" }}
                />
                {opt.label}
              </label>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          marginTop: "auto",
          paddingTop: "16px",
          borderTop: `1px solid ${COLORS.border}`,
          display: "flex",
          justifyContent: "flex-end",
          gap: "12px",
        }}
      >
        <button
          onClick={() => (window.location.search = "?view")}
          style={{
            background: "transparent",
            color: COLORS.text,
            border: "none",
            padding: "8px 16px",
            borderRadius: "3px",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          Preview
        </button>
        <button
          onClick={handleSave}
          style={{
            backgroundColor: COLORS.primary,
            color: "#1d2125",
            border: "none",
            padding: "8px 20px",
            borderRadius: "3px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "bold",
          }}
        >
          Save
        </button>
      </div>
    </div>
  );
}
