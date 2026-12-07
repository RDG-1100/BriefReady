import { PROJECT_FILTERS } from "../../data/projectConstants";

export default function ProjectFilters({ activeFilter, onChange }) {
  return (
    <div className="filter-tabs">
      {PROJECT_FILTERS.map((filter) => (
        <button
          key={filter}
          className={activeFilter === filter ? "filter-active" : ""}
          onClick={() => onChange(filter)}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
