import { create } from "zustand";
import type { LiveModelInfo } from "@/shared/types";
import { fetchLiveModelInfo } from "./openRouterClient";

interface ModelStoreState {
  models: LiveModelInfo[];
  isLoading: boolean;
  hasFetched: boolean;
  error: string | null;
  fetchModels: () => Promise<void>;
}

export const useModelStore = create<ModelStoreState>((set, get) => ({
  models: [],
  isLoading: false,
  hasFetched: false,
  error: null,

  fetchModels: async () => {
    if (get().isLoading) return;
    set({ isLoading: true, error: null });
    try {
      const models = await fetchLiveModelInfo();
      set({ models, isLoading: false, hasFetched: true });
    } catch {
      set({
        isLoading: false,
        hasFetched: true,
        error: "Couldn't refresh model info. Showing defaults.",
      });
    }
  },
}));
