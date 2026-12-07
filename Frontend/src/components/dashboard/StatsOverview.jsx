import { AlertCircle, CircleCheck, FolderOpen, Send } from "lucide-react";
import StatCard from "./StatCard";

export default function StatsOverview({ counts }) {
  return (
    <section className="stats-grid" aria-label="Project overview">
      <StatCard title="Total Projects" value={counts.total} description="Imported client requests" icon={<FolderOpen size={17} />} iconClassName="neutral-icon" />
      <StatCard title="Needs Attention" value={counts.needsAttention} description="Important details unresolved" icon={<AlertCircle size={17} />} iconClassName="warning-icon" />
      <StatCard title="Awaiting Client" value={counts.awaitingClient} description="Clarification emails sent" icon={<Send size={17} />} iconClassName="blue-icon" />
      <StatCard title="Ready for Brief" value={counts.readyForBrief} description="Sufficient details available" icon={<CircleCheck size={17} />} iconClassName="success-icon" />
    </section>
  );
}
