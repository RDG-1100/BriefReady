import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ currentPage, totalPages, totalItems, pageSize, onPageChange }) {
  const firstItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="pagination">
      <span>Showing {firstItem}-{lastItem} of {totalItems} projects</span>
      <div className="pagination-controls">
        <button className="nav-link-button" type="button" disabled={currentPage === 1} onClick={() => onPageChange(Math.max(1, currentPage - 1))}>
          <ChevronLeft size={15} />Previous
        </button>
        {totalPages > 0 && Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
          <button
            type="button"
            key={number}
            className={`nav-link-button${currentPage === number ? " page-active" : ""}`}
            onClick={() => onPageChange(number)}
          >
            {number}
          </button>
        ))}
        <button className="nav-link-button" type="button" disabled={currentPage >= totalPages} onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}>
          Next<ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
