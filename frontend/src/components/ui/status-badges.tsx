import { Badge, type BadgeProps } from "./badge";
import type {
  ActivityType,
  DealStage,
  LeadSource,
  LeadStatus,
  PriorityLevel,
  UserRole,
} from "@/types";
import { ROLE_LABELS } from "@/lib/permissions";

const LEAD_STATUS_MAP: Record<
  LeadStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  new: { label: "New", variant: "info" },
  contacted: { label: "Contacted", variant: "sky" },
  qualified: { label: "Qualified", variant: "success" },
  unqualified: { label: "Unqualified", variant: "secondary" },
  converted: { label: "Converted", variant: "default" },
};

const PRIORITY_MAP: Record<
  PriorityLevel,
  { label: string; variant: BadgeProps["variant"] }
> = {
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "sky" },
  high: { label: "High", variant: "warning" },
  urgent: { label: "Urgent", variant: "destructive" },
};

const DEAL_STAGE_MAP: Record<
  DealStage,
  { label: string; variant: BadgeProps["variant"] }
> = {
  new: { label: "New", variant: "secondary" },
  qualified: { label: "Qualified", variant: "sky" },
  proposal: { label: "Proposal", variant: "info" },
  negotiation: { label: "Negotiation", variant: "warning" },
  won: { label: "Won", variant: "success" },
  lost: { label: "Lost", variant: "destructive" },
};

const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  website: "Website",
  referral: "Referral",
  linkedin: "LinkedIn",
  cold_outreach: "Cold Outreach",
  advertisement: "Advertisement",
  event: "Event",
  other: "Other",
};

const ACTIVITY_TYPE_MAP: Record<
  ActivityType,
  { label: string; variant: BadgeProps["variant"] }
> = {
  call: { label: "Call", variant: "sky" },
  meeting: { label: "Meeting", variant: "info" },
  email: { label: "Email", variant: "secondary" },
  note: { label: "Note", variant: "outline" },
  follow_up: { label: "Follow-up", variant: "warning" },
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const cfg = LEAD_STATUS_MAP[status] ?? { label: status, variant: "secondary" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const cfg = PRIORITY_MAP[priority] ?? { label: priority, variant: "secondary" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function DealStageBadge({ stage }: { stage: DealStage }) {
  const cfg = DEAL_STAGE_MAP[stage] ?? { label: stage, variant: "secondary" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function LeadSourceBadge({ source }: { source: LeadSource }) {
  return <Badge variant="outline">{LEAD_SOURCE_LABELS[source] ?? source}</Badge>;
}

export function ActivityTypeBadge({ type }: { type: ActivityType }) {
  const cfg = ACTIVITY_TYPE_MAP[type] ?? { label: type, variant: "secondary" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function RoleBadge({ role }: { role: UserRole }) {
  const variant: BadgeProps["variant"] =
    role === "admin"
      ? "info"
      : role === "manager"
      ? "sky"
      : role === "sales_rep"
      ? "secondary"
      : "outline";
  return <Badge variant={variant}>{ROLE_LABELS[role] ?? role}</Badge>;
}
