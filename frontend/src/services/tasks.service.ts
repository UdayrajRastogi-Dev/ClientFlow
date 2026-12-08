import { api, normalizePaginated } from "@/lib/api";
import type { PaginatedResponse, Task, TaskStatus } from "@/types";

export interface TasksQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: TaskStatus | "overdue" | string;
  overdue?: string;
  priority?: string;
  assigned_to?: string;
  ordering?: string;
}

export const tasksService = {
  async list(params?: TasksQueryParams): Promise<PaginatedResponse<Task>> {
    const { data } = await api.get<PaginatedResponse<Task> | Task[]>("/tasks/", {
      params,
    });
    return normalizePaginated(data);
  },

  async create(payload: Partial<Task>): Promise<Task> {
    const { data } = await api.post<Task>("/tasks/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Task>): Promise<Task> {
    const { data } = await api.patch<Task>(`/tasks/${id}/`, payload);
    return data;
  },

  async toggleStatus(id: string | number, status: TaskStatus): Promise<Task> {
    const { data } = await api.patch<Task>(`/tasks/${id}/`, { status });
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/tasks/${id}/`);
  },
};
