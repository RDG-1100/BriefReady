import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { PROJECT_STATUSES } from "../data/projectConstants";
import { ApiRequestError } from "../services/apiClient";
import { formatProjectDate, projectService } from "../services/projectService";
import ClarificationEmailModal from "../components/gmail/ClarificationEmailModal";

const CLARIFICATION_DRAFT_SESSION_KEY = "briefready:clarification-email-draft";
const CLARIFICATION_DRAFT_MAX_AGE = 15 * 60 * 1000;

function readStoredClarificationDraft(projectId) {
  try {
    const stored = JSON.parse(
      window.sessionStorage.getItem(CLARIFICATION_DRAFT_SESSION_KEY) || "null",
    );
    if (
      !stored ||
      stored.projectId !== projectId ||
      !Number.isFinite(stored.savedAt) ||
      Date.now() - stored.savedAt > CLARIFICATION_DRAFT_MAX_AGE ||
      !["connect", "send"].includes(stored.authorizationType) ||
      typeof stored.draft?.to !== "string" ||
      typeof stored.draft?.subject !== "string" ||
      typeof stored.draft?.body !== "string"
    ) {
      return null;
    }

    return {
      draft: stored.draft,
      authorizationType: stored.authorizationType,
    };
  } catch {
    return null;
  }
}

function clearStoredClarificationDraft() {
  try {
    window.sessionStorage.removeItem(CLARIFICATION_DRAFT_SESSION_KEY);
  } catch {
    return;
  }
}

const BRIEF_SECTIONS = [
  ["overview", "Overview"],
  ["goals", "Goals"],
  ["scope", "Scope"],
  ["constraints", "Constraints"],
  ["timeline", "Timeline"],
  ["budget", "Budget"],
  ["assumptions", "Assumptions"],
  ["openQuestions", "Open Questions"],
];

function hasBriefContent(value) {
  return Array.isArray(value)
    ? value.length > 0
    : typeof value === "string" && value.trim().length > 0;
}

function getPrefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true
  );
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}

