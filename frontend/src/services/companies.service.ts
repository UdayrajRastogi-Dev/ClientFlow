import { api, normalizePaginated } from "@/lib/api";
import type { Company, Contact, Deal, PaginatedResponse } from "@/types";

export interface CompaniesQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  industry?: string;
  ordering?: string;
}

export const companiesService = {
  async list(params?: CompaniesQueryParams): Promise<PaginatedResponse<Company>> {
    const { data } = await api.get<PaginatedResponse<Company> | Company[]>(
      "/companies/",
      { params }
    );
    return normalizePaginated(data);
  },

  async getById(id: string | number): Promise<Company> {
    const { data } = await api.get<Company>(`/companies/${id}/`);
    return data;
  },

  async create(payload: Partial<Company>): Promise<Company> {
    const { data } = await api.post<Company>("/companies/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Company>): Promise<Company> {
    const { data } = await api.patch<Company>(`/companies/${id}/`, payload);
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/companies/${id}/`);
  },

  async getContacts(id: string | number): Promise<Contact[]> {
    const { data } = await api.get<PaginatedResponse<Contact> | Contact[]>(
      "/contacts/",
      { params: { company: id } }
    );
    return normalizePaginated(data).results;
  },

  async getDeals(id: string | number): Promise<Deal[]> {
    const { data } = await api.get<PaginatedResponse<Deal> | Deal[]>("/deals/", {
      params: { company: id },
    });
    return normalizePaginated(data).results;
  },
};
