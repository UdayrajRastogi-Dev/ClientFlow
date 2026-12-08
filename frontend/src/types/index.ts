export type UserRole = "admin" | "manager" | "sales_rep" | "viewer";

export interface User {
  id: number | string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: UserRole;
  job_title?: string;
  phone?: string;
  avatar?: string | null;
  organization_name?: string;
  is_active: boolean;
  date_joined?: string;
  leads_count?: number;
  deals_count?: number;
  won_revenue?: number;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse extends AuthTokens {
  user?: User;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "unqualified"
  | "converted";

export type PriorityLevel = "low" | "medium" | "high" | "urgent";

export type LeadSource =
  | "website"
  | "referral"
  | "linkedin"
  | "cold_outreach"
  | "advertisement"
  | "event"
  | "other";

export interface Lead {
  id: number | string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  source: LeadSource;
  status: LeadStatus;
  priority: PriorityLevel;
  assigned_to?: number | string | null;
  assigned_to_detail?: Pick<User, "id" | "first_name" | "last_name" | "email" | "full_name" | "avatar"> | null;
  follow_up_date?: string | null;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface Contact {
  id: number | string;
  first_name: string;
  last_name: string;
  full_name?: string;
  email: string;
  phone?: string;
  job_title?: string;
  company?: number | string | null;
  company_name?: string;
  company_detail?: Pick<Company, "id" | "name" | "industry" | "website"> | null;
  owner?: number | string | null;
  owner_detail?: Pick<User, "id" | "first_name" | "last_name" | "full_name" | "email"> | null;
  linkedin_url?: string;
  address?: string;
  notes?: string;
  deals_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface Company {
  id: number | string;
  name: string;
  industry?: string;
  website?: string;
  location?: string;
  phone?: string;
  email?: string;
  employee_count?: number | null;
  annual_revenue?: number | null;
  description?: string;
  owner?: number | string | null;
  contacts_count?: number;
  deals_count?: number;
  total_deal_value?: number;
  created_at: string;
  updated_at?: string;
}

export type DealStage =
  | "new"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export interface Deal {
  id: number | string;
  title: string;
  value: number | string;
  stage: DealStage;
  probability?: number;
  expected_close_date?: string | null;
  company?: number | string | null;
  company_name?: string;
  company_detail?: Pick<Company, "id" | "name"> | null;
  contact?: number | string | null;
  contact_name?: string;
  contact_detail?: Pick<Contact, "id" | "first_name" | "last_name" | "full_name" | "email"> | null;
  assigned_to?: number | string | null;
  assigned_to_detail?: Pick<User, "id" | "first_name" | "last_name" | "full_name" | "email" | "avatar"> | null;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export type TaskStatus = "pending" | "completed";

export interface Task {
  id: number | string;
  title: string;
  description?: string;
  due_date: string;
  priority: PriorityLevel;
  status: TaskStatus;
  assigned_to?: number | string | null;
  assigned_to_detail?: Pick<User, "id" | "first_name" | "last_name" | "full_name" | "email"> | null;
  related_lead?: number | string | null;
  related_contact?: number | string | null;
  related_deal?: number | string | null;
  related_label?: string;
  completed_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export type ActivityType = "call" | "meeting" | "email" | "note" | "follow_up";

export interface Activity {
  id: number | string;
  type: ActivityType;
  subject: string;
  description?: string;
  occurred_at: string;
  duration_minutes?: number | null;
  outcome?: string;
  performed_by?: number | string | null;
  performed_by_detail?: Pick<User, "id" | "first_name" | "last_name" | "full_name" | "email"> | null;
  lead?: number | string | null;
  contact?: number | string | null;
  company?: number | string | null;
  deal?: number | string | null;
  entity_name?: string;
  created_at: string;
}

export interface NotificationItem {
  id: number | string;
  title: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
  is_read: boolean;
  link?: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  total_leads: number;
  leads_growth?: number;
  total_contacts: number;
  contacts_growth?: number;
  active_deals: number;
  deals_growth?: number;
  total_revenue: number;
  revenue_growth?: number;
  conversion_rate: number;
  conversion_growth?: number;
  revenue_series: Array<{
    period: string;
    revenue: number;
    target?: number;
  }>;
  lead_acquisition_series: Array<{
    period: string;
    leads: number;
    qualified?: number;
  }>;
  pipeline_overview: Array<{
    stage: DealStage;
    label?: string;
    count: number;
    value: number;
  }>;
  recent_activities: Activity[];
  upcoming_tasks: Task[];
  recent_deals: Deal[];
}

export interface ReportsAnalytics {
  summary: {
    total_revenue: number;
    won_deals_count: number;
    avg_deal_size: number;
    lead_conversion_rate: number;
    win_rate: number;
    sales_cycle_days: number;
  };
  revenue_analytics: Array<{
    period: string;
    revenue: number;
    forecast?: number;
  }>;
  lead_conversion: Array<{
    period: string;
    total_leads: number;
    converted_leads: number;
    conversion_rate: number;
  }>;
  sales_performance: Array<{
    period: string;
    won: number;
    lost: number;
    open: number;
  }>;
  deal_stage_distribution: Array<{
    stage: DealStage;
    count: number;
    value: number;
  }>;
  team_performance: Array<{
    user_id: number | string;
    name: string;
    role: UserRole;
    leads_assigned: number;
    deals_won: number;
    revenue_generated: number;
    conversion_rate: number;
  }>;
}

export interface OrganizationSettings {
  name: string;
  website?: string;
  industry?: string;
  timezone: string;
  currency: string;
  fiscal_year_start?: string;
  address?: string;
}

export interface NotificationPreferences {
  email_new_lead: boolean;
  email_deal_stage: boolean;
  email_task_due: boolean;
  email_weekly_digest: boolean;
  in_app_mentions: boolean;
  in_app_assignments: boolean;
}

export interface GlobalSearchResult {
  leads: Array<Pick<Lead, "id" | "name" | "email" | "company" | "status">>;
  contacts: Array<Pick<Contact, "id" | "first_name" | "last_name" | "full_name" | "email" | "company_name">>;
  companies: Array<Pick<Company, "id" | "name" | "industry" | "location">>;
  deals: Array<Pick<Deal, "id" | "title" | "value" | "stage" | "company_name">>;
}
