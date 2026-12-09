import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { ApiRequestError } from "../services/apiClient";
import { projectService } from "../services/projectService";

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

function BriefContent({ value }) {
  if (Array.isArray(value)) {
    return value.length > 0 ? (
      <ul>{value.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
    ) : null;
  }
  return typeof value === "string" && value.trim() ? <p>{value}</p> : null;
}

export default function ProjectBriefPage({ project, projectId, onBack }) {
  const { getToken } = useAuth();
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    projectService
      .getBriefByProject(getToken, projectId)
      .then((result) => {
        if (active) setBrief(result);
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
    <main className="project-page brief-page">
      <button className="nav-link-button project-back-link" type="button" onClick={onBack}>
        ← Overview
      </button>

      <header className="project-page-heading brief-page-heading">
        <div>
          <h1>Project Brief</h1>
          {project?.name && <p>{project.name}</p>}
        </div>
      </header>

      {isLoading && (
        <div className="brief-loading" role="status" aria-label="Loading saved brief" />
      )}
      {error && <p className="project-page-error" role="alert">{error}</p>}

      <section className="saved-brief-grid" aria-label="Saved project brief">
        {BRIEF_SECTIONS.map(([key, title]) => (
          <article className="brief-content-card" key={key}>
            <h2>{title}</h2>
            <BriefContent value={brief?.content?.[key]} />
          </article>
        ))}
        <article className="brief-content-card brief-checklist-card">
          <h2>Checklist</h2>
          {brief?.checklist?.length > 0 && (
            <ul>
              {brief.checklist.map((item) => <li key={item.id}>{item.text}</li>)}
            </ul>
          )}
        </article>
      </section>
    </main>
  );
}
