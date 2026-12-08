"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { QuickCreateProvider } from "./QuickCreateContext";
import { GlobalQuickCreateModals } from "./GlobalQuickCreateModals";

const SIDEBAR_STORAGE_KEY = "clientflow_sidebar_collapsed";
const SIDEBAR_EVENT = "clientflow:sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const collapsed = React.useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const toggleCollapse = () => {
    const next = !collapsed;
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen bg-background">
        <div className="hidden w-60 border-r border-border bg-card p-4 lg:block">
          <Skeleton className="h-8 w-36" />
          <div className="mt-6 space-y-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
        <div className="flex-1">
          <div className="flex h-15 items-center justify-between border-b border-border bg-card px-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-8 w-32" />
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <QuickCreateProvider>
      <div className="min-h-screen bg-background">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <div
          className={cn(
            "flex min-h-screen flex-col transition-all duration-200",
            collapsed ? "lg:pl-[68px]" : "lg:pl-60"
          )}
        >
          <TopNav onOpenMobileMenu={() => setMobileOpen(true)} />
          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
      <GlobalQuickCreateModals />
    </QuickCreateProvider>
  );
}
