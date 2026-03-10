export default function SettingsMenu() {
  const t = window.TrelloPowerUp.iframe();

  const openView = () => {
    t.modal({
      title: "Board Read Me",
      url: "./index.html?view",
      height: 500,
    });

    t.closePopup();
  };

  const openEditor = () => {
    t.modal({
      title: "Read Me Configuration",
      url: "./index.html?edit",
      height: 600,
    });

    t.closePopup();
  };

  return (
    <div style={{ padding: 10 }}>
      <div style={itemStyle} onClick={openView}>
        View Power-Up
      </div>

      <div style={itemStyle} onClick={openEditor}>
        Edit Power-Up settings
      </div>
    </div>
  );
}

const itemStyle = {
  padding: "10px",
  cursor: "pointer",
  borderRadius: "4px",
};
