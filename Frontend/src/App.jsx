import { useLayoutEffect, useState } from "react";
import { Show } from "@clerk/react";
import { Toaster } from "react-hot-toast";
import Dashboard, { resolveRoute } from "./pages/Dashboard";
import LandingPage from "./components/landing/LandingPage";
import NotFoundPage from "./pages/NotFoundPage";
import { useAppNavigation } from "./hooks/useAppNavigation";
import { toastOptions } from "./utils/toast";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/dashboard.css";
import "./styles/landing.css";
import "./styles/project-pages.css";
import "./styles/toast.css";
import "./styles/not-found.css";

const DEFAULT_TOAST_TOP = 24;

function getToastTop(navbar) {
  const navbarBounds = navbar?.getBoundingClientRect();
  return navbarBounds && Number.isFinite(navbarBounds.height)
    ? Math.max(
        DEFAULT_TOAST_TOP,
        Math.ceil(navbarBounds.top + navbarBounds.height / 2),
      )
    : DEFAULT_TOAST_TOP;
}

export default function App() {
  const { pathname, navigate } = useAppNavigation();
  const notFound = resolveRoute(pathname).type === "not-found";
  const [toastTop, setToastTop] = useState(DEFAULT_TOAST_TOP);

  useLayoutEffect(() => {
    let observedNavbar = null;
    const root = document.getElementById("root");
    const resizeObserver = window.ResizeObserver
      ? new ResizeObserver(updatePosition)
      : null;

    function updatePosition() {
      const navbar = document.querySelector(".topbar, .landing-nav");
      if (navbar !== observedNavbar) {
        resizeObserver?.disconnect();
        observedNavbar = navbar;
        if (navbar) resizeObserver?.observe(navbar);
      }

      const nextTop = getToastTop(navbar);
      setToastTop((currentTop) =>
        currentTop === nextTop ? currentTop : nextTop,
      );
    }

    const mutationObserver = new MutationObserver(updatePosition);
    if (root) mutationObserver.observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, { passive: true });
    updatePosition();

    return () => {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
    };
  }, []);

  function handleGoBack() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate("/");
    }
  }

  return (
    <>
      <Toaster
        position="top-center"
        containerClassName="briefready-toast-container"
        containerStyle={{
          top: toastTop,
          right: 0,
          bottom: "auto",
          left: 0,
          zIndex: 11000,
        }}
        toastOptions={toastOptions}
      />
      <Show when="signed-out">
        {notFound ? (
          <NotFoundPage
            onBackToDashboard={() => navigate("/")}
            onGoBack={handleGoBack}
          />
        ) : (
          <LandingPage />
        )}
      </Show>
      <Show when="signed-in">
        {notFound ? (
          <NotFoundPage
            onBackToDashboard={() => navigate("/")}
            onGoBack={handleGoBack}
          />
        ) : (
          <Dashboard clerkEnabled />
        )}
      </Show>
    </>
  );
}