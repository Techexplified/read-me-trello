import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import Editor from "./components/Editor";
import ReadmePopup from "./components/ReadmePopup";

const params = new URLSearchParams(window.location.search);

let Component;

if (params.has("edit")) {
  Component = Editor;
} else if (params.has("view")) {
  Component = ReadmePopup;
} else {
  Component = App; // THIS LINE IS THE FIX
}

ReactDOM.createRoot(document.getElementById("root")).render(<Component />);
