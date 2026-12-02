import { useEffect, useRef, useState } from "react";
import type { AuthUser } from "../../auth/supabase";
import type { Theme } from "../../theme/theme";

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function UserMenu({
  user,
  theme,
  onSelectTheme,
  onSignOut,
}: {
  user: AuthUser;
  theme: Theme;
  onSelectTheme: (theme: Theme) => void;
  onSignOut: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="user-menu" ref={containerRef}>
      <button
        type="button"
        className="user-menu-trigger"
        aria-label={`User menu (${user.displayName})`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((open) => !open)}
      >
        {user.initials}
      </button>
      {isOpen && (
        <div className="user-menu-popover" role="menu" aria-label="User menu">
          <div className="user-menu-identity">
            <div className="user-menu-name">{user.displayName}</div>
            {user.email && user.email !== user.displayName && (
              <div className="user-menu-email">{user.email}</div>
            )}
          </div>
          <div className="user-menu-section-label">Theme</div>
          <div className="user-menu-themes" role="group" aria-label="Theme">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.value}
                className={`user-menu-item ${theme === option.value ? "active" : ""}`}
                onClick={() => {
                  onSelectTheme(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {theme === option.value && <span aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
          <div className="user-menu-divider" />
          <button
            type="button"
            role="menuitem"
            className="user-menu-item user-menu-signout"
            onClick={() => {
              setIsOpen(false);
              onSignOut();
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
