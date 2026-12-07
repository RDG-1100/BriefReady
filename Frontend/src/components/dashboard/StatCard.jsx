export default function StatCard({ title, value, description, icon, iconClassName }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className={`stat-icon ${iconClassName}`}>{icon}</div>
      </div>
      <strong>{value}</strong>
      <p>{description}</p>
    </div>
  );
}
