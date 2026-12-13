
import { useMemo, useState } from "react";

import { PROJECT_STATUSES } from "../data/projectConstants";
import { useProjects } from "../hooks/useProjects";
import { useAppNavigation } from "../hooks/useAppNavigation";
import { useGmail } from "../hooks/useGmail";

import Header from "../components/layout/Header";
import MainLayout from "../components/layout/MainLayout";
import ImportGmailModal from "../components/gmail/ImportGmailModal";
import PasteEmailModal from "../components/gmail/PasteEmailModal";
import GmailSettings from "../components/gmail/GmailSettings";

import StatsOverview from "../components/dashboard/StatsOverview";
import ProjectFilters from "../components/dashboard/ProjectFilters";
import ProjectsTable from "../components/dashboard/ProjectsTable";
import AnalysisPendingPage from "./AnalysisPendingPage";
import ProjectBriefPage from "./ProjectBriefPage";

export function resolveRoute(pathname) {
  if (pathname === "/") return { type: "overview", projectId: null };

  const analysisMatch = pathname.match(/^\/analysis-pending(?:\/([^/]+))?\/?$/);
  if (analysisMatch) {
    try {
      return {
        type: "analysis-pending",
        projectId: analysisMatch[1]
          ? decodeURIComponent(analysisMatch[1])
          : null,
      };
    } catch {
      return { type: "not-found", projectId: null };
    }
  }

  const briefMatch = pathname.match(/^\/projects\/([^/]+)\/brief\/?$/);
  if (briefMatch) {
    try {
      return {
        type: "brief",
        projectId: decodeURIComponent(briefMatch[1]),
      };
    } catch {
      return { type: "not-found", projectId: null };
    }
  }

  return { type: "not-found", projectId: null };
}

export default function Dashboard({ clerkEnabled = false }) {
  const { projects, stats, isLoading, error: projectsError, refetch } = useProjects();
  const { pathname, navigate } = useAppNavigation();
  const {
    connected: gmailConnected,
    loading: gmailLoading,
    connecting: gmailConnecting,
    error: gmailStatusError,
    connectionError: gmailConnectionError,
    connect: connectGmail,
    refresh: refreshGmailStatus,
  } = useGmail();
  const [showImport, setShowImport] = useState(false);
  const [showPasteEmail, setShowPasteEmail] = useState(false);

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [settingsView, setSettingsView] = useState(false);
  const route = resolveRoute(pathname);
  const workspaceView =
    !settingsView &&
    (route.type === "analysis-pending" || route.type === "brief");
  const gmailButtonError = gmailConnectionError || gmailStatusError;
  const gmailButtonLabel = gmailLoading
    ? "Checking..."
    : gmailConnecting
      ? "Connecting..."
      : gmailStatusError
        ? "Retry Gmail check"
        : gmailConnected
          ? "Import from Gmail"
          : "Connect Gmail";

  const handleGmailButtonClick = () => {
    if (gmailLoading || gmailConnecting) return;
    if (gmailStatusError) {
      refreshGmailStatus();
    } else if (gmailConnected) {
      setShowImport(true);
    } else {
      connectGmail();
    }
  };

  const pageSize = 6;
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

  // Dashboard statistics
  const counts = useMemo(
    () => ({
      total: stats.totalProjects,
      needsAttention: stats.needsAttention,
      readyForBrief: stats.readyForBrief,
    }),
    [stats]
  );

  // Search and filter projects
  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesFilter =
        activeFilter === "All" ||
        project.status === activeFilter;

      const matchesSearch =
        !query ||
        project.name?.toLowerCase().includes(query) ||
        project.client?.toLowerCase().includes(query) ||
        project.subject?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, projects, search]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleProjects = filteredProjects.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Project filtering
  const handleFilter = (filter) => {
    setActiveFilter(filter);
    setPage(1);
  };

  const openProject = (project) => {
    const projectPath =
      project.status === PROJECT_STATUSES.ANALYSED
        ? `/projects/${encodeURIComponent(project.id)}/brief`
        : `/analysis-pending/${encodeURIComponent(project.id)}`;
    navigate(projectPath);
  };

  return (
    <MainLayout workspace={workspaceView}>
      <Header
        search={search}
        clerkEnabled={clerkEnabled}
        gmailButtonLabel={gmailButtonLabel}
        gmailButtonDisabled={gmailLoading || gmailConnecting}
        onGmailButtonClick={handleGmailButtonClick}
        settingsView={settingsView || route.type !== "overview"}
        workspaceBackButton={workspaceView}
        onBackToOverview={() => navigate("/")}
        onSettingsClick={() => setSettingsView(true)}
        onPasteEmailClick={() => setShowPasteEmail(true)}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      {gmailButtonError && (
        <p className="project-page-error" role="alert">
          {gmailButtonError}
        </p>
      )}

      {settingsView ? (
        <>
          <section className="page-heading settings-page-intro">
            <h1>Settings</h1>
            <p>Manage your connected services.</p>
          </section>
          <button
            className="nav-link-button settings-back-button"
            type="button"
            onClick={() => setSettingsView(false)}
          >
            Back to dashboard
          </button>
          <GmailSettings />
        </>
      ) : route.type === "analysis-pending" ? (
        <AnalysisPendingPage
          projects={projects}
          isLoading={isLoading}
          projectsError={projectsError}
          selectedProjectId={route.projectId}
          onAnalysisCompleted={refetch}
          onOpenBrief={(projectId) =>
            navigate(`/projects/${encodeURIComponent(projectId)}/brief`)
          }
        />
      ) : route.type === "brief" ? (
        <ProjectBriefPage
          projects={projects}
          projectsLoading={isLoading}
          projectsError={projectsError}
          projectId={route.projectId}
          onSelectProject={(projectId) =>
            navigate(`/projects/${encodeURIComponent(projectId)}/brief`)
          }
        />
      ) : (
        <>
          <section className="page-heading dashboard-intro" aria-labelledby="dashboard-greeting">
            <h1 id="dashboard-greeting">{greeting}</h1>
            <p>Here's an overview of your client requests.</p>
          </section>
          <StatsOverview counts={counts} />

          <section className="section-block all-projects-section">
            <div className="all-projects-heading">
              <div>
                <h2>All projects</h2>
                <p>
                  Showing {filteredProjects.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
                  {"–"}
                  {Math.min(currentPage * pageSize, filteredProjects.length)}
                  {" "}of {filteredProjects.length} projects
                </p>
              </div>

              <ProjectFilters
                activeFilter={activeFilter}
                onChange={handleFilter}
              />
            </div>

            {isLoading ? (
              <div className="table-card loading-state">
                Loading projects...
              </div>
            ) : projectsError ? (
              <div className="table-card modal-error" role="alert">
                {projectsError}
              </div>
            ) : (
              <ProjectsTable
                projects={visibleProjects}
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredProjects.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onProjectAction={openProject}
              />
            )}
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 BriefReady</span>
            <span>
              Helping freelancers start projects with clarity.
            </span>
          </footer>
        </>
      )}

      {showImport && (
        <ImportGmailModal
          onClose={() => setShowImport(false)}
          onImported={refetch}
        />
      )}
      {showPasteEmail && (
        <PasteEmailModal
          onClose={() => setShowPasteEmail(false)}
          onCreated={refetch}
        />
      )}
    </MainLayout>
  );
}
