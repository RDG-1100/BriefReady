import { useCallback, useEffect, useState } from "react";

const NAVIGATION_EVENT = "briefready:navigate";

function readPath() {
  return window.location.pathname;
}

export function useAppNavigation() {
  const [pathname, setPathname] = useState(readPath);

  useEffect(() => {
    const handleLocationChange = () => setPathname(readPath());
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener(NAVIGATION_EVENT, handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener(NAVIGATION_EVENT, handleLocationChange);
    };
  }, []);

  const navigate = useCallback((path) => {
    if (window.location.pathname === path) return;
    window.history.pushState({}, "", path);
    setPathname(path);
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
  }, []);

  return { pathname, navigate };
}
