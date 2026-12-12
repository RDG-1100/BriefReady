import { CheckCircle2, Mail, RefreshCw, Unplug } from "lucide-react";
import { useGmail } from "../../hooks/useGmail";

export default function GmailSettings() {
  const {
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
  } = useGmail();

  return (
    <section className="settings-section" aria-labelledby="gmail-settings-title">
      <div className="settings-section-heading">
        <div className="settings-service-icon">
          <Mail size={20} />
        </div>
        <div>
          <h2 id="gmail-settings-title">Gmail connection</h2>
          <p>Connect Gmail to bring client conversations into BriefReady.</p>
        </div>
      </div>

      <div className="gmail-settings-card">
        <div className="gmail-settings-account">
          <div>
            <span className="settings-field-label">Connected account</span>
            <p className="gmail-account-email">
              {loading
                ? "Checking connection..."
                : connected
                  ? accountEmail || "Google account connected"
                  : error
                    ? "Connection status unavailable"
                    : statusMessage || "No Gmail account connected"}
            </p>
          </div>
          <span
            className={`gmail-connection-pill ${
              connected ? "is-connected" : error ? "has-error" : ""
            }`}
          >
            {connected ? <CheckCircle2 size={14} /> : <Unplug size={14} />}
            {loading
              ? "Checking"
              : connected
                ? "Connected"
                : error
                  ? "Unable to verify"
                  : "Not connected"}
          </span>
        </div>

        {(error || connectionError) && (
          <p className="settings-error" role="alert">
            {connectionError || error}
          </p>
        )}

        <div className="gmail-settings-actions">
          {error && !connectionError ? (
            <>
              <button
                className="secondary-button"
                type="button"
                disabled={loading}
                onClick={refresh}
              >
                <RefreshCw size={15} />
                Retry connection check
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={connect}
              >
                Reconnect Gmail
              </button>
            </>
          ) : (
            <button
              className={connected ? "secondary-button" : "primary-button"}
              type="button"
              disabled={loading}
              onClick={connect}
            >
              {connected && <RefreshCw size={15} />}
              {loading
                ? "Checking..."
                : connected
                  ? "Reconnect Gmail"
                  : "Connect Gmail"}
            </button>
          )}
          {connected && !canSend && (
            <button
              className="secondary-button"
              type="button"
              disabled={loading || connecting}
              onClick={requestGmailSendPermission}
            >
              {connecting ? "Requesting permission..." : "Enable Gmail sending"}
            </button>
          )}
          <p>
            {connected
              ? canSend
                ? "Gmail import and sending permissions are enabled."
                : "Gmail import is available. Enable sending permission separately when needed."
              : "BriefReady requests read-only access to your Gmail inbox."}
          </p>
        </div>
      </div>
    </section>
  );
}
