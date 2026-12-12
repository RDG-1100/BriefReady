import { PROJECT_STATUSES } from "../data/projectConstants";
import { apiRequest } from "./apiClient";

const statusByBackend = {
  ANALYSIS_PENDING: PROJECT_STATUSES.ANALYSIS_PENDING,
  ANALYSED: PROJECT_STATUSES.ANALYSED,
};

export function formatProjectDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function mapProject(project) {
  const status = statusByBackend[project.status];
  if (!status) {
    throw new Error("The projects API returned an unsupported project status.");
  }

  return {
    id: project.id,
    name: project.title,
    client: project.clientName ?? null,
    clientEmail: project.clientEmail ?? null,
    subject: project.originalSubject ?? null,
    createdAt: project.createdAt ?? null,
    updatedAt: project.updatedAt ?? null,
    importedDate: formatProjectDate(project.createdAt),
    updatedDate: formatProjectDate(project.updatedAt),
    backendStatus: project.status,
    status,
  };
}

const getDashboardData = async (getToken) => {
  const limit = 100;
  const records = [];
  let page = 1;
  let total = 0;
  let stats = null;

  do {
    const response = await apiRequest(getToken, `/projects?page=${page}&limit=${limit}`);
    if (!Array.isArray(response?.data) || !Number.isInteger(response.total)) {
      throw new Error("The projects API returned an invalid response.");
    }
    if (!stats && response.stats) {
      stats = {
        totalProjects: response.stats.totalProjects ?? response.total,
        needsAttention: response.stats.needsAttention ?? 0,
        readyForBrief: response.stats.readyForBrief ?? 0,
      };
    }
    records.push(...response.data);
    total = response.total;
    if (response.data.length === 0 && records.length < total) {
      throw new Error("The projects API returned an incomplete page.");
    }
    page += 1;
  } while (records.length < total);

  const projects = records.map(mapProject);
  return {
    projects,
    stats: stats ?? {
      totalProjects: projects.length,
      needsAttention: 0,
      readyForBrief: 0,
    },
  };
};

const getProjects = async (getToken) => {
  const { projects } = await getDashboardData(getToken);
  return projects;
};

const createProject = (getToken, project) =>
  apiRequest(getToken, "/projects", {
    method: "POST",
    body: JSON.stringify(project),
  });

const createBriefFromPaste = (getToken, email) =>
  apiRequest(getToken, "/briefs/paste", {
    method: "POST",
    body: JSON.stringify(email),
  });

const createSource = (getToken, projectId, source) =>
  apiRequest(getToken, `/projects/${encodeURIComponent(projectId)}/sources`, {
    method: "POST",
    body: JSON.stringify(source),
  });

const getMissingDetailCount = async (getToken, projectId) => {
  const path = `/projects/${encodeURIComponent(projectId)}/analyses`;
  const analysesResponse = await apiRequest(getToken, `${path}?page=1&limit=1`);
  if (!Array.isArray(analysesResponse?.data)) {
    throw new Error("The analyses API returned an invalid response.");
  }

  const latestAnalysis = analysesResponse.data[0];
  if (!latestAnalysis || latestAnalysis.status !== "DONE") return null;

  const requirementsResponse = await apiRequest(
    getToken,
    `/analyses/${encodeURIComponent(latestAnalysis.id)}/requirements?type=MISSING&page=1&limit=1`,
  );
  if (!Number.isInteger(requirementsResponse?.total)) {
    throw new Error("The requirements API returned an invalid response.");
  }
  return requirementsResponse.total;
};

const getBriefByProject = (getToken, projectId) =>
  apiRequest(getToken, `/projects/${encodeURIComponent(projectId)}/brief`);

const generateClarificationEmail = (getToken, projectId) =>
  apiRequest(
    getToken,
    `/projects/${encodeURIComponent(projectId)}/clarification-email`,
    {
      method: "POST",
      body: JSON.stringify({}),
    },
  );

const sendClarificationEmail = (getToken, projectId, payload) =>
  apiRequest(
    getToken,
    `/projects/${encodeURIComponent(projectId)}/clarification-email/send`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );

const getProjectSources = async (getToken, projectId) => {
  const path = `/projects/${encodeURIComponent(projectId)}/sources`;
  const limit = 100;
  const sources = [];
  let page = 1;
  let total = 0;

  do {
    const response = await apiRequest(getToken, `${path}?page=${page}&limit=${limit}`);
    if (!Array.isArray(response?.data) || !Number.isInteger(response.total)) {
      throw new Error("The project sources API returned an invalid response.");
    }
    sources.push(...response.data);
    total = response.total;
    if (response.data.length === 0 && sources.length < total) {
      throw new Error("The project sources API returned an incomplete page.");
    }
    page += 1;
  } while (sources.length < total);

  return sources;
};

const runProjectAnalysis = (getToken, projectId, sourceIds) =>
  apiRequest(getToken, `/projects/${encodeURIComponent(projectId)}/analyses`, {
    method: "POST",
    body: JSON.stringify(sourceIds ? { sourceIds } : {}),
  });

const generateBrief = (getToken, analysisId) =>
  apiRequest(getToken, `/analyses/${encodeURIComponent(analysisId)}/brief`, {
    method: "POST",
    body: JSON.stringify({}),
  });

const getAnalysisById = (getToken, analysisId) =>
  apiRequest(getToken, `/analyses/${encodeURIComponent(analysisId)}`);

const getLatestProjectAnalysis = async (getToken, projectId) => {
  const listRes = await apiRequest(
    getToken,
    `/projects/${encodeURIComponent(projectId)}/analyses?page=1&limit=1`,
  );
  const latest = listRes?.data?.[0];
  if (!latest) return null;
  if (latest.status !== "DONE") return latest;
  return getAnalysisById(getToken, latest.id);
};

export const projectService = {
  getDashboardData,
  getProjects,
  createProject,
  createBriefFromPaste,
  createSource,
  getMissingDetailCount,
  getBriefByProject,
  generateClarificationEmail,
  sendClarificationEmail,
  getProjectSources,
  runProjectAnalysis,
  generateBrief,
  getAnalysisById,
  getLatestProjectAnalysis,
};