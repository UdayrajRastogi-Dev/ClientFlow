import { api, normalizePaginated } from "@/lib/api";
import type { Activity, Contact, Deal, PaginatedResponse } from "@/types";

export interface ContactsQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  company?: string;
  ordering?: string;
}

export const contactsService = {
  async list(params?: ContactsQueryParams): Promise<PaginatedResponse<Contact>> {
    const { data } = await api.get<PaginatedResponse<Contact> | Contact[]>(
      "/contacts/",
      { params }
    );
    return normalizePaginated(data);
  },

  async getById(id: string | number): Promise<Contact> {
    const { data } = await api.get<Contact>(`/contacts/${id}/`);
    return data;
  },

  async create(payload: Partial<Contact>): Promise<Contact> {
    const { data } = await api.post<Contact>("/contacts/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Contact>): Promise<Contact> {
    const { data } = await api.patch<Contact>(`/contacts/${id}/`, payload);
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/contacts/${id}/`);
  },

  async getDeals(id: string | number): Promise<Deal[]> {
    const { data } = await api.get<PaginatedResponse<Deal> | Deal[]>("/deals/", {
      params: { contact: id },
    });
    return normalizePaginated(data).results;
  },

  async getActivities(id: string | number): Promise<Activity[]> {
    const { data } = await api.get<PaginatedResponse<Activity> | Activity[]>(
      "/activities/",
      { params: { contact: id } }
    );
    return normalizePaginated(data).results;
  },
};
