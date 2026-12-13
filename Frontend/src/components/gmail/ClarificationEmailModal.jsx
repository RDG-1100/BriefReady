import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useGmail } from "../../hooks/useGmail";
import { projectService } from "../../services/projectService";
import { toastNotifications } from "../../utils/toast";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClarificationEmailModal({
  projectId,
  draft,
  authorizationReturn,
  onAuthorizationStart,
  onAuthorizationFailure,
  onAuthorizationReturnHandled,
  onClose,
  onSent,
  onSendingChange,
}) {
  const { getToken } = useAuth();
  const gmail = useGmail();
  const [to, setTo] = useState(draft.to || "");
  const [subject, setSubject] = useState(draft.subject || "");
  const [body, setBody] = useState(draft.body || "");
  const [sendError, setSendError] = useState("");
  const [permissionMessage, setPermissionMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(false);
  const handledAuthorizationReturn = useRef(false);

  const validRecipient = EMAIL_PATTERN.test(to.trim());
  const validSubject = subject.trim().length > 0;
  const validBody = body.trim().length > 0;
  const canSubmit =
    gmail.connected &&
    gmail.canSend &&
    validRecipient &&
    validSubject &&
    validBody &&
    !sending;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape" && !sending) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, sending]);

  useEffect(() => {
    if (
      !authorizationReturn ||
      gmail.loading ||
      handledAuthorizationReturn.current
    ) {
      return;
    }

    handledAuthorizationReturn.current = true;
    if (gmail.error) {
      setPermissionMessage("Gmail permissions could not be verified. Retry the status check.");
    } else if (authorizationReturn === "send") {
      setPermissionMessage(
        gmail.connected && gmail.canSend
          ? "Gmail sending permission is enabled."
          : "Gmail sending permission was not granted. You can try again.",
      );
    } else {
      setPermissionMessage(
        gmail.connected
          ? "Gmail is connected. Enable Gmail Sending to send this draft."
          : "Gmail connection was not completed. You can try again.",
      );
    }
    onAuthorizationReturnHandled();
  }, [
    authorizationReturn,
    gmail.canSend,
    gmail.connected,
    gmail.error,
    gmail.loading,
    onAuthorizationReturnHandled,
  ]);

  async function beginAuthorization(type) {
    setSendError("");
    setPermissionMessage("");
    const values = { to, subject, body };
    if (!onAuthorizationStart(type, values)) {
      setSendError("The draft could not be saved before Gmail authorization. Try again.");
      return;
    }

    const currentUrl = window.location.href;
    try {
      if (type === "connect") {
        await gmail.connect();
      } else {
        await gmail.requestGmailSendPermission();
      }

      if (window.location.href === currentUrl) {
        onAuthorizationFailure();
        setSendError("Gmail authorization could not be started. Please try again.");
      }
    } catch (authorizationError) {
      onAuthorizationFailure();
      setSendError(
        authorizationError.message || "Gmail authorization could not be started.",
      );
    }
  }

  async function handleSend(event) {
    event.preventDefault();
    if (sendingRef.current) return;

    const cleanTo = to.trim();
    const cleanSubject = subject.trim();
    const cleanBody = body.trim();
    if (!EMAIL_PATTERN.test(cleanTo)) {
      setSendError("Enter a valid recipient email address.");
      return;
    }
    if (!cleanSubject) {
      setSendError("Enter an email subject.");
      return;
    }
    if (!cleanBody) {
      setSendError("Enter a message.");
      return;
    }
    if (!gmail.connected) {
      setSendError("Connect Gmail before sending.");
      return;
    }
    if (!gmail.canSend) {
      setSendError("Enable Gmail sending permission before sending.");
      return;
    }

    sendingRef.current = true;
    setSending(true);
    onSendingChange(true);
    setSendError("");
    let sent = false;
    try {
      const result = await projectService.sendClarificationEmail(
        getToken,
        projectId,
        { to: cleanTo, subject: cleanSubject, body: cleanBody },
      );
      if (!result || typeof result.messageId !== "string" || !result.messageId) {
        throw new Error("The send API returned an invalid response.");
      }
      sent = true;
    } catch (requestError) {
      setSendError(requestError.message || "Unable to send the clarification email.");
      toastNotifications.clarificationEmailFailed();
    } finally {
      sendingRef.current = false;
      setSending(false);
      onSendingChange(false);
    }

    if (sent && mountedRef.current) {
      toastNotifications.clarificationEmailSent();
      onSent();
    }
  }

  function getValidationHint() {
    if (!to.trim()) return "Enter a recipient email address to send.";
    if (!validRecipient) return "Enter a valid email address.";
    if (!validSubject) return "A subject is required.";
    if (!validBody) return "A message is required.";
    return "";
  }

  return (
    <div
      className="modal-backdrop"
      onClick={() => !sending && onClose()}
    >
      <section
        className="modal paste-email-modal clarification-email-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clarification-email-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="clarification-email-title">Draft Clarification Email</h2>
            <p>Review and edit the message before sending.</p>
          </div>
          <button
            type="button"
            className="icon-button modal-close"
            onClick={onClose}
            disabled={sending}
            aria-label="Close email composer"
          >
            ×
          </button>
        </div>

        <form className="clarification-email-form" onSubmit={handleSend}>
          <div className="paste-email-fields clarification-email-fields">
            <label className="paste-email-field">
              <span>To</span>
              <input
                type="email"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="client@example.com"
                autoComplete="email"
                maxLength={254}
                required
              />
              {!validRecipient && !to.trim() && (
                <small className="field-hint">
                  No client email was found. You can enter the recipient manually.
                </small>
              )}
            </label>

            <label className="paste-email-field">
              <span>Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={255}
                required
              />
            </label>

            <label className="paste-email-field">
              <span>Message</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={20000}
                rows={9}
                required
              />
            </label>

            <p className="clarification-email-note">
              Review the details before sending. You can edit the recipient, subject and message.
            </p>

            {Number.isInteger(draft.unresolvedCount) && (
              <p className="clarification-email-count">
                {draft.unresolvedCount} unresolved{" "}
                {draft.unresolvedCount === 1 ? "question" : "questions"}
              </p>
            )}

            <div className="clarification-gmail-status" aria-live="polite">
              {gmail.loading ? (
                <p role="status">Checking Gmail permissions...</p>
              ) : gmail.error ? (
                <div>
                  <p className="modal-error" role="alert">{gmail.error}</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={gmail.refresh}
                    disabled={gmail.connecting}
                  >
                    Retry Gmail status check
                  </button>
                </div>
              ) : !gmail.connected ? (
                <div>
                  <p>Connect Gmail to send this message.</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => beginAuthorization("connect")}
                    disabled={gmail.connecting || sending}
                  >
                    {gmail.connecting ? "Connecting..." : "Connect Gmail"}
                  </button>
                </div>
              ) : !gmail.canSend ? (
                <div>
                  <p>Gmail is connected, but sending permission has not been granted.</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => beginAuthorization("send")}
                    disabled={gmail.connecting || sending}
                  >
                    {gmail.connecting ? "Opening authorization..." : "Enable Gmail Sending"}
                  </button>
                </div>
              ) : (
                <p>Gmail sending is enabled.</p>
              )}
              {permissionMessage && (
                <p className="clarification-permission-message" role="status">
                  {permissionMessage}
                </p>
              )}
              {gmail.connectionError && (
                <p className="modal-error" role="alert">{gmail.connectionError}</p>
              )}
            </div>

            {sendError && <p className="modal-error" role="alert">{sendError}</p>}
            {!canSubmit && !sending && (
              <p className="field-hint" aria-live="polite">
                {gmail.connected && !gmail.canSend
                  ? "Authorize Gmail sending and complete the required fields to send."
                  : gmail.connected && getValidationHint()}
              </p>
            )}
          </div>

          <div className="modal-footer paste-email-footer">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={sending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={!canSubmit}
            >
              {sending ? "Sending..." : "Send Email"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
