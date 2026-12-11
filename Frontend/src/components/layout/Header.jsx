import { ClipboardPaste, Mail } from "lucide-react";
import SearchBar from "../common/SearchBar";
import Button from "../common/Button";
import ProfileMenu from "./ProfileMenu";

export default function Header({
  search,
  onSearchChange,
  onGmailButtonClick,
  gmailButtonLabel = "Import from Gmail",
  gmailButtonDisabled = false,
  onPasteEmailClick,
  onSettingsClick,
  settingsView = false,
  clerkEnabled = false,
  workspaceBackButton = false,
  onBackToOverview,
}) {
  return (
    <header className={`topbar${workspaceBackButton ? " workspace-topbar" : ""}`}>
      {workspaceBackButton ? (
        <button
          className="nav-link-button workspace-back-button"
          type="button"
          aria-label="Back to Overview"
          onClick={onBackToOverview}
        >
          ← Back
        </button>
      ) : (
        <div className="brand-lockup">
          <span className="brand-badge">
            <img src="/brand/briefready-icon-color.svg" alt="" />
          </span>
          <span>BriefReady</span>
        </div>
      )}
      <div className={`top-actions${settingsView ? " settings-actions" : ""}`}>
        {!settingsView && (
          <>
            <SearchBar value={search} onChange={onSearchChange} />
            <Button
              variant="primary"
              icon={<Mail size={16} />}
              disabled={gmailButtonDisabled}
              onClick={onGmailButtonClick}
            >
              {gmailButtonLabel}
            </Button>
            <Button
              variant="secondary"
              icon={<ClipboardPaste size={16} />}
              onClick={onPasteEmailClick}
            >
              Paste Email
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
