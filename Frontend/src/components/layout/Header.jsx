import { Mail } from "lucide-react";
import SearchBar from "../common/SearchBar";
import Button from "../common/Button";
import ProfileMenu from "./ProfileMenu";

export default function Header({
  search,
  onSearchChange,
  onImportClick,
  onSettingsClick,
  settingsView = false,
  clerkEnabled = false,
}) {
  return (
    <header className="topbar">
      <div className="brand-lockup">
        <img src="/brand/briefready-icon-color.svg" alt="" />
        <span>BriefReady</span>
      </div>
      <div className={`top-actions${settingsView ? " settings-actions" : ""}`}>
        {!settingsView && (
          <>
            <SearchBar value={search} onChange={onSearchChange} />
            <Button
              variant="primary"
              icon={<Mail size={16} />}
              onClick={onImportClick}
            >
              Import from Gmail
            </Button>
          </>
        )}
        {clerkEnabled && (
          <ProfileMenu onSettingsClick={onSettingsClick} />
        )}
      </div>
    </header>
  );
}
