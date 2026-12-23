import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles/tokens.css";
import "../styles/global.css";
import { App } from "./App";
import { env } from "./config/env";

async function startMockWorkerIfEnabled(): Promise<void> {
  if (!env.enableMockApi) return;
  const { worker } = await import("../mocks/browser");
  await worker.start({ onUnhandledFrame: "bypass" });
}

void startMockWorkerIfEnabled().then(() => {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error("Root mount element #root was not found in index.html.");
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
