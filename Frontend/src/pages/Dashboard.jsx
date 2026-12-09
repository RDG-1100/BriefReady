
import { useMemo, useState } from "react";

import { PROJECT_STATUSES } from "../data/projectConstants";
import { useProjects } from "../hooks/useProjects";

import Header from "../components/layout/Header";
import MainLayout from "../components/layout/MainLayout";
import ImportGmailModal from "../components/gmail/ImportGmailModal";
import GmailSettings from "../components/gmail/GmailSettings";

import StatsOverview from "../components/dashboard/StatsOverview";
import PriorityProjects from "../components/dashboard/PriorityProjects";
import ProjectFilters from "../components/dashboard/ProjectFilters";
import ProjectsTable from "../components/dashboard/ProjectsTable";

export default function Dashboard({ clerkEnabled = false }) {
  const { projects, isLoading, refetch } = useProjects();
  const [showImport, setShowImport] = useState(false);

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [settingsView, setSettingsView] = useState(false);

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
      total: projects.length,
      needsAttention: projects.filter(
        (project) =>
          project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION
      ).length,
      readyForBrief: projects.filter(
        (project) =>
          project.status === PROJECT_STATUSES.READY_FOR_BRIEF
      ).length,
    }),
    [projects]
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

  // Projects requiring clarification
  const priorityProjects = projects
    .filter(
      (project) =>
        project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION
    )
    .slice(0, 3);

  // Project filtering
  const handleFilter = (filter) => {
    setActiveFilter(filter);
    setPage(1);
  };

  return (
    <MainLayout>
      <Header
        search={search}
        clerkEnabled={clerkEnabled}
        settingsView={settingsView}
        onSettingsClick={() => setSettingsView(true)}
        onImportClick={() => setShowImport(true)}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      {settingsView ? (
        <>
          <section className="page-heading settings-page-intro">
            <h1>Settings</h1>
            <p>Manage your connected services.</p>
          </section>
          <button
            className="settings-back-button"
            type="button"
            onClick={() => setSettingsView(false)}
          >
            Back to dashboard
          </button>
          <GmailSettings />
        </>
      ) : (
        <>
          <section className="page-heading dashboard-intro" aria-labelledby="dashboard-greeting">
            <h1 id="dashboard-greeting">{greeting}</h1>
            <p>Here's an overview of your client requests.</p>
          </section>
          <StatsOverview counts={counts} />

          <PriorityProjects projects={priorityProjects} />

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
            ) : (
              <ProjectsTable
                projects={visibleProjects}
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredProjects.length}
                pageSize={pageSize}
                onPageChange={setPage}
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
    </MainLayout>
  );
}
