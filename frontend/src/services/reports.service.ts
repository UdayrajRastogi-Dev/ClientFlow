import { api } from "@/lib/api";
import type { ReportsAnalytics } from "@/types";

export interface ReportsQueryParams {
  range?: "7d" | "30d" | "90d" | "12m" | "custom";
  start_date?: string;
  end_date?: string;
}

export const reportsService = {
  async getAnalytics(params?: ReportsQueryParams): Promise<ReportsAnalytics> {
    const { data } = await api.get<ReportsAnalytics>("/reports/analytics/", {
      params,
    });
    return data;
  },
};
