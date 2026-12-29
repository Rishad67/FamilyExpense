import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register the PWA service worker only in production builds so Vite dev HMR is never stale.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  let hadController = Boolean(navigator.serviceWorker.controller);
  let swReloading = false;
  let swReg = null;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    if (swReloading) return;
    swReloading = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        swReg = reg;
        return reg.update();
      })
      .catch(console.error);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && swReg) {
      swReg.update().catch(() => {});
    }
  });
}
