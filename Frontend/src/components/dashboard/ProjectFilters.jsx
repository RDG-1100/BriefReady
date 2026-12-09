import { PROJECT_FILTERS } from "../../data/projectConstants";

export default function ProjectFilters({ activeFilter, onChange }) {
  return (
    <div className="filter-tabs">
      {PROJECT_FILTERS.map((filter) => (
        <button
          key={filter}
          type="button"
          className={activeFilter === filter ? "filter-active" : ""}
          aria-pressed={activeFilter === filter}
          onClick={() => onChange(filter)}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
