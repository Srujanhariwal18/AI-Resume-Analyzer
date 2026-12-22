import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <React.Suspense fallback={<p className="p-8">Loading tools…</p>}>
      <App />
    </React.Suspense>
  </React.StrictMode>,
);
