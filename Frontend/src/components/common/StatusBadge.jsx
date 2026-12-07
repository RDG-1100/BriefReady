import { PROJECT_STATUSES } from "../../data/projectConstants";

export default function StatusBadge({ status }) {
  const className = {
    [PROJECT_STATUSES.NOT_ANALYSED]: "status-neutral",
    [PROJECT_STATUSES.NEEDS_CLARIFICATION]: "status-warning",
    [PROJECT_STATUSES.AWAITING_CLIENT]: "status-blue",
    [PROJECT_STATUSES.READY_FOR_BRIEF]: "status-success",
  }[status];

  return <span className={`status-badge ${className || "status-neutral"}`}>{status}</span>;
}
