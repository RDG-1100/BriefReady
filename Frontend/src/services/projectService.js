import { PROJECT_STATUSES } from "../data/projectConstants";

const API = import.meta.env.VITE_API_URL;

async function authFetch(path, options = {}) {
  const token = await window.Clerk?.session?.getToken();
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

// Backend status -> dashboard status
const STATUS_MAP = {
  DRAFT: PROJECT_STATUSES.NOT_ANALYSED ?? "Not Analysed",
  ANALYSED: PROJECT_STATUSES.NEEDS_CLARIFICATION,
  BRIEFED: PROJECT_STATUSES.READY_FOR_BRIEF,
  ARCHIVED: PROJECT_STATUSES.READY_FOR_BRIEF,
};

const getProjects = async () => {
  const { data } = await authFetch("/projects?limit=100");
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

export const projectService = {
  getProjects,
};