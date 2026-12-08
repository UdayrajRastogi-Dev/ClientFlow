"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { ReportsAnalytics } from "@/types";

const STAGE_COLORS: Record<string, string> = {
  new: "#94a3b8",
  qualified: "#0284c7",
  proposal: "#4338ca",
  negotiation: "#d97706",
  won: "#059669",
  lost: "#dc2626",
};

export function RevenueAnalyticsChart({
  data,
}: {
  data: ReportsAnalytics["revenue_analytics"];
}) {
  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No revenue analytics available for this date range.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="reportRevFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4338ca" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#4338ca" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={58}
            tickFormatter={(v) => formatCurrency(v, "USD", true)}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
            }}
            formatter={(val, name) => [
              formatCurrency(Number(val ?? 0)),
              name === "forecast" ? "Forecast" : "Actual Revenue",
            ]}
          />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Actual Revenue"
            stroke="#4338ca"
            strokeWidth={2}
            fill="url(#reportRevFill)"
          />
          <Area
            type="monotone"
            dataKey="forecast"
            name="Forecast"
            stroke="#0284c7"
            strokeDasharray="4 4"
            strokeWidth={1.75}
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LeadConversionChart({
  data,
}: {
  data: ReportsAnalytics["lead_conversion"];
}) {
  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No lead conversion data available for this date range.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            yAxisId="left"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickLine={false}
            axisLine={false}
            unit="%"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Bar
            yAxisId="left"
            dataKey="total_leads"
            name="Total Leads"
            fill="#6366f1"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Bar
            yAxisId="left"
            dataKey="converted_leads"
            name="Converted"
            fill="#059669"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="conversion_rate"
            name="Conversion %"
            stroke="#d97706"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesPerformanceChart({
  data,
}: {
  data: ReportsAnalytics["sales_performance"];
}) {
  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No sales performance data available.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="period"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Bar dataKey="won" name="Won" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="open" name="Open" fill="#4338ca" radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="lost" name="Lost" fill="#dc2626" radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DealStagePieChart({
  data,
}: {
  data: ReportsAnalytics["deal_stage_distribution"];
}) {
  if (!data?.length) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No pipeline distribution data available.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="stage"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={84}
            paddingAngle={3}
          >
            {data.map((entry) => (
              <Cell
                key={entry.stage}
                fill={STAGE_COLORS[entry.stage] ?? "#64748b"}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
            }}
            formatter={(val, name, item) => [
              `${formatCurrency(Number(val ?? 0))} (${formatNumber(item?.payload?.count ?? 0)} deals)`,
              String(name).toUpperCase(),
            ]}
          />
          <Legend wrapperStyle={{ fontSize: "11px", textTransform: "capitalize" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
