import { create } from "zustand";
import type { ThemeMode } from "@/shared/types";

interface UIState {
  theme: ThemeMode;
  isBooting: boolean;
  setTheme: (theme: ThemeMode) => void;
  setBooting: (value: boolean) => void;
}

function resolveEffectiveTheme(theme: ThemeMode): "dark" | "light" {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return theme;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "dark",
  isBooting: true,
  setTheme: (theme) => {
    const effective = resolveEffectiveTheme(theme);
    document.documentElement.classList.toggle("dark", effective === "dark");
    set({ theme });
  },
  setBooting: (value) => set({ isBooting: value }),
}));
