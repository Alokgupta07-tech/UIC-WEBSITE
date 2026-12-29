import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>,
);
// Handle failures for dynamically published media as well as local cards.
document.addEventListener(
  "error",
  ({ target }) => {
    if (
      !(target instanceof HTMLImageElement) ||
      target.closest("[data-radix-avatar-root]")
    )
      return;
    const step = Number(target.dataset.attempt || 0);
    if (step >= 2) return;
    target.dataset.attempt = String(step + 1);
    target.removeAttribute("srcset");
    target.src =
      step === 1
        ? "/placeholder.svg"
        : target.dataset.fallback ||
          (target.closest(".credential")
            ? "/images/generated/certificate.svg"
            : "/images/generated/event.svg");
  },
  true,
);
