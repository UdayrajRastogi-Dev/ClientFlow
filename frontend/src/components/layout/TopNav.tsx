"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Bell,
  Building2,
  CheckCheck,
  CheckSquare,
  ChevronRight,
  Contact2,
  Kanban,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/providers/AuthProvider";
import { canEditCrmRecords, ROLE_LABELS } from "@/lib/permissions";
import { formatRelativeTime, getInitials } from "@/lib/utils";
import { notificationsService } from "@/services/notifications.service";
import { GlobalSearchDialog } from "./GlobalSearchDialog";
import { useQuickCreate } from "./QuickCreateContext";

const ROUTE_TITLES: Record<string, string> = {
  "": "Overview",
  leads: "Leads",
  contacts: "Contacts",
  companies: "Companies",
  pipeline: "Deals & Pipeline",
  tasks: "Tasks",
  activities: "Activities",
  reports: "Reports & Analytics",
  team: "Team Members",
  settings: "Settings",
};

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export function TopNav({ onOpenMobileMenu }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const { openCreate } = useQuickCreate();
  const queryClient = useQueryClient();
  const [searchOpen, setSearchOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { data: notificationsData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsService.list(),
    enabled: Boolean(user),
  });

  const notifications = notificationsData?.results ?? [];
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markReadMutation = useMutation({
    mutationFn: (id: string | number) => notificationsService.markRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const segments = pathname.split("/").filter(Boolean);
  const rootSegment = segments[0] ?? "";
  const pageTitle =
    segments.length > 1
      ? `${ROUTE_TITLES[rootSegment] ?? rootSegment} Details`
      : ROUTE_TITLES[rootSegment] ?? "Overview";

  const fullName =
    user?.full_name ||
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.email ||
    "User";

  const canCreate = canEditCrmRecords(user);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="min-w-0">
            <div className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
              <Link href="/" className="hover:text-foreground">
                ClientFlow
              </Link>
              {segments.map((seg, idx) => {
                const href = "/" + segments.slice(0, idx + 1).join("/");
                const label =
                  ROUTE_TITLES[seg] ?? (idx > 0 ? `#${seg}` : seg);
                return (
                  <React.Fragment key={href}>
                    <ChevronRight className="h-3 w-3" />
                    <Link
                      href={href}
                      className="truncate capitalize hover:text-foreground"
                    >
                      {label}
                    </Link>
                  </React.Fragment>
                );
              })}
              {segments.length === 0 && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <span>Overview</span>
                </>
              )}
            </div>
            <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
              {pageTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Global Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted sm:w-52 md:w-64 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden flex-1 text-left sm:inline">
              Search CRM...
            </span>
            <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground md:inline-block">
              ⌘K
            </kbd>
          </button>

          {/* Add New Dropdown */}
          {canCreate && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add New</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Quick Create</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openCreate("lead")}>
                  <UserPlus className="h-3.5 w-3.5 text-indigo-600" />
                  New Lead
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openCreate("contact")}>
                  <Contact2 className="h-3.5 w-3.5 text-sky-600" />
                  New Contact
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openCreate("company")}>
                  <Building2 className="h-3.5 w-3.5 text-emerald-600" />
                  New Company
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openCreate("deal")}>
                  <Kanban className="h-3.5 w-3.5 text-amber-600" />
                  New Deal
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openCreate("task")}>
                  <CheckSquare className="h-3.5 w-3.5 text-violet-600" />
                  New Task
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openCreate("activity")}>
                  <Activity className="h-3.5 w-3.5 text-rose-600" />
                  Log Activity
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Theme Switcher */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            title="Switch light/dark theme"
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="relative"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-card" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
                <span className="text-xs font-semibold">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllReadMutation.mutate()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                    You&apos;re all caught up. No new notifications.
                  </div>
                ) : (
                  notifications.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!item.is_read) {
                          markReadMutation.mutate(item.id);
                        }
                        if (item.link) {
                          router.push(item.link);
                        }
                      }}
                      className="flex w-full items-start gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors hover:bg-muted/60 last:border-0 cursor-pointer"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          item.is_read ? "bg-transparent" : "bg-indigo-600"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {item.message}
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {formatRelativeTime(item.created_at)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-muted cursor-pointer"
                aria-label="User profile menu"
              >
                <Avatar className="h-8 w-8">
                  {user?.avatar && (
                    <AvatarImage src={user.avatar} alt={fullName} />
                  )}
                  <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2.5 py-2">
                <p className="truncate text-xs font-semibold text-foreground">
                  {fullName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user?.email}
                </p>
                {user?.role && (
                  <p className="mt-1 inline-block rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">
                    {ROLE_LABELS[user.role]}
                  </p>
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings className="h-3.5 w-3.5" />
                Account & Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void logout()}
                className="text-red-600 focus:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
