import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import App from "./App.tsx";
import NatalDecor from "./components/NatalDecor";
import "./index.css";
import { iniciarModoOffline } from "./lib/modoOffline";

iniciarModoOffline();

createRoot(document.getElementById("root")!).render(
  <ThemeProvider attribute="class" defaultTheme="dark" storageKey="theme">
    <App />
    <NatalDecor />
  </ThemeProvider>
);
