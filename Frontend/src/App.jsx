import { Show } from "@clerk/react";
import Dashboard from "./pages/Dashboard";
import LandingPage from "./components/landing/LandingPage";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/dashboard.css";
import "./styles/landing.css";
import "./styles/project-pages.css";


export default function App() {
  return (
    <>
      <Show when="signed-out">
        <LandingPage />
      </Show>
      <Show when="signed-in">
        <Dashboard clerkEnabled />
      </Show>
    </>
  );
}