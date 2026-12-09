import { PROJECT_FILTERS } from "../../data/projectConstants";

export default function ProjectFilters({ activeFilter, onChange }) {
  return (
    <div className="filter-tabs">
      {PROJECT_FILTERS.map(({ label, value }) => (
        <button
          key={value}
          type="button"
          className={`nav-link-button${activeFilter === value ? " filter-active" : ""}`}
          aria-pressed={activeFilter === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
