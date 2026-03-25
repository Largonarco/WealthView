"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import type { PieLabelRenderProps } from "recharts";
import { InsightChart } from "@/lib/server/api";
import { formatCurrency, CHART_COLORS } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Expand } from "lucide-react";

const tooltipStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e5e5",
  borderRadius: "8px",
  color: "#1a1a1a",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};
const axisTickStyle = { fontSize: 11, fill: "#737373" };
const gridStroke = "#f0f0f0";

function ChartRenderer({
  chart,
  height,
  outerRadius,
  innerRadius,
}: {
  chart: InsightChart;
  height: string;
  outerRadius?: number;
  innerRadius?: number;
}) {
  const pieOuter = outerRadius ?? 90;
  const pieInner = innerRadius ?? 40;

  return (
    <div style={{ height }}>
      {chart.chart_type === "pie" ? (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chart.data.map((d) => ({
                name: d.label,
                value: d.value,
              }))}
              cx="50%"
              cy="50%"
              outerRadius={pieOuter}
              innerRadius={pieInner}
              dataKey="value"
              label={({ name, percent }: PieLabelRenderProps) =>
                `${name ?? ""} ${(((percent as number) ?? 0) * 100).toFixed(0)}%`
              }
              labelLine={true}
              stroke="#ffffff"
              strokeWidth={2}
            >
              {chart.data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      ) : chart.chart_type === "area" ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chart.data.map((d) => ({
              name: d.label,
              value: d.value,
            }))}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis
              dataKey="name"
              tick={{ ...axisTickStyle, fontSize: 10 }}
              angle={-30}
              textAnchor="end"
              height={60}
            />
            <YAxis tick={axisTickStyle} />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              contentStyle={tooltipStyle}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={CHART_COLORS[0]}
              fill={CHART_COLORS[0]}
              fillOpacity={0.08}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chart.data.map((d) => ({
              name: d.label,
              value: d.value,
            }))}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis
              dataKey="name"
              tick={{ ...axisTickStyle, fontSize: 10 }}
              angle={-30}
              textAnchor="end"
              height={60}
            />
            <YAxis
              tick={axisTickStyle}
              tickFormatter={(v) => {
                const title = chart.title.toLowerCase();
                const isCount =
                  title.includes("member") ||
                  title.includes("account") ||
                  title.includes("ratio") ||
                  title.includes("count");
                if (isCount) return String(v);
                if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
                if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`;
                return `$${v}`;
              }}
            />
            <Tooltip
              formatter={(value) => {
                const num = Number(value);
                if (
                  chart.title.toLowerCase().includes("ratio") ||
                  chart.title.toLowerCase().includes("member") ||
                  chart.title.toLowerCase().includes("account")
                )
                  return [num, "Value"];
                return [formatCurrency(num), "Value"];
              }}
              contentStyle={tooltipStyle}
            />
            <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function ExpandableChartCard({ chart }: { chart: InsightChart }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{chart.title}</CardTitle>
          {chart.description && (
            <CardDescription>{chart.description}</CardDescription>
          )}
          <CardAction>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setExpanded(true)}
            >
              <Expand className="size-4" />
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ChartRenderer
            chart={chart}
            height="18rem"
            outerRadius={70}
            innerRadius={30}
          />
        </CardContent>
      </Card>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{chart.title}</DialogTitle>
            {chart.description && (
              <DialogDescription>{chart.description}</DialogDescription>
            )}
          </DialogHeader>
          <ChartRenderer
            chart={chart}
            height="28rem"
            outerRadius={150}
            innerRadius={70}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
