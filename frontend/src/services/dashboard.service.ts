import { api } from "@/lib/api";
import type { DashboardMetrics } from "@/types";

export const dashboardService = {
  async getOverview(params?: { period?: string }): Promise<DashboardMetrics> {
    const { data } = await api.get<DashboardMetrics>("/dashboard/overview/", {
      params,
    });
    return data;
  },
};
