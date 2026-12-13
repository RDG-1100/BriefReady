import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useGmail } from "../../hooks/useGmail";
import { apiRequest } from "../../services/apiClient";
import { toastNotifications } from "../../utils/toast";

export default function ImportGmailModal({ onClose, onImported }) {
  const { getToken } = useAuth();
  const {
    connected,
    loading,
    error: statusError,
    statusMessage,
    connectionError,
    connect,
    refresh,
  } = useGmail();
  const [emails, setEmails] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [fetching, setFetching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [importFeedback, setImportFeedback] = useState(null);
  const importingRef = useRef(false);

  useEffect(() => {
    let active = true;
    if (!connected) {
      setEmails([]);
      return () => {
        active = false;
      };
    }

    setFetching(true);
    setError("");
    apiRequest(getToken, "/gmail/messages?limit=20")
      .then((d) => {
        if (!Array.isArray(d?.data)) {
          throw new Error("The Gmail messages response did not contain a message list.");
        }
        if (active) setEmails(d.data);
      })
      .catch((e) => {
        if (active) setError(e.message);
        if (e.status === 403) refresh();
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [connected, getToken, refresh]);

  // Newest first
  const sortedEmails = useMemo(
    () =>
      [...emails].sort(
        (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
      ),
    [emails]
  );

  const allSelected =
    sortedEmails.length > 0 && selected.size === sortedEmails.length;

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(sortedEmails.map((m) => m.id)));

  async function handleImport() {
    if (importingRef.current || selected.size === 0) return;
    importingRef.current = true;
    setImporting(true);
    setError("");
    setImportFeedback(null);

    try {
      const response = await apiRequest(getToken, "/gmail/import", {
        method: "POST",
        body: JSON.stringify({ messageIds: [...selected] }),
      });

      const results = Array.isArray(response?.results) ? response.results : [];
      const importedCount =
        response?.summary?.imported ??
        results.filter((r) => r.status === "imported").length;
      const alreadyImportedCount =
        response?.summary?.alreadyImported ??
        results.filter((r) => r.status === "already_imported").length;
      const failedItems = results.filter((r) => r.status === "failed");
      const failedCount = response?.summary?.failed ?? failedItems.length;

      const handledIds = new Set(
        results
          .filter((r) => r.status === "imported" || r.status === "already_imported")
          .map((r) => r.messageId),
      );
      if (handledIds.size > 0) {
        setSelected(
          (current) => new Set([...current].filter((id) => !handledIds.has(id))),
        );
      }

      let refreshError = "";
      if (importedCount > 0) {
        try {
          await onImported?.();
        } catch (refreshErr) {
          refreshError = `Dashboard refresh failed: ${refreshErr.message}`;
        }
      }

      if (importedCount > 0) {
        toastNotifications.emailsImported(importedCount);
      }
      if (failedCount > 0) {
        toastNotifications.emailImportFailed(selected.size > 1);
      }

      const emailById = new Map(emails.map((m) => [m.id, m]));
      const failureDetails = failedItems.map((item) => {
        const subject = emailById.get(item.messageId)?.subject || item.messageId;
        return `${subject}: ${item.error || "Failed to import"}`;
      });

      if (failedCount === 0 && alreadyImportedCount === 0 && !refreshError && importedCount > 0) {
        onClose();
        return;
      }

      setImportFeedback({
        imported: importedCount,
        alreadyImported: alreadyImportedCount,
        failed: failedCount,
        failureDetails,
      });
      if (refreshError) {
        setError(refreshError);
      }
    } catch (importErr) {
      setError(importErr.message || "Failed to import selected emails.");
      toastNotifications.emailImportFailed(selected.size > 1);
    } finally {
      importingRef.current = false;
      setImporting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={() => !importing && onClose()}
    >
      <div
        className="modal import-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="import-title">Import from Gmail</h2>
          <button
            type="button"
            className="icon-button modal-close"
            onClick={onClose}
            disabled={importing}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {connected && sortedEmails.length > 0 && (
          <label className="select-all-row">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} />
            <span>Select all ({sortedEmails.length})</span>
          </label>
        )}

        <div className="modal-body">
          {loading && <p>Checking Gmail connection...</p>}

          {!loading && !connected && statusError && (
            <div className="modal-center">
              <p className="modal-error" role="alert">{statusError}</p>
              <button type="button" className="secondary-button" onClick={refresh}>
                Retry connection check
              </button>
              <button type="button" className="primary-button" onClick={connect}>
                Reconnect Gmail
              </button>
            </div>
          )}

          {!loading && !connected && !statusError && (
            <div className="modal-center">
              <p>{statusMessage || "Connect your Gmail to choose emails to import."}</p>
              {connectionError && (
                <p className="modal-error" role="alert">{connectionError}</p>
              )}
              <button
                type="button"
                className="primary-button"
                onClick={connect}
              >
                Connect Gmail
              </button>
            </div>
          )}

          {connected && fetching && <p>Loading recent emails...</p>}

          {connected && !fetching && sortedEmails.length === 0 && !error && (
            <p>No emails found.</p>
          )}

          {connected && (
            <p className="gmail-import-note">
              Import saves the full readable email body to each project source.
            </p>
          )}

          {importFeedback && (
            <div className={importFeedback.failed > 0 ? "modal-error" : "gmail-import-note"} role="status">
              <p>
                Imported: {importFeedback.imported} · Already imported:{" "}
                {importFeedback.alreadyImported} · Failed: {importFeedback.failed}
              </p>
              {importFeedback.failureDetails.length > 0 && (
                <ul>
                  {importFeedback.failureDetails.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {error && <p className="modal-error" role="alert">{error}</p>}

          {sortedEmails.map((m) => (
            <label
              key={m.id}
              className={`email-row ${selected.has(m.id) ? "is-selected" : ""}`}
            >
              <input
                type="checkbox"
                checked={selected.has(m.id)}
                onChange={() => toggle(m.id)}
              />
              <div className="email-content">
                <div className="email-top">
                  <strong className="email-subject">
                    {m.subject || "(no subject)"}
                  </strong>
                  <span className="email-date">
                    {m.date ? new Date(m.date).toLocaleDateString() : ""}
                  </span>
                </div>
                <div className="email-from">{m.from}</div>
                <div className="email-snippet">{m.snippet}</div>
              </div>
            </label>
          ))}
        </div>

        {connected && (
          <div className="modal-footer">
            <span>{selected.size} selected</span>
            <button
              type="button"
              className="primary-button"
              disabled={selected.size === 0 || importing}
              onClick={handleImport}
            >
              {importing ? "Importing..." : `Import${selected.size ? ` (${selected.size})` : ""}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
