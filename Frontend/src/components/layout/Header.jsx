import { Mail } from "lucide-react";
import { UserButton } from "@clerk/react";
import SearchBar from "../common/SearchBar";
import Button from "../common/Button";
import ThemeToggle from "../common/ThemeToggle";

export default function Header({ search, onSearchChange, onImportClick, clerkEnabled = false }) {
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <header className="topbar">
      <div className="page-heading">
        <h1>{greeting}</h1>
        <p>Here's an overview of your client requests.</p>
      </div>
      <div className="top-actions">
        <SearchBar value={search} onChange={onSearchChange} />
        <Button 
          variant="primary" 
          icon={<Mail size={16} />}
          onClick={onImportClick}
        >
          Import from Gmail
        </Button>
        <ThemeToggle />
        {clerkEnabled && (
          <div className="user-button-wrap">
            <UserButton />
          </div>
        )}
      </div>
    </header>
  );
}
