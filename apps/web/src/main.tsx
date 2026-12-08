import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { LibraryProvider } from "./state/library";
import { startPwa } from "./pwa";
startPwa();
createRoot(document.getElementById("root")!).render(<React.StrictMode><LibraryProvider><App/></LibraryProvider></React.StrictMode>);
