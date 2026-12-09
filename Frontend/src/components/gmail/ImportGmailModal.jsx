import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { useGmail } from "../../hooks/useGmail";
import { apiRequest } from "../../services/apiClient";
import { projectService } from "../../services/projectService";

function getClientName(from) {
  const sender = from?.trim() || "";
  return sender.match(/^"?([^"<]+?)"?\s*<[^>]+>$/)?.[1]?.trim() || sender;
}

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
  const [projectIdsByMessage, setProjectIdsByMessage] = useState({});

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
    setImporting(true);
    setError("");
    const selectedMessages = sortedEmails.filter((message) =>
      selected.has(message.id)
    );
    let createdProjects = 0;
    const importedIds = new Set();
    const failures = [];
    for (const message of selectedMessages) {
      const subject = message.subject?.trim() || "(no subject)";
      try {
        if (!message.body?.trim()) {
          throw new Error("This email has no readable body to import.");
        }

        const senderName = getClientName(message.from);
        let projectId = projectIdsByMessage[message.id];
        if (!projectId) {
          const projectPayload = { title: subject.slice(0, 200) };
          if (senderName) projectPayload.clientName = senderName;
          if (message.fromEmail) projectPayload.clientEmail = message.fromEmail;
          const project = await projectService.createProject(getToken, projectPayload);
          createdProjects += 1;
          if (!project?.id) {
            throw new Error("The project creation response did not include an ID.");
          }
          projectId = project.id;
          setProjectIdsByMessage((current) => ({
            ...current,
            [message.id]: projectId,
          }));
        }

        await projectService.createSource(getToken, projectId, {
          subject: subject.slice(0, 500),
          body: message.body.trim(),
          sender: message.from?.slice(0, 500) || undefined,
          receivedAt: message.date || undefined,
          gmailMessageId: message.id,
        });
        importedIds.add(message.id);
        setProjectIdsByMessage((current) => {
          const next = { ...current };
          delete next[message.id];
          return next;
        });
      } catch (importError) {
        failures.push(`${subject}: ${importError.message}`);
      }
    }

    setSelected((current) =>
      new Set([...current].filter((id) => !importedIds.has(id))),
    );

    let refreshError = "";
    if (importedIds.size > 0 || createdProjects > 0) {
      try {
        await onImported?.();
      } catch (e) {
        refreshError = `Dashboard refresh failed: ${e.message}`;
      }
    }

    const summary = importedIds.size
      ? `Imported ${importedIds.size} of ${selectedMessages.length} selected email(s).`
      : "";
    const failureDetails = failures.join(" ");
    const finalMessage = [summary, failureDetails, refreshError]
      .filter(Boolean)
      .join(" ");
    setImporting(false);
    if (finalMessage) {
      setError(finalMessage);
    } else {
      onClose();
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

          {error && <p className="modal-error">{error}</p>}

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