import { useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { projectService } from "../../services/projectService";

export default function PasteEmailModal({ onClose, onCreated }) {
  const { getToken } = useAuth();
  const submittingRef = useRef(false);
  const [clientEmail, setClientEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!body.trim()) {
      setError("Email body is required.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const cleanSubject = subject.trim();
      const project = await projectService.createProject(getToken, {
        title: cleanSubject.slice(0, 200) || "Pasted Email Request",
        source: {
          body: body.trim(),
          subject: cleanSubject || null,
          sender: clientEmail.trim() || null,
        },
      });
      if (!project?.id) {
        throw new Error("The project API did not return a project ID.");
      }

      await onCreated?.();
      onClose();
    } catch (requestError) {
      setError(requestError.message || "Unable to create the project.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={() => !submitting && onClose()}
    >
      <section
        className="modal paste-email-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="paste-email-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="paste-email-title">Paste Email</h2>
            <p>Add a client request to your projects.</p>
          </div>
          <button
            type="button"
            className="icon-button modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="paste-email-fields">
            <label className="paste-email-field">
              <span>Client email <span className="field-optional">(optional)</span></span>
              <input
                type="email"
                maxLength={320}
                value={clientEmail}
                onChange={(event) => setClientEmail(event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
              />
            </label>
            <label className="paste-email-field">
              <span>Email subject <span className="field-optional">(optional)</span></span>
              <input
                type="text"
                maxLength={500}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Project request"
              />
            </label>
            <label className="paste-email-field">
              <span>Email body <span className="field-required">(required)</span></span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Paste the client email here..."
                maxLength={50000}
                rows={8}
                required
              />
            </label>
          </div>

          {error && <p className="modal-error paste-email-error" role="alert">{error}</p>}

          <div className="modal-footer paste-email-footer">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={submitting || !body.trim()}
            >
              {submitting ? "Adding..." : "Add Project"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
