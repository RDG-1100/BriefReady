import { PROJECT_STATUSES } from "../../data/projectConstants";
import StatusBadge from "../common/StatusBadge";
import Pagination from "../common/Pagination";
import EmptyProjectsState from "./EmptyProjectsState";

export default function ProjectsTable({
  projects,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onProjectAction,
}) {
  return (
    <div className="table-card projects-table">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Project name</th>
              <th>Client email</th>
              <th>Original email subject</th>
              <th>Date imported</th>
              <th>Analysis status</th>
              <th>Last updated</th>
              <th className="action-column">Action</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td className="project-name">{project.name}</td>
                <td>{project.clientEmail || project.client || "—"}</td>
                <td className="subject-cell">{project.subject || "—"}</td>
                <td>{project.importedDate || "—"}</td>
                <td><StatusBadge status={project.status} /></td>
                <td>{project.updatedDate || "—"}</td>
                <td className="action-column">
                  <button
                    className={
                      project.status === PROJECT_STATUSES.ANALYSED
                        ? "nav-link-button project-row-action"
                        : "primary-small project-row-action"
                    }
                    type="button"
                    onClick={() => onProjectAction(project)}
                  >
                    {project.status === PROJECT_STATUSES.ANALYSED ? "View Brief" : "Analyse"}
                  </button>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <EmptyProjectsState message="No projects match your search or filter." />
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </div>
  );
}
