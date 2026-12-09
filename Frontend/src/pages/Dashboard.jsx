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
      const matchesSearch = !query || project.name?.toLowerCase().includes(query) || project.client?.toLowerCase().includes(query) || project.subject?.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, projects, search]);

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
    <div className="app-layout">
      {/* Floating Glass Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <span className="sidebar-brand-badge">B</span>
            <span>BriefReady</span>
          </div>

          <div className="sidebar-section-label">WORKSPACE</div>
          <nav className="sidebar-nav">
            <button
              className={`sidebar-nav-item ${activeNav === 'Dashboard' ? 'active' : ''}`}
              onClick={() => setActiveNav('Dashboard')}
            >
              <span>⊞</span>
              <span>Dashboard</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeNav === 'All Projects' ? 'active' : ''}`}
              onClick={() => setActiveNav('All Projects')}
            >
              <span>❐</span>
              <span>All Projects</span>
              <span className="sidebar-count">9</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeNav === 'Needs Attention' ? 'active' : ''}`}
              onClick={() => setActiveNav('Needs Attention')}
            >
              <span>ⓘ</span>
              <span>Needs Attention</span>
              <span className="sidebar-count-amber">3</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeNav === 'Awaiting Client' ? 'active' : ''}`}
              onClick={() => setActiveNav('Awaiting Client')}
            >
              <span>▷</span>
              <span>Awaiting Client</span>
              <span className="sidebar-count">2</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeNav === 'Ready for Brief' ? 'active' : ''}`}
              onClick={() => setActiveNav('Ready for Brief')}
            >
              <span>✓</span>
              <span>Ready for Brief</span>
              <span className="sidebar-count">2</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="gmail-pill">
            <span>✉</span>
            <span>Gmail</span>
            <span className="gmail-pill-dot" />
            <span className="gmail-pill-muted">Not connected</span>
          </div>
          <button className="sidebar-nav-item">
            <span>⚙</span>
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="dashboard-header">
          <div>
            <div className="header-date">TUESDAY, DECEMBER 8</div>
            <h1 className="header-greeting">Good afternoon.</h1>
            <p className="header-subtext">Here's an overview of your client requests.</p>
          </div>

          <div className="header-actions">
            <div className="search-box">
              <span>🔍</span>
              <input
                type="text"
                placeholder="Search projects or clients"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <button className="btn-import-gmail">
              <span>✉</span>
              <span>Import from Gmail</span>
            </button>

            <button className="btn-theme-toggle" aria-label="Toggle theme">
              ☀
            </button>
          </div>
        </header>

        {/* 4 Stat Cards */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-label-row">
              <span className="stat-dot slate" />
              <span>Total projects</span>
            </div>
            <div className="stat-number">9</div>
            <div className="stat-description">Imported client requests</div>
          </div>

          <div className="stat-card">
            <div className="stat-label-row">
              <span className="stat-dot amber" />
              <span>Needs attention</span>
            </div>
            <div className="stat-number">3</div>
            <div className="stat-description">Important details unresolved</div>
          </div>

          <div className="stat-card">
            <div className="stat-label-row">
              <span className="stat-dot blue" />
              <span>Awaiting client</span>
            </div>
            <div className="stat-number">2</div>
            <div className="stat-description">Clarification emails sent</div>
          </div>

          <div className="stat-card">
            <div className="stat-label-row">
              <span className="stat-dot green" />
              <span>Ready for brief</span>
            </div>
            <div className="stat-number">2</div>
            <div className="stat-description">Sufficient details available</div>
          </div>
        </section>

        {/* Projects Requiring Attention */}
        <section>
          <div className="section-header">
            <h2 className="section-title">Projects requiring attention</h2>
            <p className="section-subtitle">Review requests with important unresolved details first.</p>
          </div>

          <div className="glass-table-card">
            <table className="projects-table">
              <thead>
                <tr>
                  <th>PROJECT</th>
                  <th>CLIENT</th>
                  <th>DATE IMPORTED</th>
                  <th>STATUS</th>
                  <th>UNRESOLVED DETAILS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {PRIORITY_PROJECTS.map((item) => (
                  <tr key={item.id}>
                    <td className="td-project">{item.name}</td>
                    <td>{item.client}</td>
                    <td className="td-date">{item.dateImported}</td>
                    <td>
                      <span className={`status-pill ${item.statusKey}`}>{item.status}</span>
                    </td>
                    <td>{item.unresolved}</td>
                    <td>
                      <button className="btn-review">Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* All Projects */}
        <section>
          <div className="section-header">
            <h2 className="section-title">All projects</h2>
            <p className="section-subtitle">Showing 1–6 of 9 projects</p>
          </div>

          <div className="filter-bar">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                className={`filter-tab ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="glass-table-card">
            <table className="projects-table">
              <thead>
                <tr>
                  <th>PROJECT NAME</th>
                  <th>CLIENT EMAIL</th>
                  <th>ORIGINAL SUBJECT</th>
                  <th>DATE IMPORTED</th>
                  <th>ANALYSIS STATUS</th>
                  <th>LAST UPDATED</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((project) => (
                  <tr key={project.id}>
                    <td className="td-project">{project.name}</td>
                    <td>{project.email}</td>
                    <td className="td-subject">{project.subject}</td>
                    <td className="td-date">{project.dateImported}</td>
                    <td>
                      <span className={`status-pill ${project.statusKey}`}>{project.status}</span>
                    </td>
                    <td className="td-date">{project.lastUpdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="table-pagination">
              <span>Page 1 of 2</span>
              <div className="pagination-controls">
                <button className="page-btn" disabled>
                  ‹ Previous
                </button>
                <button className="page-btn active">1</button>
                <button className="page-btn">2</button>
                <button className="page-btn">Next ›</button>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="dashboard-footer">
          <span>© 2026 BriefReady</span>
          <span>Helping freelancers start projects with clarity.</span>
        </footer>
      </main>
    </div>
  );
}