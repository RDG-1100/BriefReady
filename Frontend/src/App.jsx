import { Show, SignInButton, SignUpButton } from "@clerk/react";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import { ThemeProvider } from "./context/ThemeContext";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/dashboard.css";

export default function App() {
  return (
    <ThemeProvider>
      <Show when="signed-out">
        <main className="auth-screen">
          <section className="auth-intro" aria-labelledby="auth-title">
            <div className="auth-brand">
              <span className="brand-icon">BR</span>
              <span>BriefReady</span>
            </div>
            <div className="auth-copy">
              <p className="auth-kicker">PROJECT CLARITY STARTS HERE</p>
              <h1 id="auth-title">Make every client request easier to act on.</h1>
              <p className="auth-description">
                Bring project conversations into focus, uncover what needs
                clarification, and move from first email to a confident brief.
              </p>
              <ul className="auth-benefits">
                <li><Check size={17} /> See the details that still need answers</li>
                <li><Check size={17} /> Keep every client project moving</li>
                <li><Check size={17} /> Start your work with a clearer brief</li>
              </ul>
            </div>
          </section>

          <section className="auth-card" aria-label="BriefReady authentication">
            <p className="auth-card-kicker">YOUR WORKSPACE AWAITS</p>
            <h2>Welcome to BriefReady</h2>
            <p className="auth-card-description">
              Sign in to manage your client projects and briefs.
            </p>
            <div className="auth-actions">
              <SignInButton mode="modal">
                <button className="primary-button" type="button">
                  Sign in <ArrowRight size={16} />
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="secondary-button" type="button">
                  Create account
                </button>
              </SignUpButton>
            </div>
            <p className="auth-security-note">
              <LockKeyhole size={14} />
              Secure sign-in powered by Clerk
            </p>
          </section>
        </main>
      </Show>
      <Show when="signed-in">
        <Dashboard clerkEnabled />
      </Show>
    </ThemeProvider>
  );
}