function BriefContent({ value }) {
  if (Array.isArray(value)) {
    return (
      <ul>
        {value.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
      </ul>
    );
  }
  return typeof value === "string" && value.trim() ? <p>{value}</p> : null;
}

export default function ProjectBriefPage({
  projects,
  projectsLoading,
  projectsError,
  projectId,
  onSelectProject,
}) {
  const { getToken } = useAuth();
  const [restoredClarificationState] = useState(() =>
    readStoredClarificationDraft(projectId),
  );
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [clarificationDraft, setClarificationDraft] = useState(
    restoredClarificationState?.draft ?? null,
  );
  const [authorizationReturn, setAuthorizationReturn] = useState(
    restoredClarificationState?.authorizationType ?? "",
  );
  const [clarificationDraftProjectId, setClarificationDraftProjectId] =
    useState(restoredClarificationState ? projectId : "");
  const [isGeneratingClarification, setIsGeneratingClarification] =
    useState(false);
  const [isEmailSending, setIsEmailSending] = useState(false);
  const [clarificationError, setClarificationError] = useState("");
  const [clarificationNotice, setClarificationNotice] = useState("");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    getPrefersReducedMotion,
  );
  const generationRequestRef = useRef(0);
  const generationActiveRef = useRef(false);
  const previousProjectIdRef = useRef(projectId);

  const analysedProjects = useMemo(
    () => projects.filter((project) => project.status === PROJECT_STATUSES.ANALYSED),
    [projects],
  );
  const selectedProject = analysedProjects.find((project) => project.id === projectId);
  const populatedSections = BRIEF_SECTIONS.filter(([key]) =>
    hasBriefContent(brief?.content?.[key]),
  );
  const checklist = Array.isArray(brief?.checklist) ? brief.checklist : [];

  useEffect(() => {
    clearStoredClarificationDraft();
  }, []);

  useEffect(
    () => () => {
      generationRequestRef.current += 1;
      generationActiveRef.current = false;
    },
    [],
  );

  useEffect(() => {
    if (previousProjectIdRef.current === projectId) return;
    previousProjectIdRef.current = projectId;
    generationRequestRef.current += 1;
    generationActiveRef.current = false;
    setIsGeneratingClarification(false);
    setIsEmailSending(false);
    setClarificationError("");
    setClarificationNotice("");
    setAuthorizationReturn("");
    setClarificationDraft(null);
    setClarificationDraftProjectId("");

    const restored = readStoredClarificationDraft(projectId);
    if (restored) {
      setClarificationDraft(restored.draft);
      setAuthorizationReturn(restored.authorizationType);
      setClarificationDraftProjectId(projectId);
    }
    clearStoredClarificationDraft();
  }, [projectId]);

  const handleGenerateClarification = useCallback(async () => {
    if (generationActiveRef.current) return;
    generationActiveRef.current = true;
    const requestId = generationRequestRef.current + 1;
    generationRequestRef.current = requestId;
    setIsGeneratingClarification(true);
    setClarificationError("");
    setClarificationNotice("");

    try {
      const draft = await projectService.generateClarificationEmail(
        getToken,
        projectId,
      );
      if (generationRequestRef.current !== requestId) return;
      if (
        !draft ||
        typeof draft.to !== "string" ||
        typeof draft.canSend !== "boolean" ||
        !Number.isInteger(draft.unresolvedCount)
      ) {
        throw new Error("The clarification email API returned an invalid draft.");
      }

      if (draft.needsClarification === false || draft.unresolvedCount === 0) {
        setClarificationNotice(
          draft.message || "No new clarification email is needed.",
        );
        return;
      }
      if (
        typeof draft.subject !== "string" ||
        typeof draft.body !== "string" ||
        !draft.subject.trim() ||
        !draft.body.trim()
      ) {
        throw new Error("The clarification email API returned an incomplete draft.");
      }

      setAuthorizationReturn("");
      setClarificationDraft(draft);
      setClarificationDraftProjectId(projectId);
    } catch (requestError) {
      if (generationRequestRef.current === requestId) {
        setClarificationError(
          requestError.message || "Unable to draft a clarification email.",
        );
      }
    } finally {
      if (generationRequestRef.current === requestId) {
        generationActiveRef.current = false;
        setIsGeneratingClarification(false);
      }
    }
  }, [getToken, projectId]);

  const cancelClarificationGeneration = useCallback(() => {
    generationRequestRef.current += 1;
    generationActiveRef.current = false;
    setIsGeneratingClarification(false);
  }, []);

  const handleAuthorizationStart = useCallback(
    (authorizationType, draft) => {
      try {
        window.sessionStorage.setItem(
          CLARIFICATION_DRAFT_SESSION_KEY,
          JSON.stringify({
            projectId,
            draft: {
              to: draft.to,
              subject: draft.subject,
              body: draft.body,
              unresolvedCount: clarificationDraft?.unresolvedCount,
            },
            authorizationType,
            savedAt: Date.now(),
          }),
        );
        return true;
      } catch {
        return false;
      }
    },
    [clarificationDraft, projectId],
  );

  const handleAuthorizationFailure = useCallback(() => {
    clearStoredClarificationDraft();
  }, []);

  const handleAuthorizationReturnHandled = useCallback(() => {
    setAuthorizationReturn("");
  }, []);

  const closeClarificationComposer = useCallback(() => {
    if (isEmailSending) return;
    setClarificationDraft(null);
    setClarificationDraftProjectId("");
    setAuthorizationReturn("");
    setClarificationError("");
    clearStoredClarificationDraft();
  }, [isEmailSending]);

  const handleClarificationSent = useCallback(() => {
    setClarificationDraft(null);
    setClarificationDraftProjectId("");
    setAuthorizationReturn("");
    setClarificationError("");
    setClarificationNotice("Clarification email sent successfully.");
    clearStoredClarificationDraft();
  }, []);

  const handleEmailSendingChange = useCallback((sending) => {
    setIsEmailSending(sending);
  }, []);

  const handleDownloadPdf = () => {
    if (!brief) return;

    const sectionsHtml = populatedSections
      .map(([key, title]) => {
        const val = brief.content[key];
        const bodyHtml = Array.isArray(val)
          ? `<ul>${val.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
          : `<p>${escapeHtml(val)}</p>`;
        return `<section class="section"><h3>${escapeHtml(title)}</h3>${bodyHtml}</section>`;
      })
      .join("");

    const checklistHtml =
      checklist.length > 0
        ? `<section class="section"><h3>Checklist</h3><ul>${checklist
            .map((item) => `<li>${escapeHtml(item.text)}</li>`)
            .join("")}</ul></section>`
        : "";

    const printWindow = window.open("", "_blank", "width=850,height=900");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(selectedProject?.name || "Project Brief")} — BriefReady</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 36px; line-height: 1.55; }
            .header { border-bottom: 2px solid #e5e7eb; padding-bottom: 12px; margin-bottom: 22px; }
            .header h1 { font-size: 20px; margin: 0 0 4px; }
            .header p { font-size: 13px; color: #6b7280; margin: 0; }
            .section { margin-bottom: 18px; }
            .section h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.4px; color: #1f2937; margin: 0 0 6px; }
            .section p, .section li { font-size: 13.5px; color: #374151; margin: 0; }
            .section ul { padding-left: 18px; margin: 4px 0 0; }
            .section li { margin-bottom: 4px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${escapeHtml(selectedProject?.name || "Project Brief")}</h1>
            <p>Generated by BriefReady${
              selectedProject?.clientEmail ? ` · Client: ${escapeHtml(selectedProject.clientEmail)}` : ""
            }</p>
          </div>
          ${sectionsHtml}
          ${checklistHtml}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mediaQuery) return undefined;

    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setBrief(null);
    setError("");

    projectService
      .getBriefByProject(getToken, projectId)
      .then((result) => {
        if (!active) return;
        if (result?.projectId !== projectId) {
          throw new Error("The saved brief does not match the selected project.");
        }
        setBrief(result);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError instanceof ApiRequestError && requestError.status === 404) {
          setBrief(null);
          return;
        }
        setError(requestError.message || "Unable to load the saved brief.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [getToken, projectId]);

  return (
    <main className="project-page brief-page workspace-page">
      <header className="project-page-heading workspace-page-heading">
        <div>
          <h1>Project Brief</h1>
          {selectedProject?.name && <p>{selectedProject.name}</p>}
        </div>
      </header>

      <div className="analysis-master-detail">
        <section className="client-email-list" aria-labelledby="brief-projects-heading">
          <div className="project-panel-heading">
            <h2 id="brief-projects-heading">Client Emails</h2>
            <span>{projectsLoading ? "—" : analysedProjects.length}</span>
          </div>
          <div className="client-email-rows">
            {projectsLoading ? (
              <p className="client-email-empty-message">Loading client emails...</p>
            ) : projectsError ? (
              <p className="client-email-empty-message" role="alert">{projectsError}</p>
            ) : analysedProjects.length === 0 ? (
              <p className="client-email-empty-message">No analysed projects found.</p>
            ) : (
              analysedProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  disabled={isEmailSending}
                  className={`client-email-row${project.id === projectId ? " is-selected" : ""}`}
                  aria-pressed={project.id === projectId}
                  onClick={() => onSelectProject(project.id)}
                >
                  <span className="client-email-row-top">
                    <strong>{project.name}</strong>
                  </span>
                  <span className="client-email-sender">
                    {project.clientEmail || project.client || "—"}
                  </span>
                  <span className="client-email-row-meta">
                    <span>{project.client || "—"}</span>
                    <time dateTime={project.createdAt || undefined}>
                      {formatProjectDate(project.createdAt)}
                    </time>
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        <div className="analysis-detail-column">
          <div className="brief-overview-wrapper">
            {!prefersReducedMotion && (
              <img
                className="brief-animation"
                src="/animations/matte.webp"
                alt="Character working on a laptop"
              />
            )}
            <section className="project-detail-card brief-saved-card" aria-labelledby="saved-brief-heading">
              <div className="project-panel-heading">
                <h2 id="saved-brief-heading">Saved Brief</h2>
              </div>
              <div className="saved-brief-content" aria-busy={isLoading}>
                {clarificationNotice && (
                  <p className="project-page-success" role="status" aria-live="polite">
                    {clarificationNotice}
                  </p>
                )}
                {clarificationError && (
                  <p className="project-page-error" role="alert">
                    {clarificationError}
                  </p>
                )}
                {isLoading ? (
                  <p className="brief-status" role="status">Loading saved brief...</p>
                ) : error ? (
                  <p className="project-page-error" role="alert">{error}</p>
                ) : !brief ? (
                  <p className="brief-status">No saved brief is available for this project.</p>
                ) : populatedSections.length === 0 && checklist.length === 0 ? (
                  <p className="brief-status">No saved brief content is available.</p>
                ) : (
                  <>
                    <div className="saved-brief-sections">
                      {populatedSections.map(([key, title]) => (
                        <section className="brief-section" key={key}>
                          <h3>{title}</h3>
                          <BriefContent value={brief.content[key]} />
                        </section>
                      ))}
                      {checklist.length > 0 && (
                        <section className="brief-section brief-section-checklist">
                          <h3>Checklist</h3>
                          <ul>
                            {checklist.map((item) => <li key={item.id}>{item.text}</li>)}
                          </ul>
                        </section>
                      )}
                    </div>

                    <div className="brief-action-row">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={handleGenerateClarification}
                        disabled={isGeneratingClarification}
                      >
                        {isGeneratingClarification
                          ? "Drafting..."
                          : "Draft Clarification Email"}
                      </button>
                      {isGeneratingClarification && (
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={cancelClarificationGeneration}
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        style={{
                          padding: "7px 14px",
                          fontSize: "0.85rem",
                          fontWeight: 600,
                          borderRadius: "8px",
                          border: "1px solid rgba(255, 107, 43, 0.45)",
                          background: "rgba(255, 107, 43, 0.14)",
                          color: "#ff8552",
                          cursor: "pointer",
                        }}
                      >
                        Download Brief (PDF)
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
      {clarificationDraft && clarificationDraftProjectId === projectId && (
        <ClarificationEmailModal
          key={projectId}
          projectId={projectId}
          draft={clarificationDraft}
          authorizationReturn={authorizationReturn}
          onAuthorizationStart={handleAuthorizationStart}
          onAuthorizationFailure={handleAuthorizationFailure}
          onAuthorizationReturnHandled={handleAuthorizationReturnHandled}
          onClose={closeClarificationComposer}
          onSent={handleClarificationSent}
          onSendingChange={handleEmailSendingChange}
        />
      )}
    </main>
  );
}