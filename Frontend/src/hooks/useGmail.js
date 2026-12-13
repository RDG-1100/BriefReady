import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { apiRequest } from "../services/apiClient";
import { toastNotifications } from "../utils/toast";

const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const GMAIL_CONNECTION_INTENT_KEY = "briefready:gmail-connection-intent";
let pendingConnectionIntent = 0;

function rememberConnectionIntent() {
  pendingConnectionIntent = Date.now();
  try {
    window.sessionStorage.setItem(
      GMAIL_CONNECTION_INTENT_KEY,
      String(pendingConnectionIntent),
    );
  } catch {
    // Keep the intent in memory when session storage is unavailable.
  }
}

function takeConnectionIntent(requestStartedAt) {
  let intent = pendingConnectionIntent;
  try {
    const storedIntent = Number(
      window.sessionStorage.getItem(GMAIL_CONNECTION_INTENT_KEY),
    );
    if (Number.isFinite(storedIntent)) intent = Math.max(intent, storedIntent);
  } catch {
    // The in-memory intent still covers same-page connection attempts.
  }
  if (!intent || requestStartedAt <= intent) return false;

  pendingConnectionIntent = 0;
  try {
    window.sessionStorage.removeItem(GMAIL_CONNECTION_INTENT_KEY);
  } catch {
    // The in-memory intent has already been consumed.
  }
  return true;
}

function clearConnectionIntent() {
  pendingConnectionIntent = 0;
  try {
    window.sessionStorage.removeItem(GMAIL_CONNECTION_INTENT_KEY);
  } catch {
    // No persistent intent remains when storage is unavailable.
  }
}

async function requestGoogleScopes(user, additionalScopes) {
  if (!user) throw new Error("Your account is not available.");

  const redirectUrl = window.location.href;
  const google = user.externalAccounts?.find(
    (account) => account.provider === "google",
  );
  const result = google
    ? await google.reauthorize({ additionalScopes, redirectUrl })
    : await user.createExternalAccount({
        strategy: "oauth_google",
        additionalScopes,
        redirectUrl,
      });
  const url = result.verification?.externalVerificationRedirectURL;
  if (!url) throw new Error("Clerk did not provide a Gmail authorization link.");
  window.location.href = url.href;
}

export function useGmail() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [connected, setConnected] = useState(false);
  const [canSend, setCanSend] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [connectionError, setConnectionError] = useState("");

  const refresh = useCallback(async () => {
    const requestStartedAt = Date.now();
    setLoading(true);
    setError("");
    setStatusMessage("");
    try {
      const data = await apiRequest(getToken, "/gmail/status");
      if (!data || typeof data.connected !== "boolean") {
        throw new Error("Gmail status response did not contain a connection state.");
      }

      setConnected(data.connected);
      setCanSend(data.canSend === true);
      setAccountEmail(data.connected ? data.emailAddress || "" : "");
      setStatusMessage(data.connected ? "" : data.message || "");
      if (takeConnectionIntent(requestStartedAt)) {
        if (data.connected) {
          toastNotifications.gmailConnected();
        } else {
          toastNotifications.gmailConnectionFailed();
        }
      }
    } catch (requestError) {
      if (takeConnectionIntent(requestStartedAt)) {
        toastNotifications.gmailConnectionFailed();
      }
      setConnected(false);
      setCanSend(false);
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
    rememberConnectionIntent();
    try {
      await requestGoogleScopes(user, [GMAIL_SCOPE]);
    } catch (connectionError) {
      clearConnectionIntent();
      setConnectionError(connectionError.message || "Unable to connect Gmail.");
      toastNotifications.gmailConnectionFailed();
      setConnecting(false);
    }
  }, [user]);

  const requestGmailSendPermission = useCallback(async () => {
    setConnecting(true);
    setConnectionError("");
    try {
      await requestGoogleScopes(user, [GMAIL_SCOPE, GMAIL_SEND_SCOPE]);
    } catch (connectionError) {
      setConnectionError(connectionError.message || "Unable to enable Gmail sending.");
      setConnecting(false);
    }
  }, [user]);

  return {
    connected,
    canSend,
    accountEmail,
    loading,
    connecting,
    error,
    statusMessage,
    connectionError,
    connect,
    requestGmailSendPermission,
    refresh,
  };
}