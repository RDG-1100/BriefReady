import {
  AlertCircle,
  CircleCheck,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Send,
  Settings,
} from "lucide-react";
import GmailConnectionStatus from "../gmail/GmailConnectionStatus";

export default function Sidebar({ activeNav, projectCounts, onNavigate }) {
  const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, filter: "All" },
    { label: "All Projects", icon: FolderOpen, count: projectCounts.total, filter: "All" },
    { label: "Needs Attention", icon: AlertCircle, count: projectCounts.needsAttention, filter: "Needs Clarification", warning: true },
    { label: "Awaiting Client", icon: Send, count: projectCounts.awaitingClient, filter: "Awaiting Client" },
    { label: "Ready for Brief", icon: CircleCheck, count: projectCounts.readyForBrief, filter: "Ready for Brief" },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><FileText size={19} /></div>
        <span>BriefReady</span>
      </div>

      <nav className="side-nav" aria-label="Primary navigation">
        {navigation.map(({ label, icon: Icon, count, filter, warning }) => (
          <button
            key={label}
            className={`nav-item ${activeNav === label ? "active" : ""}`}
            onClick={() => onNavigate(label, filter)}
          >
            <Icon size={17} />
            <span>{label}</span>
            {count !== undefined && (
              <span className={`nav-count ${warning ? "warning-count" : ""}`}>{count}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <GmailConnectionStatus />
        <button className="nav-item settings-link" disabled aria-label="Settings unavailable">
          <Settings size={17} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
