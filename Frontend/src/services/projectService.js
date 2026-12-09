import { PROJECT_STATUSES } from "../data/projectConstants";
import { apiRequest } from "./apiClient";

// Backend status -> dashboard status
const STATUS_MAP = {
  DRAFT: PROJECT_STATUSES.NOT_ANALYSED ?? "Not Analysed",
  ANALYSED: PROJECT_STATUSES.NEEDS_CLARIFICATION,
  BRIEFED: PROJECT_STATUSES.READY_FOR_BRIEF,
  ARCHIVED: PROJECT_STATUSES.READY_FOR_BRIEF,
};

const getProjects = async (getToken) => {
  const { data } = await apiRequest(getToken, "/projects?limit=100");
  return data.map((p) => ({
    id: p.id,
    name: p.title,
    client: p.clientName,
    clientEmail: p.clientEmail,
    subject: p.originalSubject,
    dateImported: p.createdAt,
    updatedAt: p.updatedAt,
    status: STATUS_MAP[p.status] ?? p.status,
  }));
};

const createProject = (getToken, project) =>
  apiRequest(getToken, "/projects", {
    method: "POST",
    body: JSON.stringify(project),
  });

const createSource = (getToken, projectId, source) =>
  apiRequest(getToken, `/projects/${encodeURIComponent(projectId)}/sources`, {
    method: "POST",
    body: JSON.stringify(source),
  });

export const projectService = {
  getProjects,
  createProject,
  createSource,
};