import { useEffect, useRef, useState } from "react";
import { SignOutButton, useUser } from "@clerk/react";
import {
  CircleAlert,
  CheckCircle2,
  LogOut,
  Mail,
  Settings,
  Unplug,
  UserRound,
} from "lucide-react";
import ThemeToggle from "../common/ThemeToggle";
import { useGmail } from "../../hooks/useGmail";

export default function ProfileMenu({ onSettingsClick }) {
  const { user } = useUser();
  const {
    connected,
    accountEmail,
    loading,
    error,
    statusMessage,
  } = useGmail();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const name = user?.fullName || "BriefReady user";
  const email = user?.primaryEmailAddress?.emailAddress || "";
  const StatusIcon = error
    ? CircleAlert
    : connected
      ? CheckCircle2
      : Unplug;
  const statusLabel = loading
    ? "Checking Gmail connection"
    : error
      ? "Gmail status unavailable"
      : connected
        ? "Gmail Connected"
        : "Gmail not connected";
  const statusDetail = loading
    ? "Checking connection..."
    : error
      ? error
      : connected
        ? accountEmail || "Connected account"
        : statusMessage || "Connect from Settings";

  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function openSettings() {
    setOpen(false);
    onSettingsClick();
  }

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        className="profile-trigger"
        type="button"
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((currentlyOpen) => !currentlyOpen)}
      >
        {user?.imageUrl ? (
          <img src={user.imageUrl} alt="" />
        ) : (
          <UserRound size={19} />
        )}
      </button>
      {open && (
        <div className="profile-dropdown" role="menu">
          <div className="profile-account">
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt="" />
            ) : (
              <span className="profile-avatar-fallback">
                <UserRound size={18} />
              </span>
            )}
            <div className="profile-account-details">
              <strong>{name}</strong>
              <span>{email || "Email unavailable"}</span>
            </div>
          </div>
          <div className="profile-menu-divider" />
          <div
            className={`profile-gmail-status ${
              error ? "has-error" : connected && !loading ? "is-connected" : ""
            }`}
            aria-live="polite"
          >
            <span className="profile-gmail-icon">
              <Mail size={17} />
            </span>
            <span className="profile-gmail-copy">
              <strong>{statusLabel}</strong>
              <span>{statusDetail}</span>
            </span>
            {!loading && (
              <StatusIcon
                className="profile-gmail-indicator"
                size={16}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="profile-menu-divider" />
          <ThemeToggle />
          <button
            className="profile-menu-item"
            type="button"
            role="menuitem"
            onClick={openSettings}
          >
            <Settings size={16} />
            Settings
          </button>
          <div className="profile-menu-divider" />
          <SignOutButton>
            <button
              className="profile-menu-item profile-sign-out"
              type="button"
              role="menuitem"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </SignOutButton>
        </div>
      )}
    </div>
  );
}
