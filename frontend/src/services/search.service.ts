import { api } from "@/lib/api";
import type { GlobalSearchResult } from "@/types";

export const searchService = {
  async query(q: string): Promise<GlobalSearchResult> {
    const { data } = await api.get<GlobalSearchResult>("/search/", {
      params: { q },
    });
    return data;
  },
};
