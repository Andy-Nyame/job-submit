"use client";

import { MoonIcon } from "./icons";

export function ThemeToggle() {
  function toggleTheme() {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const next = current === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("myexamprep-theme", next);
  }

  return (
    <button
      aria-label="Toggle light and dark appearance"
      className="icon-button"
      onClick={toggleTheme}
      type="button"
    >
      <MoonIcon width="19" height="19" />
    </button>
  );
}
