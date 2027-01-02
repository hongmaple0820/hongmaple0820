import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/studio.css";
import "./styles/content.css";
import "./styles/stage3.css";
import App from "./App";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
