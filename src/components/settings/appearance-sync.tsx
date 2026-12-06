"use client";

import { useEffect } from "react";

export function AppearanceSync({ appearance }: { appearance: "DARK" | "LIGHT" | "SYSTEM" }) {
  useEffect(() => {
    const theme = appearance === "SYSTEM"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : appearance.toLowerCase();
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("myexamprep-theme", theme);
  }, [appearance]);
  return null;
}
