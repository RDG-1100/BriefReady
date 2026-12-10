import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { PROJECT_STATUSES } from "../data/projectConstants";
import { ApiRequestError } from "../services/apiClient";
import { formatProjectDate, projectService } from "../services/projectService";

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
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    getPrefersReducedMotion,
  );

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
                {isLoading ? (
                  <p className="brief-status" role="status">Loading saved brief...</p>
                ) : error ? (
                  <p className="project-page-error" role="alert">{error}</p>
                ) : !brief ? (
                  <p className="brief-status">No saved brief is available for this project.</p>
                ) : populatedSections.length === 0 && checklist.length === 0 ? (
                  <p className="brief-status">No saved brief content is available.</p>
                ) : (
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
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
