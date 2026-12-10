import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ClerkProvider } from "@clerk/react";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {publishableKey ? (
      <ClerkProvider
        publishableKey={publishableKey}
        appearance={{
          variables: {
            colorPrimary: "#FF5F1F",
            colorBackground: "#18181B",
            colorText: "#F5F5F5",
            colorTextSecondary: "#A1A1AA",
            colorInputBackground: "#1C1C20",
            colorInputText: "#F5F5F5",
            borderRadius: "8px",
            fontFamily: "Inter, sans-serif",
          },
        }}
      >
        <App />
      </ClerkProvider>
    ) : (
      <main className="auth-config-screen">
        <section className="auth-config-card" aria-label="Authentication configuration">
          <span className="brand-icon">BR</span>
          <p className="auth-card-kicker">BRIEFREADY ACCOUNT</p>
          <h1>Authentication is unavailable</h1>
          <p role="alert">
            Set VITE_CLERK_PUBLISHABLE_KEY in Frontend/.env and restart the
            development server to sign in.
          </p>
        </section>
      </main>
    )}
  </React.StrictMode>,
);
