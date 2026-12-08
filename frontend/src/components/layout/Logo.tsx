import { cn } from "@/lib/utils";

interface LogoProps {
  collapsed?: boolean;
  className?: string;
}

export function Logo({ collapsed = false, className }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 7C4 5.34315 5.34315 4 7 4H14C15.6569 4 17 5.34315 17 7C17 8.65685 15.6569 10 14 10H7C5.34315 10 4 8.65685 4 7Z"
            fill="currentColor"
            fillOpacity="0.95"
          />
          <path
            d="M7 14H17C18.6569 14 20 15.3431 20 17C20 18.6569 18.6569 20 17 20H10C8.34315 20 7 18.6569 7 17C7 15.3431 7 14 7 14Z"
            fill="currentColor"
            fillOpacity="0.65"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-foreground">
            ClientFlow
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Revenue CRM
          </span>
        </div>
      )}
    </div>
  );
}
