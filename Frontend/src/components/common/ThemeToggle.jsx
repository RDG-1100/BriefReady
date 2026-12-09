import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Moon : Sun;
  const currentTheme = theme === "dark" ? "Dark" : "Light";

  return (
    <button
      type="button"
      className="profile-menu-item profile-appearance"
      onClick={toggleTheme}
      aria-label={`Appearance: ${currentTheme}. Switch to ${nextTheme} theme`}
      aria-pressed={theme === "dark"}
      role="menuitem"
    >
      <span className="profile-menu-item-label">Appearance</span>
      <span className="profile-appearance-value">
        <Icon size={15} />
        {currentTheme}
      </span>
    </button>
  );
}
