import StatusBadge from "../common/StatusBadge";
import EmptyProjectsState from "./EmptyProjectsState";

export default function PriorityProjects({ projects }) {
  return (
    <section className="section-block">
      <div className="section-heading">
        <div>
          <h2>Projects requiring attention</h2>
          <p>Review requests with important unresolved details first.</p>
        </div>
      </div>
      <div className="table-card priority-table">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Project</th><th>Client</th><th>Date Imported</th><th>Status</th>
                <th>Unresolved Details</th><th className="action-column">Action</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <td className="project-name">{project.name}</td>
                  <td>{project.client}</td>
                  <td>{project.imported}</td>
                  <td><StatusBadge status={project.status} /></td>
                  <td>{project.unresolved} unresolved details</td>
                  <td className="action-column"><button className="secondary-button" disabled>Review</button></td>
                </tr>
              ))}
              {projects.length === 0 && <EmptyProjectsState colSpan={6} message="No projects require attention." />}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
