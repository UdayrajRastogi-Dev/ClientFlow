"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Contact2,
  Kanban,
  LayoutDashboard,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Logo } from "./Logo";
import { useAuth } from "@/providers/AuthProvider";
import { ROLE_LABELS } from "@/lib/permissions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const NAV_ITEMS = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: UserPlus },
  { label: "Contacts", href: "/contacts", icon: Contact2 },
  { label: "Companies", href: "/companies", icon: Building2 },
  { label: "Deals & Pipeline", href: "/pipeline", icon: Kanban },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Activities", href: "/activities", icon: Activity },
  { label: "Reports & Analytics", href: "/reports", icon: BarChart3 },
  { label: "Team Members", href: "/team", icon: Users },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const fullName =
    user?.full_name ||
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.email ||
    "User";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        <div
          className={cn(
            "flex h-15 items-center border-b border-sidebar-border px-4",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link href="/" onClick={isMobile ? onMobileClose : undefined}>
            <Logo collapsed={isCollapsed} />
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={onMobileClose}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center border-b border-sidebar-border py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            const linkEl = (
              <Link
                key={item.href}
                href={item.href}
                onClick={isMobile ? onMobileClose : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  isCollapsed && "justify-center px-2",
                  active
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-sidebar-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );

            if (isCollapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }

            return linkEl;
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <Link
            href="/settings"
            onClick={isMobile ? onMobileClose : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-muted",
              isCollapsed && "justify-center"
            )}
          >
            <Avatar className="h-8 w-8">
              {user?.avatar && <AvatarImage src={user.avatar} alt={fullName} />}
              <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
            </Avatar>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {fullName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user?.role ? ROLE_LABELS[user.role] : "Member"}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block border-r border-sidebar-border transition-all duration-200",
          collapsed ? "lg:w-[68px]" : "lg:w-60"
        )}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] border-r border-sidebar-border bg-sidebar shadow-xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
