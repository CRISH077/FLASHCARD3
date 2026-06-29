import { useEffect } from "react";
import { settingsRepository } from "@/storage/repositories";
import { useUIStore } from "./uiStore";

/**
 * Runs once on app mount. Local-first means there's no auth/session step —
 * we just need to make sure the IndexedDB settings row exists and apply
 * the user's saved theme before rendering the real UI.
 */
export function useAppBootstrap(): { isBooting: boolean } {
  const isBooting = useUIStore((s) => s.isBooting);
  const setBooting = useUIStore((s) => s.setBooting);
  const setTheme = useUIStore((s) => s.setTheme);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      const settings = await settingsRepository.get();
      if (!mounted) return;
      setTheme(settings.theme);
      setBooting(false);
    }
    void boot();
    return () => {
      mounted = false;
    };
  }, [setBooting, setTheme]);

  return { isBooting };
}
