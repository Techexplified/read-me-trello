import { useState, useEffect } from "react";

export default function Editor() {
  const [content, setContent] = useState("");
  const [autoShow, setAutoShow] = useState(true);
  const [showButton, setShowButton] = useState(true);
  const [showType, setShowType] = useState("always"); // 'always', 'non-members', 'first-visit', 'updated'

  const t = window.TrelloPowerUp.iframe();

  useEffect(() => {
    async function loadData() {
      const saved = await t.get("board", "shared", "readme");
      const settings = await t.get("board", "shared", "settings");
      if (saved) setContent(saved);
      if (settings) {
        setAutoShow(settings.autoShow ?? true);
        setShowButton(settings.showButton ?? true);
        setShowType(settings.showType ?? "always");
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    // We save a timestamp so the "Whenever Read Me is updated" logic works
    const lastUpdated = Date.now();
    await t.set("board", "shared", "readme", content);
    await t.set("board", "shared", "settings", {
      autoShow,
      showButton,
      showType,
      lastUpdated,
    });
    window.location.search = "?view";
  };

  return (
    <div style={{ padding: 20, color: "white", fontFamily: "sans-serif" }}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{
          width: "100%",
          height: "250px",
          background: "#1d2125",
          color: "white",
          borderRadius: "3px",
          border: "1px solid #444",
        }}
      />

      <div
        style={{
          marginTop: 20,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {/* Main Toggles */}
        <label>
          <input
            type="checkbox"
            checked={autoShow}
            onChange={(e) => setAutoShow(e.target.checked)}
          />{" "}
          Pop-up Read Me when board loads
        </label>

        {/* Nested Options (Only enabled if autoShow is true) */}
        <div
          style={{
            marginLeft: 25,
            opacity: autoShow ? 1 : 0.5,
            pointerEvents: autoShow ? "auto" : "none",
            display: "flex",
            flexDirection: "column",
            gap: "5px",
          }}
        >
          <label>
            <input
              type="radio"
              name="type"
              checked={showType === "always"}
              onChange={() => setShowType("always")}
            />{" "}
            Always
          </label>
          <label>
            <input
              type="radio"
              name="type"
              checked={showType === "non-members"}
              onChange={() => setShowType("non-members")}
            />{" "}
            Only to non-members
          </label>
          <label>
            <input
              type="radio"
              name="type"
              checked={showType === "first-visit"}
              onChange={() => setShowType("first-visit")}
            />{" "}
            On user's first visit
          </label>
          <label>
            <input
              type="radio"
              name="type"
              checked={showType === "updated"}
              onChange={() => setShowType("updated")}
            />{" "}
            Whenever Read Me is updated
          </label>
        </div>

        <label>
          <input
            type="checkbox"
            checked={showButton}
            onChange={(e) => setShowButton(e.target.checked)}
          />{" "}
          Show "Read Me" button on the board
        </label>
      </div>

      <div style={{ marginTop: 20, textAlign: "right" }}>
        <button
          onClick={handleSave}
          style={{
            padding: "8px 16px",
            background: "#579dff",
            border: "none",
            color: "black",
            borderRadius: "3px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          Save
        </button>
      </div>
    </div>
  );
}
