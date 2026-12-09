import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { useGmail } from "../../hooks/useGmail";

const API = import.meta.env.VITE_API_URL;

// Set to true while the DB isn't ready: the Import button will just
// simulate success so you can test the full UI flow.
const SIMULATE_IMPORT = true;

export default function ImportGmailModal({ onClose, onImported }) {
  const { getToken } = useAuth();
  const { connected, loading, connect } = useGmail();
  const [emails, setEmails] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [fetching, setFetching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  async function api(path, options = {}) {
    const token = await getToken();
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  useEffect(() => {
    if (!connected) return;
    setFetching(true);
    api("/gmail/messages?limit=20")
      .then((d) => setEmails(d.data))
      .catch((e) => setError(e.message))
      .finally(() => setFetching(false));
  }, [connected]);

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
    try {
      if (!SIMULATE_IMPORT) {
        await api("/gmail/import", {
          method: "POST",
          body: JSON.stringify({ messageIds: [...selected] }),
        });
      }
      await onImported?.();
      onClose();
    } catch (e) {
      setError(e.message);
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
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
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

          {!loading && !connected && (
            <div className="modal-center">
              <p>Connect your Gmail to choose emails to import.</p>
              <button type="button" className="primary-button" onClick={connect}>
                Connect Gmail
              </button>
            </div>
          )}

          {connected && fetching && <p>Loading recent emails...</p>}

          {connected && !fetching && sortedEmails.length === 0 && !error && (
            <p>No emails found.</p>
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