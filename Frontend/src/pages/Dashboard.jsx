
import { useMemo, useState } from "react";

import { PROJECT_STATUSES } from "../data/projectConstants";
import { useProjects } from "../hooks/useProjects";

import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import MainLayout from "../components/layout/MainLayout";
import ImportGmailModal from "../components/gmail/ImportGmailModal";

import StatsOverview from "../components/dashboard/StatsOverview";
import PriorityProjects from "../components/dashboard/PriorityProjects";
import ProjectFilters from "../components/dashboard/ProjectFilters";
import ProjectsTable from "../components/dashboard/ProjectsTable";

export default function Dashboard({ clerkEnabled = false }) {
  const { projects, isLoading, refetch } = useProjects();
  const [showImport, setShowImport] = useState(false);

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 6;

  // Dashboard statistics
  const counts = useMemo(
    () => ({
      total: projects.length,
      needsAttention: projects.filter(
        (project) =>
          project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION
      ).length,
      awaitingClient: projects.filter(
        (project) =>
          project.status === PROJECT_STATUSES.AWAITING_CLIENT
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

  // Sidebar navigation
  const handleNavigate = (label, filter) => {
    setActiveNav(label);
    setActiveFilter(filter);
    setPage(1);
  };

  // Project filtering
  const handleFilter = (filter) => {
    setActiveFilter(filter);
    setActiveNav("All Projects");
    setPage(1);
  };

  return (
    <MainLayout
      sidebar={
        <Sidebar
          activeNav={activeNav}
          projectCounts={counts}
          onNavigate={handleNavigate}
        />
      }
    >
      <Header
        search={search}
        clerkEnabled={clerkEnabled}
        onImportClick={() => setShowImport(true)}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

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

      {showImport && (
        <ImportGmailModal
          onClose={() => setShowImport(false)}
          onImported={refetch}
        />
      )}
    </MainLayout>
  );
}
