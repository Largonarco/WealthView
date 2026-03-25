"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getHouseholds, HouseholdSummary } from "@/lib/server/api";
import {
  formatCurrency,
  formatCurrencyCompact,
  getInitials,
} from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UploadDialog } from "@/components/UploadDialog";
import {
  Home,
  DollarSign,
  Users,
  Briefcase,
  Search,
  AlertCircle,
  User,
  ArrowRight,
  Upload,
} from "lucide-react";

export default function HouseholdsPage() {
  const [households, setHouseholds] = useState<HouseholdSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    loadHouseholds();
  }, []);

  async function loadHouseholds() {
    try {
      setLoading(true);
      const data = await getHouseholds();
      setHouseholds(data);
      setError(null);
    } catch (err) {
      setError(
        "Failed to load households. Make sure the backend server is running.",
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = households.filter((h) =>
    h.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const totalAUM = households.reduce(
    (sum, h) => sum + (h.estimated_total_net_worth || 0),
    0,
  );
  const totalMembers = households.reduce(
    (sum, h) => sum + (h.member_count || 0),
    0,
  );
  const totalAccounts = households.reduce(
    (sum, h) => sum + (h.account_count || 0),
    0,
  );

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto space-y-10">
        <Skeleton className="h-9 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent>
                <Skeleton className="h-12 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-11 w-full rounded-sm" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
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
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              onClick={loadHouseholds}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-10">
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <Home className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Households</p>
              <p className="text-2xl font-bold tracking-tight truncate">
                {households.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <DollarSign className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Total AUM</p>
              <p className="text-2xl font-bold tracking-tight truncate">
                {formatCurrencyCompact(totalAUM)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <Users className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Total Members</p>
              <p className="text-2xl font-bold tracking-tight truncate">
                {totalMembers}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <Briefcase className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Total Accounts</p>
              <p className="text-2xl font-bold tracking-tight truncate">
                {totalAccounts}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search households..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-11 h-11 py-3"
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="py-20">
          <CardContent className="text-center">
            <Home className="size-16 text-muted-foreground/20 mx-auto" />
            <h3 className="mt-6 text-xl font-semibold">No households found</h3>
            <p className="mt-2 text-muted-foreground">
              {searchTerm
                ? "Try adjusting your search term"
                : "Import an Excel file to get started"}
            </p>
            {!searchTerm && (
              <Button
                size="lg"
                className="mt-6 px-4"
                onClick={() => setUploadOpen(true)}
              >
                <Upload className="mr-2 size-4" />
                Import Data
                <ArrowRight className="ml-2 size-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((household) => (
            <Link key={household.id} href={`/households/${household.id}`}>
              <Card className="h-full transition-all hover:shadow-md cursor-pointer group">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-secondary text-secondary-foreground text-sm font-semibold">
                        {getInitials(
                          household.name.split(" ")[0],
                          household.name.split(" ").length > 1
                            ? household.name.split(" ").pop()
                            : undefined,
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate group-hover:text-muted-foreground transition-colors">
                        {household.name}
                      </CardTitle>
                      {household.tax_bracket && (
                        <CardDescription>
                          Tax Bracket: {household.tax_bracket}
                        </CardDescription>
                      )}
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-2.5">
                  <div className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground shrink-0">
                      Total Net Worth
                    </span>
                    <span className="font-medium tabular-nums truncate min-w-0">
                      {formatCurrency(household.estimated_total_net_worth)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground shrink-0">
                      Annual Income
                    </span>
                    <span className="font-medium tabular-nums truncate min-w-0">
                      {formatCurrency(household.annual_income)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground shrink-0">
                      Liquid Net Worth
                    </span>
                    <span className="font-medium tabular-nums truncate min-w-0">
                      {formatCurrency(household.estimated_liquid_net_worth)}
                    </span>
                  </div>
                </CardContent>
                <CardFooter className="gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <User className="size-3.5" />
                    {household.member_count} member
                    {household.member_count !== 1 ? "s" : ""}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="size-3.5" />
                    {household.account_count} account
                    {household.account_count !== 1 ? "s" : ""}
                  </div>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={loadHouseholds}
      />
    </div>
  );
}
