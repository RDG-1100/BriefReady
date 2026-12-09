import { useCallback, useEffect, useState } from "react";

function readPath() {
  return window.location.pathname;
}

export function useAppNavigation() {
  const [pathname, setPathname] = useState(readPath);

  useEffect(() => {
    const handlePopState = () => setPathname(readPath());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((path) => {
    if (window.location.pathname === path) return;
    window.history.pushState({}, "", path);
    setPathname(path);
  }, []);

  return { pathname, navigate };
}
