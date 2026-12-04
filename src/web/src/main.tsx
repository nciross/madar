import { MsalProvider } from "@azure/msal-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { createAuth } from "./app/auth";
import { applyLanguage, text } from "./i18n";
import { applyAccent } from "./ui/Accent";
import { applyAccessibility } from "./ui/Accessibility";
import { applyCollapsed, applyLayout } from "./ui/Layout";
import { applyTheme } from "./ui/Theme";
import "@fontsource-variable/reem-kufi";
import "./styles/tokens.css";
import "./styles/shell.css";
import "./styles/controls.css";
import "./styles/studio.css";
import "./styles/workspace.css";
import "./styles/views.css";

// Before the first render, so a chosen theme, colour or language never flashes another one.
applyTheme();
applyAccent();
applyLayout();
applyCollapsed();
applyAccessibility();
applyLanguage();

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element");
}

const reactRoot = createRoot(root);
const queryClient = new QueryClient();

try {
  const msal = await createAuth();
  reactRoot.render(
    <StrictMode>
      <MsalProvider instance={msal}>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </MsalProvider>
    </StrictMode>,
  );
} catch (error) {
  console.error(error);
  reactRoot.render(
    <main className="page">
      <h1>Madar</h1>
      <p role="alert">{text().welcome.unavailable}</p>
    </main>,
  );
}
