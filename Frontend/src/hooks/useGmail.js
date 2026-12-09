import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";

const API = import.meta.env.VITE_API_URL; // http://localhost:5000/api/v1
const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";

export function useGmail() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetch(`${API}/gmail/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setConnected(!!data.connected);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const connect = useCallback(async () => {
    if (!user) return;
    const redirectUrl = window.location.href;

    // Signed in with Google already: ask for the extra scope
    const google = user.externalAccounts.find((a) => a.provider === "google");
    const res = google
      ? await google.reauthorize({ additionalScopes: [GMAIL_SCOPE], redirectUrl })
      : await user.createExternalAccount({
          strategy: "oauth_google",
          additionalScopes: [GMAIL_SCOPE],
          redirectUrl,
        });

    // Clerk returns a URL; send the browser there
    const url = res.verification?.externalVerificationRedirectURL;
    if (url) window.location.href = url.href;
  }, [user]);

  return { connected, loading, connect, refresh };
}