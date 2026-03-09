import React from "react";
import ReactDOM from "react-dom/client";
import Editor from "./components/Editor";
import ReadmePopup from "./components/ReadmePopup";

const params = new URLSearchParams(window.location.search);

let Component;

if (params.has("edit")) {
  Component = Editor;
} else {
  Component = ReadmePopup;
}

ReactDOM.createRoot(document.getElementById("root")).render(<Component />);
