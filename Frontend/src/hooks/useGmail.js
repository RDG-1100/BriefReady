import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { apiRequest } from "../services/apiClient";

const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";

export function useGmail() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [connected, setConnected] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [connectionError, setConnectionError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setStatusMessage("");
    try {
      const data = await apiRequest(getToken, "/gmail/status");
      if (!data || typeof data.connected !== "boolean") {
        throw new Error("Gmail status response did not contain a connection state.");
      }

      setConnected(data.connected);
      setAccountEmail(data.connected ? data.emailAddress || "" : "");
      setStatusMessage(data.connected ? "" : data.message || "");
    } catch (requestError) {
      setConnected(false);
      setAccountEmail("");
      const detail =
        requestError instanceof TypeError
          ? `${requestError.message} (no HTTP response)`
          : requestError.message || "Unknown error";
      setError(`Unable to check Gmail status: ${detail}`);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setConnectionError("");
    try {
      if (!user) throw new Error("Your account is not available.");
      const redirectUrl = window.location.href;
      const google = user.externalAccounts?.find(
        (account) => account.provider === "google",
      );
      const res = google
        ? await google.reauthorize({ additionalScopes: [GMAIL_SCOPE], redirectUrl })
        : await user.createExternalAccount({
            strategy: "oauth_google",
            additionalScopes: [GMAIL_SCOPE],
            redirectUrl,
          });
      const url = res.verification?.externalVerificationRedirectURL;
      if (!url) throw new Error("Clerk did not provide a Gmail authorization link.");
      window.location.href = url.href;
    } catch (connectionError) {
      setConnectionError(connectionError.message || "Unable to connect Gmail.");
      setConnecting(false);
    }
  }, [user]);

  return {
    connected,
    accountEmail,
    loading,
    connecting,
    error,
    statusMessage,
    connectionError,
    connect,
    refresh,
  };
}