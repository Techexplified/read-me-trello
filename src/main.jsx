import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import Editor from "./components/Editor";
import ReadmePopup from "./components/ReadmePopup";
import SettingsMenu from "./components/SettingsMenu";

const params = new URLSearchParams(window.location.search);

let Component;

if (params.has("edit")) {
  Component = Editor;
} else if (params.has("view")) {
  Component = ReadmePopup;
} else if (params.has("menu")) {
  Component = SettingsMenu;
} else {
  Component = App;
}

ReactDOM.createRoot(document.getElementById("root")).render(<Component />);
