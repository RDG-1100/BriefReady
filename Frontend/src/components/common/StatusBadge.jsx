import { PROJECT_STATUSES } from "../../data/projectConstants";

export default function StatusBadge({ status }) {
  const className = {
    [PROJECT_STATUSES.ANALYSIS_PENDING]: "status-warning",
    [PROJECT_STATUSES.ANALYSED]: "status-success",
  }[status];
  const label = {
    [PROJECT_STATUSES.ANALYSIS_PENDING]: "Analysis Pending",
    [PROJECT_STATUSES.ANALYSED]: "Analysed",
  }[status];

  return <span className={`status-badge ${className || "status-neutral"}`}>{label || status}</span>;
}
