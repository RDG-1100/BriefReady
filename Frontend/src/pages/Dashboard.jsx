import { useMemo, useState } from "react";
import { PROJECT_STATUSES } from "../data/projectConstants";
import { useProjects } from "../hooks/useProjects";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import MainLayout from "../components/layout/MainLayout";
import StatsOverview from "../components/dashboard/StatsOverview";
import PriorityProjects from "../components/dashboard/PriorityProjects";
import ProjectFilters from "../components/dashboard/ProjectFilters";
import ProjectsTable from "../components/dashboard/ProjectsTable";

export default function Dashboard({ clerkEnabled = false }) {
import React, { useState } from 'react';
import '../styles/global.css';
import '../styles/dashboard.css';
import '../styles/components.css';

const PRIORITY_PROJECTS = [
  {
    id: 1,
    name: 'Northwind Brand Refresh',
    client: 'maya@northwind.co',
    dateImported: 'Nov 24, 2026',
    status: 'Needs Clarification',
    statusKey: 'needs-clarification',
    unresolved: '3 unresolved details',
  },
  {
    id: 2,
    name: 'Kiln Coffee Packaging',
    client: 'sam@kilncoffee.com',
    dateImported: 'Nov 19, 2026',
    status: 'Needs Clarification',
    statusKey: 'needs-clarification',
    unresolved: '5 unresolved details',
  },
  {
    id: 3,
    name: 'Sable Studio Portfolio',
    client: 'hello@sable.studio',
    dateImported: 'Dec 3, 2026',
    status: 'Needs Clarification',
    statusKey: 'needs-clarification',
    unresolved: '2 unresolved details',
  },
];

const ALL_PROJECTS = [
  {
    id: 1,
    name: 'Northwind Brand Refresh',
    email: 'maya@northwind.co',
    subject: 'Re: Brand refresh — timeline?',
    dateImported: 'Nov 24, 2026',
    status: 'Needs Clarification',
    statusKey: 'needs-clarification',
    lastUpdated: 'Dec 5, 2026',
  },
  {
    id: 2,
    name: 'Harbor & Pine Website',
    email: 'jon@harborpine.com',
    subject: 'Website rebuild quote',
    dateImported: 'Nov 27, 2026',
    status: 'Awaiting Client',
    statusKey: 'awaiting-client',
    lastUpdated: 'Dec 3, 2026',
  },
  {
    id: 3,
    name: 'Lumen Podcast Artwork',
    email: 'ari@lumenpodcast.fm',
    subject: 'Cover art for season three',
    dateImported: 'Dec 1, 2026',
    status: 'Ready for Brief',
    statusKey: 'ready-for-brief',
    lastUpdated: 'Dec 6, 2026',
  },
  {
    id: 4,
    name: 'Atlas Onboarding Flow',
    email: 'priya@atlasfin.io',
    subject: 'Onboarding flow UX review',
    dateImported: 'Dec 2, 2026',
    status: 'Not Analysed',
    statusKey: 'not-analysed',
    lastUpdated: 'Dec 2, 2026',
  },
  {
    id: 5,
    name: 'Kiln Coffee Packaging',
    email: 'sam@kilncoffee.com',
    subject: 'Label design for new blends',
    dateImported: 'Nov 19, 2026',
    status: 'Needs Clarification',
    statusKey: 'needs-clarification',
    lastUpdated: 'Dec 4, 2026',
  },
  {
    id: 6,
    name: 'Field Notes Quarterly',
    email: 'lena@fieldnotes.press',
    subject: 'Layout for quarterly zine',
    dateImported: 'Dec 4, 2026',
    status: 'Ready for Brief',
    statusKey: 'ready-for-brief',
    lastUpdated: 'Dec 7, 2026',
  },
];

const FILTERS = ['All', 'Not Analysed', 'Needs Clarification', 'Awaiting Client', 'Ready for Brief'];

export default function Dashboard() {
  const { projects, isLoading } = useProjects();
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const counts = useMemo(() => ({
    total: projects.length,
    needsAttention: projects.filter((project) => project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION).length,
    awaitingClient: projects.filter((project) => project.status === PROJECT_STATUSES.AWAITING_CLIENT).length,
    readyForBrief: projects.filter((project) => project.status === PROJECT_STATUSES.READY_FOR_BRIEF).length,
  }), [projects]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesFilter = activeFilter === "All" || project.status === activeFilter;
      const matchesSearch =
        !query ||
        project.name?.toLowerCase().includes(query) ||
        project.client?.toLowerCase().includes(query) ||
        project.subject?.toLowerCase().includes(query);
      const matchesSearch = !query || project.name?.toLowerCase().includes(query) || project.client?.toLowerCase().includes(query) || project.subject?.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, projects, search]);

  const totalPages = Math.ceil(filteredProjects.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const visibleProjects = filteredProjects.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const priorityProjects = projects
    .filter((project) => project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION)
    .slice(0, 3);
  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleProjects = filteredProjects.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const priorityProjects = projects.filter((project) => project.status === PROJECT_STATUSES.NEEDS_CLARIFICATION).slice(0, 3);

  const handleNavigate = (label, filter) => {
    setActiveNav(label);
    setActiveFilter(filter);
    setPage(1);
  };

  const handleFilter = (filter) => {
    setActiveFilter(filter);
    setActiveNav("All Projects");
    setPage(1);
  };

  return (
    <MainLayout sidebar={<Sidebar activeNav={activeNav} projectCounts={counts} onNavigate={handleNavigate} />}>
      <Header search={search} onSearchChange={(value) => { setSearch(value); setPage(1); }} />
      <StatsOverview counts={counts} />
      <PriorityProjects projects={priorityProjects} />
      <section className="section-block all-projects-section">
        <div className="all-projects-heading">
          <div>
            <h2>All projects</h2>
            <p>Showing 1–{filteredProjects.length} of {filteredProjects.length} projects</p>
          </div>
          <ProjectFilters activeFilter={activeFilter} onChange={handleFilter} />
        </div>
        {isLoading ? (
          <div className="table-card loading-state">Loading projects...</div>
        ) : (
          <ProjectsTable projects={visibleProjects} currentPage={currentPage} totalPages={totalPages} totalItems={filteredProjects.length} pageSize={pageSize} onPageChange={setPage} />
        )}
      </section>
      <footer className="dashboard-footer">
        <span>© 2026 BriefReady</span>
        <span>Helping freelancers start projects with clarity.</span>
      </footer>
    </MainLayout>
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProjects = ALL_PROJECTS.filter((p) => {
    const matchesTab = activeFilter === 'All' || p.status === activeFilter;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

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
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
      />
      <StatsOverview counts={counts} />
      <PriorityProjects projects={priorityProjects} />
      <section className="section-block all-projects-section">
        <div className="all-projects-heading">
          <h2>All Projects</h2>
          <ProjectFilters activeFilter={activeFilter} onChange={handleFilter} />
        </div>
        {isLoading ? (
          <div className="table-card loading-state">Loading projects...</div>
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
        <span>Helping freelancers start projects with clarity.</span>
      </footer>
    </MainLayout>
  );
}
