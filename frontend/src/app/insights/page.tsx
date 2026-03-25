"use client";

import { useEffect, useState } from "react";
import { getInsights, InsightsResponse } from "@/lib/server/api";
import {
  formatCurrency,
  formatCurrencyCompact,
  CHART_COLORS,
} from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadDialog } from "@/components/UploadDialog";
import { ExpandableChartCard } from "@/components/ExpandableChartCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  BarChart3,
  Upload,
  AlertCircle,
  Home,
  Users,
  Briefcase,
  DollarSign,
  TrendingUp,
  Wallet,
  ArrowRight,
  Expand,
} from "lucide-react";

const tooltipStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e5e5",
  borderRadius: "8px",
  color: "#1a1a1a",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};
const axisTickStyle = { fontSize: 11, fill: "#737373" };
const gridStroke = "#f0f0f0";

function LiquidVsTotalRenderer({
  data,
  height,
}: {
  data: Array<{ name: string; liquid: number; illiquid: number }>;
  height: string;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
          <XAxis
            type="number"
            tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`}
            tick={axisTickStyle}
          />
          <YAxis
            dataKey="name"
            type="category"
            width={80}
            tick={axisTickStyle}
          />
          <Tooltip
            formatter={(value) => formatCurrency(Number(value))}
            contentStyle={tooltipStyle}
          />
          <Legend />
          <Bar
            dataKey="liquid"
            name="Liquid"
            fill={CHART_COLORS[0]}
            stackId="a"
          />
          <Bar
            dataKey="illiquid"
            name="Illiquid"
            fill={CHART_COLORS[3]}
            stackId="a"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ExpandableLiquidCard({
  data,
}: {
  data: Array<{ name: string; liquid: number; illiquid: number }>;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Liquid vs Illiquid Net Worth</CardTitle>
          <CardDescription>
            Breakdown of liquid and illiquid assets per household
          </CardDescription>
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
          <LiquidVsTotalRenderer data={data} height="20rem" />
        </CardContent>
      </Card>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Liquid vs Illiquid Net Worth</DialogTitle>
            <DialogDescription>
              Breakdown of liquid and illiquid assets per household
            </DialogDescription>
          </DialogHeader>
          <LiquidVsTotalRenderer data={data} height="28rem" />
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    loadInsights();
  }, []);

  async function loadInsights() {
    try {
      setLoading(true);
      const data = await getInsights();
      setInsights(data);
      setError(null);
    } catch (err) {
      setError(
        "Failed to load insights. Make sure the backend is running and data has been uploaded.",
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto space-y-10">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent>
                <Skeleton className="h-14 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent>
                <Skeleton className="h-72 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              onClick={loadInsights}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!insights || (insights.charts.length === 0 && !insights.summary)) {
    return (
      <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto">
        <Card className="py-20">
          <CardContent className="text-center">
            <BarChart3 className="size-16 text-muted-foreground/20 mx-auto" />
            <h3 className="mt-6 text-xl font-semibold">
              No data available yet
            </h3>
            <p className="mt-2 text-muted-foreground">
              Import household data to see insights
            </p>
            <Button
              size="lg"
              className="mt-6 px-4"
              onClick={() => setUploadOpen(true)}
            >
              <Upload className="mr-2 size-4" />
              Import Data
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </CardContent>
        </Card>
        <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      </div>
    );
  }

  const summary = insights.summary;
  const summaryItems = summary
    ? [
        {
          label: "Households",
          value: String(summary.total_households),
          icon: Home,
        },
        { label: "Members", value: String(summary.total_members), icon: Users },
        {
          label: "Accounts",
          value: String(summary.total_accounts),
          icon: Briefcase,
        },
        {
          label: "Total AUM",
          value: formatCurrencyCompact(summary.total_aum),
          icon: DollarSign,
        },
        {
          label: "Avg Net Worth",
          value: formatCurrencyCompact(summary.average_net_worth),
          icon: TrendingUp,
        },
        {
          label: "Total Income",
          value: formatCurrencyCompact(summary.total_annual_income),
          icon: Wallet,
        },
      ]
    : [];

  return (
    <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto">
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          {summaryItems.map((item) => (
            <Card key={item.label}>
              <CardContent>
                <div className="flex items-center gap-2 mb-1.5">
                  <item.icon className="size-3.5 text-muted-foreground" />
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {item.label}
                  </p>
                </div>
                <p className="text-lg font-bold tracking-tight truncate">
                  {item.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {summary &&
        summary.liquid_vs_total &&
        summary.liquid_vs_total.length > 0 && (
          <ExpandableLiquidCard data={summary.liquid_vs_total} />
        )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {insights.charts.map((chart, idx) => (
          <ExpandableChartCard key={idx} chart={chart} />
        ))}
      </div>
    </div>
  );
}
