"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  getHousehold,
  getHouseholdInsights,
  deleteHousehold,
  HouseholdDetail as HouseholdDetailType,
  InsightChart,
} from "@/lib/server/api";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  maskSSN,
  getInitials,
} from "@/lib/utils";
import { ExpandableChartCard } from "@/components/ExpandableChartCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UploadDialog } from "@/components/UploadDialog";
import {
  Mic,
  CreditCard,
  Users,
  BarChart3,
  Eye,
  ChevronDown,
  ChevronUp,
  Briefcase,
  AlertCircle,
  ArrowRight,
  Trash2,
  Info,
} from "lucide-react";

export default function HouseholdDetailPage() {
  const params = useParams();
  const [household, setHousehold] = useState<HouseholdDetailType | null>(null);
  const [insights, setInsights] = useState<{
    charts: InsightChart[];
    summary: Record<string, unknown>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audioUploadOpen, setAudioUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const id = Number(params.id);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [hData, iData] = await Promise.all([
        getHousehold(id),
        getHouseholdInsights(id).catch(() => null),
      ]);
      setHousehold(hData);
      setInsights(iData);
      setError(null);
    } catch (err) {
      setError("Failed to load household data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const handleDelete = useCallback(async () => {
    if (
      !confirm(
        "Are you sure you want to delete this household? This action cannot be undone.",
      )
    )
      return;
    try {
      setDeleting(true);
      await deleteHousehold(id);
      router.push("/households");
    } catch (err) {
      console.error("Failed to delete household:", err);
      setError("Failed to delete household");
    } finally {
      setDeleting(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (id) loadData();
  }, [id, loadData]);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-5 w-48" />
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-sm" />
              <div className="space-y-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !household) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center space-y-4">
          <Alert variant="destructive" className="max-w-md">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error || "Household not found"}
            </AlertDescription>
          </Alert>
          <Link href="/households">
            <Button variant="outline" size="lg" className="px-4">
              Back to households
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-12 max-w-7xl mx-auto">
      <Breadcrumb className="mb-8">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/households" />}>
              Households
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{household.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Card className="mb-8">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                <AvatarFallback className="bg-secondary text-secondary-foreground text-lg font-bold">
                  {getInitials(
                    household.name.split(" ")[0],
                    household.name.split(" ").pop() || "",
                  )}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{household.name}</CardTitle>
                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                  <span>
                    {household.members.length} member
                    {household.members.length !== 1 ? "s" : ""}
                  </span>
                  <span>·</span>
                  <span>
                    {household.accounts.length} account
                    {household.accounts.length !== 1 ? "s" : ""}
                  </span>
                  {household.investment_objective && (
                    <>
                      <span>·</span>
                      <Badge variant="outline" className="font-normal">
                        {household.investment_objective}
                      </Badge>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="lg"
                className="px-4"
                onClick={() => setAudioUploadOpen(true)}
              >
                <Mic className="sm:mr-2 size-4" />
                <span className="hidden sm:inline">Upload Audio</span>
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="px-4 text-destructive hover:text-destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 className="sm:mr-2 size-4" />
                <span className="hidden sm:inline">
                  {deleting ? "Deleting..." : "Delete"}
                </span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Separator className="mb-6" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {[
              {
                label: "Total Net Worth",
                value: formatCurrencyCompact(
                  household.estimated_total_net_worth,
                ),
              },
              {
                label: "Liquid Net Worth",
                value: formatCurrencyCompact(
                  household.estimated_liquid_net_worth,
                ),
              },
              {
                label: "Annual Income",
                value: formatCurrencyCompact(household.annual_income),
              },
              { label: "Tax Bracket", value: household.tax_bracket || "N/A" },
              {
                label: "Risk Tolerance",
                value: household.risk_tolerance || "N/A",
              },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {item.label}
                </p>
                <p className="mt-1.5 text-lg font-bold tracking-tight truncate">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <div className="-mx-4 sm:mx-0 overflow-x-auto">
          <TabsList variant="line" className="mb-8 h-11 gap-0.5 sm:gap-2">
            <TabsTrigger value="overview" className="px-2 sm:px-4 py-2.5">
              <Eye className="mr-1.5 size-4 hidden sm:inline" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="members" className="px-2 sm:px-4 py-2.5">
              <Users className="mr-1.5 size-4 hidden sm:inline" />
              Members
              <Badge
                variant="outline"
                className="ml-1.5 text-xs font-normal hidden sm:inline-flex"
              >
                {household.members.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="accounts" className="px-2 sm:px-4 py-2.5">
              <Briefcase className="mr-1.5 size-4 hidden sm:inline" />
              Accounts
              <Badge
                variant="outline"
                className="ml-1.5 text-xs font-normal hidden sm:inline-flex"
              >
                {household.accounts.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="bank" className="px-2 sm:px-4 py-2.5">
              <CreditCard className="mr-1.5 size-4 hidden sm:inline" />
              <span className="hidden sm:inline">Bank Details</span>
              <span className="sm:hidden">Bank</span>
              <Badge
                variant="outline"
                className="ml-1.5 text-xs font-normal hidden sm:inline-flex"
              >
                {household.bank_details.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="audio" className="px-2 sm:px-4 py-2.5">
              <Mic className="mr-1.5 size-4 hidden sm:inline" />
              <span className="hidden sm:inline">Audio Notes</span>
              <span className="sm:hidden">Audio</span>
              <Badge
                variant="outline"
                className="ml-1.5 text-xs font-normal hidden sm:inline-flex"
              >
                {household.audio_notes.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="insights" className="px-2 sm:px-4 py-2.5">
              <BarChart3 className="mr-1.5 size-4 hidden sm:inline" />
              Insights
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview">
          <OverviewTab household={household} />
        </TabsContent>
        <TabsContent value="members">
          <MembersTab household={household} />
        </TabsContent>
        <TabsContent value="accounts">
          <AccountsTab household={household} />
        </TabsContent>
        <TabsContent value="bank">
          <BankTab household={household} />
        </TabsContent>
        <TabsContent value="audio">
          <AudioTab
            household={household}
            onUpload={() => setAudioUploadOpen(true)}
          />
        </TabsContent>
        <TabsContent value="insights">
          <InsightsTab insights={insights} />
        </TabsContent>
      </Tabs>

      <UploadDialog
        open={audioUploadOpen}
        onOpenChange={(open) => {
          setAudioUploadOpen(open);
          if (!open) loadData();
        }}
        defaultTab="audio"
        preselectedHouseholdId={String(household.id)}
      />
    </div>
  );
}

function OverviewTab({ household }: { household: HouseholdDetailType }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Financial Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3">
            {[
              [
                "Total Net Worth",
                formatCurrency(household.estimated_total_net_worth),
              ],
              [
                "Liquid Net Worth",
                formatCurrency(household.estimated_liquid_net_worth),
              ],
              ["Annual Income", formatCurrency(household.annual_income)],
              ["Tax Bracket", household.tax_bracket || "N/A"],
              ["Investment Objective", household.investment_objective || "N/A"],
              ["Risk Tolerance", household.risk_tolerance || "N/A"],
              ["Time Horizon", household.time_horizon || "N/A"],
              ["Source of Funds", household.source_of_funds || "N/A"],
              ["Liquidity Needs", household.liquidity_needs || "N/A"],
              [
                "Liquidity Time Horizon",
                household.liquidity_time_horizon || "N/A",
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 py-2.5 border-b border-border/60"
              >
                <dt className="text-sm text-muted-foreground shrink-0">
                  {label}
                </dt>
                <dd className="text-sm font-medium truncate text-right">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <ExtraDataSection extraData={household.extra_data} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {household.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 p-3 rounded-sm bg-muted/40"
            >
              <Avatar>
                <AvatarFallback className="bg-secondary text-secondary-foreground text-sm font-semibold">
                  {getInitials(member.first_name, member.last_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">
                  {member.first_name} {member.last_name || ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {[member.occupation, member.employer]
                    .filter(Boolean)
                    .join(" at ") || "No occupation listed"}
                </p>
              </div>
              {member.marital_status && (
                <Badge variant="outline" className="font-normal">
                  {member.marital_status}
                </Badge>
              )}
            </div>
          ))}
          {household.members.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No members found
            </p>
          )}
        </CardContent>
      </Card>
      {household.audio_notes.length > 0 && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Latest Audio Note</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-sm bg-muted/40 p-4 flex items-start gap-3">
              <Mic className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-sm">
                  {
                    household.audio_notes[household.audio_notes.length - 1]
                      .file_name
                  }
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {household.audio_notes[household.audio_notes.length - 1]
                    .summary || "No summary available"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MembersTab({ household }: { household: HouseholdDetailType }) {
  return (
    <div className="space-y-5">
      {household.members.map((member) => (
        <Card key={member.id}>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Avatar className="size-12">
                <AvatarFallback className="bg-secondary text-secondary-foreground font-bold">
                  {getInitials(member.first_name, member.last_name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>
                  {member.first_name} {member.last_name || ""}
                </CardTitle>
                <CardDescription>
                  {[member.occupation, member.employer]
                    .filter(Boolean)
                    .join(" at ") || "N/A"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoField
                label="Date of Birth"
                value={member.date_of_birth || "N/A"}
              />
              <InfoField label="Email" value={member.email || "N/A"} />
              <InfoField label="Phone" value={member.phone || "N/A"} />
              <InfoField label="Address" value={member.address || "N/A"} />
              <InfoField label="SSN" value={maskSSN(member.ssn)} />
              <InfoField
                label="Marital Status"
                value={member.marital_status || "N/A"}
              />
              <InfoField
                label="Driver's License"
                value={member.drivers_license_number || "N/A"}
              />
              <InfoField
                label="DL State"
                value={member.drivers_license_state || "N/A"}
              />
              <InfoField
                label="DL Expiry"
                value={member.drivers_license_expiry_date || "N/A"}
              />
            </div>
            <ExtraDataSection extraData={member.extra_data} />
            {household.accounts.filter((a) => a.member_id === member.id)
              .length > 0 && (
              <div className="mt-5 pt-5 border-t border-border/60">
                <h4 className="text-sm font-medium text-muted-foreground mb-2">
                  Accounts
                </h4>
                <div className="flex flex-wrap gap-2">
                  {household.accounts
                    .filter((a) => a.member_id === member.id)
                    .map((a) => (
                      <Badge
                        key={a.id}
                        variant="outline"
                        className="font-normal"
                      >
                        {a.account_type}
                        {a.custodian ? ` (${a.custodian})` : ""}
                      </Badge>
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      {household.members.length === 0 && (
        <Card className="py-12">
          <CardContent className="text-center text-muted-foreground">
            No members found for this household
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AccountsTab({ household }: { household: HouseholdDetailType }) {
  return (
    <Card>
      <CardContent className="p-0">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Account Type</TableHead>
                <TableHead>Account Value</TableHead>
                <TableHead>Custodian</TableHead>
                <TableHead>Decision Making</TableHead>
                <TableHead>Use of Funds</TableHead>
                <TableHead>Beneficiary</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {household.accounts.map((account) => {
                const member = household.members.find(
                  (m) => m.id === account.member_id,
                );
                return (
                  <TableRow key={account.id}>
                    <TableCell>
                      {member
                        ? `${member.first_name} ${member.last_name || ""}`
                        : "N/A"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {account.account_type || "N/A"}
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">
                      {account.account_value != null
                        ? formatCurrency(account.account_value)
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {account.custodian || "N/A"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {account.account_decision_making || "N/A"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {account.primary_use_of_funds || "N/A"}
                    </TableCell>
                    <TableCell>
                      <div>
                        {account.beneficiary1_name
                          ? `${account.beneficiary1_name} (${account.beneficiary1_percentage || ""}%)`
                          : "N/A"}
                      </div>
                      {account.beneficiary2_name && (
                        <div className="text-muted-foreground mt-1">
                          {account.beneficiary2_name} (
                          {account.beneficiary2_percentage || ""}%)
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ScrollArea>
        {household.accounts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No accounts found
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BankTab({ household }: { household: HouseholdDetailType }) {
  return (
    <div className="space-y-5">
      {household.bank_details.map((bank) => (
        <Card key={bank.id}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <CreditCard className="size-4" />
              </div>
              <CardTitle>{bank.bank_name || "Unknown Bank"}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoField label="Bank Type" value={bank.bank_type || "N/A"} />
              <InfoField
                label="Account Number"
                value={
                  bank.account_number
                    ? `****${bank.account_number.slice(-4)}`
                    : "N/A"
                }
              />
              <InfoField
                label="Routing Number"
                value={bank.routing_number || "N/A"}
              />
            </div>
          </CardContent>
        </Card>
      ))}
      {household.bank_details.length === 0 && (
        <Card className="py-12">
          <CardContent className="text-center text-muted-foreground">
            No bank details found
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AudioTab({
  household,
  onUpload,
}: {
  household: HouseholdDetailType;
  onUpload: () => void;
}) {
  const [expanded, setExpanded] = useState<number | null>(null);
  return (
    <div className="space-y-5">
      {household.audio_notes.map((note) => {
        let updates: Record<string, unknown> | null = null;
        try {
          if (note.extracted_updates)
            updates = JSON.parse(note.extracted_updates);
        } catch {
          /* ignore */
        }
        const isExpanded = expanded === note.id;
        return (
          <Collapsible
            key={note.id}
            open={isExpanded}
            onOpenChange={(open) => setExpanded(open ? note.id : null)}
          >
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Mic className="size-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base">
                        {note.file_name}
                      </CardTitle>
                      <CardDescription>
                        {formatDate(note.created_at)}
                      </CardDescription>
                    </div>
                  </div>
                  <CollapsibleTrigger
                    render={
                      <Button variant="ghost" size="sm">
                        {isExpanded ? (
                          <>
                            Collapse
                            <ChevronUp className="ml-1 size-4" />
                          </>
                        ) : (
                          <>
                            Expand
                            <ChevronDown className="ml-1 size-4" />
                          </>
                        )}
                      </Button>
                    }
                  />
                </div>
              </CardHeader>
              {note.summary && (
                <CardContent>
                  <div className="rounded-sm bg-muted/40 p-4">
                    <p className="text-sm">
                      <strong>Summary:</strong> {note.summary}
                    </p>
                  </div>
                </CardContent>
              )}
              <CollapsibleContent>
                <CardContent className="space-y-4">
                  {note.transcript && (
                    <div>
                      <h5 className="text-sm font-medium mb-2">Transcript</h5>
                      <ScrollArea className="h-64 rounded-sm border bg-muted/30 p-4">
                        <pre className="text-sm whitespace-pre-wrap">
                          {note.transcript}
                        </pre>
                      </ScrollArea>
                    </div>
                  )}
                  {updates && (
                    <div>
                      <h5 className="text-sm font-medium mb-2">
                        Extracted Updates
                      </h5>
                      <ScrollArea className="h-64 rounded-sm border bg-muted/30 p-4">
                        <pre className="text-xs">
                          {JSON.stringify(updates, null, 2)}
                        </pre>
                      </ScrollArea>
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        );
      })}
      {household.audio_notes.length === 0 && (
        <Card className="py-12">
          <CardContent className="text-center">
            <Mic className="size-12 text-muted-foreground/20 mx-auto" />
            <p className="mt-3 text-muted-foreground">No audio notes yet</p>
            <Button variant="link" className="mt-2" onClick={onUpload}>
              Upload audio recording <ArrowRight className="ml-1 size-4" />
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function InsightsTab({
  insights,
}: {
  insights: { charts: InsightChart[]; summary: Record<string, unknown> } | null;
}) {
  if (!insights || insights.charts.length === 0) {
    return (
      <Card className="py-12">
        <CardContent className="text-center text-muted-foreground">
          No insights available for this household
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {insights.charts.map((chart, idx) => (
        <ExpandableChartCard key={idx} chart={chart} />
      ))}
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p className="mt-1 text-sm">{value}</p>
    </div>
  );
}

/**
 * Renders extra (unmapped) data from Excel uploads.
 * Parses a JSON string of key-value pairs and displays them
 * with a subtle visual distinction from first-class fields.
 */
function ExtraDataSection({
  extraData,
}: {
  extraData: string | null | undefined;
}) {
  if (!extraData) return null;

  let parsed: Record<string, string>;
  try {
    parsed = JSON.parse(extraData);
  } catch {
    return null;
  }

  const entries = Object.entries(parsed).filter(
    ([, v]) => v != null && String(v).trim() !== "",
  );
  if (entries.length === 0) return null;

  return (
    <div className="mt-5 pt-5 border-t border-dashed border-border/60">
      <div className="flex items-center gap-1.5 mb-3">
        <Info className="size-3.5 text-muted-foreground/60" />
        <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider">
          Additional Data
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {entries.map(([key, value]) => (
          <div key={key} className="opacity-70">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {key.replace(/_/g, " ")}
            </p>
            <p className="mt-1 text-sm italic">{String(value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
