import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { PROJECT_STATUSES } from "../data/projectConstants";
import { formatProjectDate, projectService } from "../services/projectService";

const FILTERS = [
  { label: "Total Projects", value: "all" },
  { label: "Analysis Pending", value: PROJECT_STATUSES.ANALYSIS_PENDING },
  { label: "Analysed Projects", value: PROJECT_STATUSES.ANALYSED },
];

export default function AnalysisPendingPage({
  projects,
  isLoading,
  projectsError,
  selectedProjectId,
}) {
  const { getToken } = useAuth();
  const [activeFilter, setActiveFilter] = useState(PROJECT_STATUSES.ANALYSIS_PENDING);
  const [selectedId, setSelectedId] = useState(selectedProjectId ?? null);
  const [missingCounts, setMissingCounts] = useState({});
  const [countError, setCountError] = useState("");
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState("");

  // AI Analysis States (Component ke andar)
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState("");

  const counts = useMemo(
    () => ({
      all: projects.length,
      [PROJECT_STATUSES.ANALYSIS_PENDING]: projects.filter(
        (project) => project.status === PROJECT_STATUSES.ANALYSIS_PENDING,
      ).length,
      [PROJECT_STATUSES.ANALYSED]: projects.filter(
        (project) => project.status === PROJECT_STATUSES.ANALYSED,
      ).length,
    }),
    [projects],
  );

  const visibleProjects = useMemo(
    () =>
      activeFilter === "all"
        ? projects
        : projects.filter((project) => project.status === activeFilter),
    [activeFilter, projects],
  );

  const selectedProject = visibleProjects.find((project) => project.id === selectedId);

  useEffect(() => {
    if (!selectedProject) {
      setSelectedId(visibleProjects[0]?.id ?? null);
    }
  }, [selectedProject, visibleProjects]);

  // Email change hone par purana AI output reset karein aur existing analysis check karein
  useEffect(() => {
    setAiAnalysis(null);
    setAiError("");
    setIsAnalyzing(false);

    if (!selectedProject?.id) return;

    let active = true;
    projectService
      .getLatestProjectAnalysis?.(getToken, selectedProject.id)
      .then((data) => {
        if (active && data && data.status === "DONE") {
          setAiAnalysis(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [getToken, selectedProject?.id]);

  // Run AI Analysis + Poll until status === "DONE"
  const handleAnalyzeClick = async () => {
    if (!selectedProject?.id) return;
    setIsAnalyzing(true);
    setAiError("");

    try {
      const created = await projectService.runProjectAnalysis(
        getToken,
        selectedProject.id,
        selectedEmail?.id ? [selectedEmail.id] : undefined,
      );

      const analysisId = created.analysisId || created.id;
      if (!analysisId) {
        setAiAnalysis(created);
        setIsAnalyzing(false);
        return;
      }

      // Background job complete hone tak poll karein
      let attempts = 0;
      const maxAttempts = 20;
      const poll = async () => {
        attempts += 1;
        const result = await projectService.getAnalysisById(getToken, analysisId);

        if (result.status === "DONE") {
          setAiAnalysis(result);
          setIsAnalyzing(false);
        } else if (result.status === "FAILED") {
          setAiError(result.error || "Gemini analysis failed.");
          setIsAnalyzing(false);
        } else if (attempts < maxAttempts) {
          setTimeout(poll, 1500);
        } else {
          setAiError("Analysis timed out. Please try again.");
          setIsAnalyzing(false);
        }
      };

      setTimeout(poll, 1500);
    } catch (err) {
      setAiError(err?.message || "Failed to start AI analysis.");
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    if (!selectedProject) {
      setSelectedEmail(null);
      setEmailLoading(false);
      setEmailError("");
      return undefined;
    }

    let active = true;
    setSelectedEmail(null);
    setEmailLoading(true);
    setEmailError("");

    projectService
      .getProjectSources(getToken, selectedProject.id)
      .then((sources) => {
        if (!active) return;
        const matchingSources = sources.filter(
          (source) =>
            (!selectedProject.subject || source.subject === selectedProject.subject) &&
            (!selectedProject.clientEmail || source.sender === selectedProject.clientEmail),
        );
        const email =
          matchingSources[matchingSources.length - 1] ||
          sources[sources.length - 1] ||
          null;
        setSelectedEmail(email);
      })
      .catch((error) => {
        if (active) setEmailError(error.message || "Unable to load the selected email.");
      })
      .finally(() => {
        if (active) setEmailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [getToken, selectedProject]);

  useEffect(() => {
    let active = true;
    const projectsWithAnalysis = projects.filter(
      (project) =>
        project.status === PROJECT_STATUSES.ANALYSIS_PENDING &&
        project.backendStatus === "ANALYSED",
    );

    if (projectsWithAnalysis.length === 0) {
      setMissingCounts({});
      setCountError("");
      return () => {
        active = false;
      };
    }

    setMissingCounts({});
    setCountError("");

    Promise.all(
      projectsWithAnalysis.map(async (project) => ({
        id: project.id,
        count: await projectService.getMissingDetailCount(getToken, project.id),
      })),
    )
      .then((results) => {
        if (!active) return;
        setMissingCounts(
          Object.fromEntries(
            results
              .filter(({ count }) => count !== null)
              .map(({ id, count }) => [id, count]),
          ),
        );
        setCountError("");
      })
      .catch((error) => {
        if (!active) return;
        setCountError(error.message || "Unable to load missing-detail counts.");
      });

    return () => {
      active = false;
    };
  }, [getToken, projects]);

  const confirmedItems = aiAnalysis?.requirements?.filter((r) => r.type === "CONFIRMED") || [];
  const unclearItems = aiAnalysis?.requirements?.filter((r) => r.type === "UNCLEAR") || [];
  const missingItems = aiAnalysis?.requirements?.filter((r) => r.type === "MISSING") || [];

  return (
    <main className="project-page workspace-page">
      <header className="project-page-heading workspace-page-heading">
        <div>
          <h1>Analysis Pending</h1>
          <p>Client emails awaiting analysis by BriefReady AI.</p>
        </div>
        <div className="project-status-tabs" role="group" aria-label="Project status filters">
          {FILTERS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              className={activeFilter === value ? "is-active" : ""}
              aria-pressed={activeFilter === value}
              onClick={() => setActiveFilter(value)}
            >
              {label}
              <span>{isLoading ? "—" : counts[value]}</span>
            </button>
          ))}
        </div>
      </header>

      {countError && <p className="project-page-error" role="alert">{countError}</p>}
      {projectsError && <p className="project-page-error" role="alert">{projectsError}</p>}

      <div className="analysis-master-detail">
        <section className="client-email-list" aria-labelledby="client-emails-heading">
          <div className="project-panel-heading">
            <h2 id="client-emails-heading">Client Emails</h2>
            <span>{isLoading ? "—" : visibleProjects.length}</span>
          </div>
          <div className="client-email-rows">
            {!isLoading &&
              visibleProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  className={`client-email-row${project.id === selectedId ? " is-selected" : ""}`}
                  aria-pressed={project.id === selectedId}
                  onClick={() => setSelectedId(project.id)}
                >
                  <span className="client-email-row-top">
                    <strong>{project.name}</strong>
                    {missingCounts[project.id] !== undefined && (
                      <span className="missing-detail-count">{missingCounts[project.id]}</span>
                    )}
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
              ))}
            {isLoading ? (
              <p className="client-email-empty-message">Loading client emails...</p>
            ) : !projectsError && visibleProjects.length === 0 ? (
              <p className="client-email-empty-message">No client emails found.</p>
            ) : null}
          </div>
        </section>

        <div
          className="analysis-detail-column"
          data-selected-project-id={selectedProject?.id ?? ""}
          aria-label={
            selectedProject
              ? `Details for ${selectedProject.name}`
              : "Selected email details"
          }
        >
          <section
            className="project-detail-card email-preview-card"
            aria-labelledby="email-preview-heading"
            aria-busy={emailLoading}
          >
            <div className="project-panel-heading">
              <h2 id="email-preview-heading">Email Preview</h2>
            </div>
            <div className="email-preview-content">
              <dl className="email-preview-metadata">
                <div>
                  <dt>Subject</dt>
                  <dd>{selectedEmail?.subject || selectedProject?.subject || "—"}</dd>
                </div>
                <div>
                  <dt>Sender</dt>
                  <dd>{selectedEmail?.sender || selectedProject?.clientEmail || "—"}</dd>
                </div>
                <div>
                  <dt>Timestamp</dt>
                  <dd>{formatEmailTimestamp(selectedEmail?.receivedAt)}</dd>
                </div>
              </dl>
              {emailError && <p className="email-preview-error" role="alert">{emailError}</p>}
              <div className="email-preview-body" aria-label="Selected email body">
                {selectedEmail?.body || ""}
              </div>
            </div>
          </section>

          <section className="project-detail-card" aria-labelledby="ai-analysis-heading">
            <div
              className="project-panel-heading"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <h2 id="ai-analysis-heading">BriefReady AI Analysis</h2>
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing || !selectedProject || !selectedEmail}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  cursor: isAnalyzing ? "not-allowed" : "pointer",
                  fontWeight: 600,
                }}
              >
                {isAnalyzing ? "Analyzing..." : aiAnalysis ? "Re-analyze" : "Run AI Analysis"}
              </button>
            </div>

            <div className="empty-detail-content" style={{ padding: "1rem", display: "block" }}>
              {aiError && (
                <p className="email-preview-error" role="alert">
                  {aiError}
                </p>
              )}

              {!aiAnalysis && !isAnalyzing && !aiError && (
                <p style={{ opacity: 0.7 }}>
                  Click "Run AI Analysis" to extract Confirmed, Unclear, and Missing requirements.
                </p>
              )}

              {isAnalyzing && (
                <p style={{ opacity: 0.85 }}>
                  Running BriefReady AI on this email... Please wait a few seconds.
                </p>
              )}

              {aiAnalysis && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {aiAnalysis.summary && (
                    <div>
                      <strong>Summary:</strong>
                      <p style={{ marginTop: "4px", opacity: 0.9 }}>{aiAnalysis.summary}</p>
                    </div>
                  )}

                  <div>
                    <h4 style={{ color: "#4ade80", marginBottom: "6px" }}>
                      Confirmed Requirements ({confirmedItems.length})
                    </h4>
                    {confirmedItems.length === 0 ? (
                      <p style={{ opacity: 0.6 }}>None explicitly confirmed.</p>
                    ) : (
                      <ul style={{ paddingLeft: "1.2rem" }}>
                        {confirmedItems.map((item) => (
                          <li key={item.id} style={{ marginBottom: "6px" }}>
                            <strong>{item.text}</strong>
                            {item.sourceQuote && (
                              <div style={{ fontSize: "0.85rem", opacity: 0.75 }}>
                                Evidence: "{item.sourceQuote}"
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h4 style={{ color: "#fbbf24", marginBottom: "6px" }}>
                      Unclear / Ambiguous ({unclearItems.length})
                    </h4>
                    {unclearItems.length === 0 ? (
                      <p style={{ opacity: 0.6 }}>No ambiguous terms detected.</p>
                    ) : (
                      <ul style={{ paddingLeft: "1.2rem" }}>
                        {unclearItems.map((item) => (
                          <li key={item.id} style={{ marginBottom: "6px" }}>
                            <strong>{item.text}</strong>
                            {item.reason && <span> — {item.reason}</span>}
                            {item.sourceQuote && (
                              <div style={{ fontSize: "0.85rem", opacity: 0.75 }}>
                                Quote: "{item.sourceQuote}"
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h4 style={{ color: "#f87171", marginBottom: "6px" }}>
                      Missing Decisions ({missingItems.length})
                    </h4>
                    {missingItems.length === 0 ? (
                      <p style={{ opacity: 0.6 }}>No critical missing decisions.</p>
                    ) : (
                      <ul style={{ paddingLeft: "1.2rem" }}>
                        {missingItems.map((item) => (
                          <li key={item.id} style={{ marginBottom: "6px" }}>
                            <strong>{item.text}</strong>
                            {item.reason && <span> — {item.reason}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <h4 style={{ color: "#60a5fa", margin: 0 }}>
                        Client Questions ({aiAnalysis.questions?.length || 0})
                      </h4>
                      {aiAnalysis.questions?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const text = aiAnalysis.questions
                              .map((q, idx) => `${idx + 1}. ${q.text}`)
                              .join("\n");
                            navigator.clipboard.writeText(text);
                          }}
                          style={{ padding: "4px 10px", fontSize: "0.8rem", cursor: "pointer" }}
                        >
                          Copy Questions
                        </button>
                      )}
                    </div>
                    <ul style={{ paddingLeft: "1.2rem" }}>
                      {aiAnalysis.questions?.map((q) => (
                        <li key={q.id} style={{ marginBottom: "6px" }}>
                          {q.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="project-follow-up" aria-label="Follow-up input and action area">
            <textarea aria-label="Follow-up input" disabled />
            <button className="icon-button" type="button" aria-label="Follow-up action" disabled />
          </section>
        </div>
      </div>
    </main>
  );
}

function formatEmailTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}