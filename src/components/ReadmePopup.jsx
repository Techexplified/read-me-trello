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

  const openEditor = () => {
    t.modal({
      title: "Read Me Configuration",
      url: "./index.html?edit",
      height: 600,
    });
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>Board Read Me</h2>

        <button onClick={openEditor}>Edit</button>
      </div>

      <div style={{ marginTop: 20, whiteSpace: "pre-wrap" }}>{content}</div>
    </div>
  );
}
