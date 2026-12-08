import { api, normalizePaginated } from "@/lib/api";
import type { Deal, Lead, PaginatedResponse, User, UserRole } from "@/types";
import type { TeamInviteFormValues } from "@/schemas";

export interface TeamQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  role?: string;
}

export const teamService = {
  async list(params?: TeamQueryParams): Promise<PaginatedResponse<User>> {
    const { data } = await api.get<PaginatedResponse<User> | User[]>("/team/", {
      params,
    });
    return normalizePaginated(data);
  },

  async getById(id: string | number): Promise<User> {
    const { data } = await api.get<User>(`/team/${id}/`);
    return data;
  },

  async invite(payload: TeamInviteFormValues): Promise<User> {
    const { data } = await api.post<User>("/team/invite/", payload);
    return data;
  },

  async updateRole(
    id: string | number,
    payload: { role: UserRole; job_title?: string; is_active?: boolean }
  ): Promise<User> {
    const { data } = await api.patch<User>(`/team/${id}/`, payload);
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/team/${id}/`);
  },

  async getAssignedLeads(id: string | number): Promise<Lead[]> {
    const { data } = await api.get<PaginatedResponse<Lead> | Lead[]>("/leads/", {
      params: { assigned_to: id, page_size: 20 },
    });
    return normalizePaginated(data).results;
  },

  async getAssignedDeals(id: string | number): Promise<Deal[]> {
    const { data } = await api.get<PaginatedResponse<Deal> | Deal[]>("/deals/", {
      params: { assigned_to: id, page_size: 20 },
    });
    return normalizePaginated(data).results;
  },
};
