import { Show, SignInButton, SignUpButton } from "@clerk/react";
import Dashboard from "./pages/Dashboard";
import { ThemeProvider } from "./context/ThemeContext";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/dashboard.css";

export default function App({ clerkEnabled = false }) {
  return (
    <ThemeProvider>
      {clerkEnabled ? (
        <>
          <Show when="signed-out">
            <main className="auth-screen">
              <section className="auth-card" aria-label="BriefReady authentication">
                <div className="brand-icon auth-brand-icon">
                  <span>BR</span>
                </div>
                <h1>Welcome to BriefReady</h1>
                <p>Sign in to manage your client projects and briefs.</p>
                <div className="auth-actions">
                  <SignInButton mode="modal">
                    <button className="primary-button" type="button">Sign in</button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="secondary-button" type="button">Create account</button>
                  </SignUpButton>
                </div>
              </section>
            </main>
          </Show>
          <Show when="signed-in">
            <Dashboard clerkEnabled />
          </Show>
        </>
      ) : (
        <Dashboard />
      )}
    </ThemeProvider>
  );
}