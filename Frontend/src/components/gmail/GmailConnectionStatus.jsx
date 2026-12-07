import { Mail } from "lucide-react";

export default function GmailConnectionStatus({ connected = false }) {
  return (
    <div className="gmail-status">
      <div className="gmail-label">
        <Mail size={15} />
        <span>Gmail</span>
      </div>
      <span className={connected ? "connected" : "disconnected"}>
        {connected && <span className="connected-dot" />}
        {connected ? "Connected" : "Not connected"}
      </span>
    </div>
  );
}
