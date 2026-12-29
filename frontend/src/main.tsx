import React from "react";
import ReactDom from "react-dom/client";
import App from "./App"
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/400-italic.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/500.css";
import "@fontsource/public-sans/600.css";
import Privacy from "./pages/Privacy";

let screen = <App />;
if (window.location.pathname === "/privacy") {
  screen = <Privacy />;
}

ReactDom.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {screen}
  </React.StrictMode>
)