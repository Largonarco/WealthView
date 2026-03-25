import { supabase } from "../supabase";
import {
  truncName,
  serializeMember,
  serializeAccount,
  serializeAudioNote,
  serializeBankDetail,
  normalizeAccountType,
} from "../serializers";

// ── Types ──
type Row = Record<string, unknown>;

export interface Member {
  id: number;
  ssn: string | null;
  first_name: string;
  household_id: number;
  email: string | null;
  phone: string | null;
  address: string | null;
  employer: string | null;
  last_name: string | null;
  extra_data: string | null;
  created_at: string | null;
  updated_at: string | null;
  occupation: string | null;
  date_of_birth: string | null;
  marital_status: string | null;
  drivers_license_state: string | null;
  drivers_license_number: string | null;
  relationship_to_primary: string | null;
  drivers_license_issue_date: string | null;
  drivers_license_expiry_date: string | null;
}

export interface FinancialAccount {
  id: number;
  household_id: number;
  member_id: number | null;
  custodian: string | null;
  created_at: string | null;
  updated_at: string | null;
  account_type: string | null;
  account_value: number | null;
  account_number: string | null;
  beneficiary2_dob: string | null;
  beneficiary1_dob: string | null;
  beneficiary2_name: string | null;
  beneficiary1_name: string | null;
  years_experience_vas: number | null;
  primary_use_of_funds: string | null;
  years_experience_bonds: number | null;
  beneficiary2_percentage: string | null;
  years_experience_stocks: number | null;
  beneficiary1_percentage: string | null;
  account_decision_making: string | null;
  years_experience_options: number | null;
  years_experience_alternatives: number | null;
  years_experience_mutual_funds: number | null;
  years_experience_partnerships: number | null;
}

export interface BankDetail {
  id: number;
  household_id: number;
  bank_name: string | null;
  bank_type: string | null;
  account_number: string | null;
  routing_number: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AudioNote {
  id: number;
  household_id: number;
  file_name: string | null;
  transcript: string | null;
  summary: string | null;
  extracted_updates: string | null;
  created_at: string | null;
}

export interface HouseholdSummary {
  id: number;
  name: string;
  estimated_liquid_net_worth: number | null;
  estimated_total_net_worth: number | null;
  annual_income: number | null;
  tax_bracket: string | null;
  investment_objective: string | null;
  risk_tolerance: string | null;
  time_horizon: string | null;
  source_of_funds: string | null;
  liquidity_needs: string | null;
  liquidity_time_horizon: string | null;
  expense_range: string | null;
  extra_data: string | null;
  member_count: number;
  account_count: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface HouseholdDetail extends HouseholdSummary {
  members: Member[];
  audio_notes: AudioNote[];
  bank_details: BankDetail[];
  accounts: FinancialAccount[];
}

export interface InsightData {
  label: string;
  value: number;
}

export interface InsightChart {
  title: string;
  chart_type: string;
  data: InsightData[];
  description: string | null;
}

export interface InsightsResponse {
  charts: InsightChart[];
  summary: {
    total_aum: number;
    total_members: number;
    total_accounts: number;
    total_households: number;
    average_net_worth: number;
    total_annual_income: number;
    liquid_vs_total: Array<{ name: string; liquid: number; illiquid: number }>;
  } | null;
}

// Data Fetching
export async function getHouseholds(): Promise<HouseholdSummary[]> {
  const { data, error } = await supabase
    .from("households")
    .select("*, members(id), financial_accounts(id)")
    .order("name", { ascending: true });

  if (error) throw error;

  return ((data || []) as Row[]).map((h) => ({
    id: h.id as number,
    name: h.name as string,
    extra_data: h.extra_data as string | null,
    created_at: h.created_at as string | null,
    updated_at: h.updated_at as string | null,
    tax_bracket: h.tax_bracket as string | null,
    time_horizon: h.time_horizon as string | null,
    annual_income: h.annual_income as number | null,
    expense_range: h.expense_range as string | null,
    risk_tolerance: h.risk_tolerance as string | null,
    source_of_funds: h.source_of_funds as string | null,
    liquidity_needs: h.liquidity_needs as string | null,
    investment_objective: h.investment_objective as string | null,
    liquidity_time_horizon: h.liquidity_time_horizon as string | null,
    estimated_total_net_worth: h.estimated_total_net_worth as number | null,
    estimated_liquid_net_worth: h.estimated_liquid_net_worth as number | null,
    member_count: Array.isArray(h.members) ? h.members.length : 0,
    account_count: Array.isArray(h.financial_accounts)
      ? h.financial_accounts.length
      : 0,
  }));
}

export async function getHousehold(id: number): Promise<HouseholdDetail> {
  const { data, error } = await supabase
    .from("households")
    .select(
      "*, members(*), financial_accounts(*), bank_details(*), audio_notes(*)",
    )
    .eq("id", id)
    .single();

  if (error || !data) throw error || new Error("Household not found");

  const audioNotes = ((data.audio_notes || []) as Row[]).sort(
    (a, b) =>
      new Date(a.created_at as string).getTime() -
      new Date(b.created_at as string).getTime(),
  );

  return {
    id: data.id,
    name: data.name,
    created_at: data.created_at,
    updated_at: data.updated_at,
    extra_data: data.extra_data,
    tax_bracket: data.tax_bracket,
    time_horizon: data.time_horizon,
    expense_range: data.expense_range,
    annual_income: data.annual_income,
    risk_tolerance: data.risk_tolerance,
    source_of_funds: data.source_of_funds,
    liquidity_needs: data.liquidity_needs,
    investment_objective: data.investment_objective,
    members: (data.members || []).map(serializeMember),
    liquidity_time_horizon: data.liquidity_time_horizon,
    member_count: data.members ? data.members.length : 0,
    estimated_total_net_worth: data.estimated_total_net_worth,
    estimated_liquid_net_worth: data.estimated_liquid_net_worth,
    accounts: (data.financial_accounts || []).map(serializeAccount),
    audio_notes: audioNotes.map(serializeAudioNote) as AudioNote[],
    bank_details: (data.bank_details || []).map(serializeBankDetail),
    account_count: data.financial_accounts ? data.financial_accounts.length : 0,
  };
}

export async function deleteHousehold(id: number): Promise<void> {
  const { error } = await supabase.from("households").delete().eq("id", id);
  if (error) throw error;
}

// Insights
export async function getInsights(): Promise<InsightsResponse> {
  const { data: households, error } = await supabase
    .from("households")
    .select("*, members(*), financial_accounts(*)");
  if (error) throw error;
  if (!households || households.length === 0) {
    return { charts: [], summary: null };
  }

  const charts: InsightChart[] = [];
  const allAccounts: Row[] = (households as Row[]).flatMap(
    (h) => (h.financial_accounts as Row[]) || [],
  );

  // 1. Net Worth Comparison
  const netWorthData: InsightData[] = (households as Row[])
    .filter((h) => h.estimated_total_net_worth != null)
    .map((h) => ({
      label: truncName(h.name as string),
      value: h.estimated_total_net_worth as number,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  if (netWorthData.length > 0) {
    charts.push({
      title: "Total Net Worth by Household",
      chart_type: "bar",
      data: netWorthData,
      description: "Comparison of total net worth across all households",
    });
  }

  // 2. Liquid vs Total Net Worth
  const liquidVsTotal = (households as Row[])
    .filter(
      (h) =>
        h.estimated_liquid_net_worth != null &&
        h.estimated_total_net_worth != null,
    )
    .map((h) => ({
      name: truncName(h.name as string),
      liquid: h.estimated_liquid_net_worth as number,
      illiquid: Math.max(
        0,
        (h.estimated_total_net_worth as number) -
          (h.estimated_liquid_net_worth as number),
      ),
    }))
    .slice(0, 15);

  // 3. Income Distribution
  const incomeData: InsightData[] = (households as Row[])
    .filter((h) => h.annual_income != null && (h.annual_income as number) > 0)
    .map((h) => ({
      label: truncName(h.name as string),
      value: h.annual_income as number,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  if (incomeData.length > 0) {
    charts.push({
      title: "Annual Income by Household",
      chart_type: "bar",
      data: incomeData,
      description: "Annual income distribution across households",
    });
  }

  // 4. Tax Bracket Distribution
  const taxBrackets: Record<string, number> = {};
  for (const h of households) {
    if (h.tax_bracket) {
      const bracket = h.tax_bracket.trim();
      taxBrackets[bracket] = (taxBrackets[bracket] || 0) + 1;
    }
  }
  if (Object.keys(taxBrackets).length > 0) {
    charts.push({
      title: "Tax Bracket Distribution",
      chart_type: "pie",
      data: Object.entries(taxBrackets).map(([k, v]) => ({
        label: k,
        value: v,
      })),
      description: "Distribution of households across tax brackets",
    });
  }

  // 5. Risk Tolerance Distribution
  const riskTolerances: Record<string, number> = {};
  for (const h of households) {
    if (h.risk_tolerance) {
      const rt = h.risk_tolerance
        .trim()
        .replace(
          /\w\S*/g,
          (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        );
      riskTolerances[rt] = (riskTolerances[rt] || 0) + 1;
    }
  }
  if (Object.keys(riskTolerances).length > 0) {
    charts.push({
      title: "Risk Tolerance Distribution",
      chart_type: "pie",
      data: Object.entries(riskTolerances)
        .sort(([, a], [, b]) => b - a)
        .map(([k, v]) => ({ label: k, value: v })),
      description: "Distribution of risk tolerance levels across households",
    });
  }

  // 6. Members per Household
  const memberCounts: InsightData[] = (households as Row[])
    .map((h) => ({
      label: truncName(h.name as string),
      value: h.members ? (h.members as Row[]).length : 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  if (memberCounts.length > 0) {
    charts.push({
      title: "Members per Household",
      chart_type: "bar",
      data: memberCounts,
      description: "Number of members in each household",
    });
  }

  // 7. Accounts per Household
  const accountCounts: InsightData[] = (households as Row[])
    .filter(
      (h) => h.financial_accounts && (h.financial_accounts as Row[]).length > 0,
    )
    .map((h) => ({
      label: truncName(h.name as string),
      value: (h.financial_accounts as Row[]).length,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  if (accountCounts.length > 0) {
    charts.push({
      title: "Financial Accounts per Household",
      chart_type: "bar",
      data: accountCounts,
      description: "Number of financial accounts per household",
    });
  }

  // 8. Account Type Distribution
  const accountTypes: Record<string, number> = {};
  for (const acc of allAccounts) {
    if (acc.account_type) {
      const key = normalizeAccountType((acc.account_type as string).trim());
      accountTypes[key] = (accountTypes[key] || 0) + 1;
    }
  }
  if (Object.keys(accountTypes).length > 0) {
    charts.push({
      title: "Account Type Distribution",
      chart_type: "pie",
      data: Object.entries(accountTypes)
        .sort(([, a], [, b]) => b - a)
        .map(([k, v]) => ({ label: k, value: v })),
      description: "Breakdown of financial account types across all households",
    });
  }

  // 9. Custodian Distribution
  const custodians: Record<string, number> = {};
  for (const acc of allAccounts) {
    if (acc.custodian) {
      const cust = (acc.custodian as string).trim();
      if (cust) custodians[cust] = (custodians[cust] || 0) + 1;
    }
  }
  if (Object.keys(custodians).length > 0) {
    charts.push({
      title: "Custodian Distribution",
      chart_type: "pie",
      data: Object.entries(custodians)
        .sort(([, a], [, b]) => b - a)
        .map(([k, v]) => ({ label: k, value: v })),
      description: "Distribution of accounts across custodians",
    });
  }

  // 10. Income vs Net Worth Ratio
  const incomeVsNw: InsightData[] = (households as Row[])
    .filter(
      (h) =>
        h.annual_income != null &&
        h.estimated_total_net_worth != null &&
        (h.annual_income as number) > 0,
    )
    .map((h) => ({
      label: truncName(h.name as string),
      value:
        Math.round(
          ((h.estimated_total_net_worth as number) /
            (h.annual_income as number)) *
            10,
        ) / 10,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  if (incomeVsNw.length > 0) {
    charts.push({
      title: "Net Worth to Income Ratio",
      chart_type: "bar",
      data: incomeVsNw,
      description:
        "How many times their annual income is their total net worth (higher = more accumulated wealth)",
    });
  }

  // 11. Investment Objective Distribution
  const objectives: Record<string, number> = {};
  for (const h of households) {
    if (h.investment_objective) {
      const obj = h.investment_objective
        .trim()
        .replace(
          /\w\S*/g,
          (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        );
      objectives[obj] = (objectives[obj] || 0) + 1;
    }
  }
  if (Object.keys(objectives).length > 0) {
    charts.push({
      title: "Investment Objective Distribution",
      chart_type: "pie",
      data: Object.entries(objectives).map(([k, v]) => ({
        label: k,
        value: v,
      })),
      description: "Primary investment objectives across households",
    });
  }

  // Summary
  const hhWithNw = (households as Row[]).filter(
    (h) => h.estimated_total_net_worth != null,
  );
  const totalNetWorth = hhWithNw.reduce(
    (sum: number, h) => sum + ((h.estimated_total_net_worth as number) || 0),
    0,
  );
  const totalIncome = (households as Row[]).reduce(
    (sum: number, h) => sum + ((h.annual_income as number) || 0),
    0,
  );
  const totalMembers = (households as Row[]).reduce(
    (sum: number, h) => sum + (h.members ? (h.members as Row[]).length : 0),
    0,
  );
  const totalAccounts = (households as Row[]).reduce(
    (sum: number, h) =>
      sum + (h.financial_accounts ? (h.financial_accounts as Row[]).length : 0),
    0,
  );
  const avgNetWorth = hhWithNw.length > 0 ? totalNetWorth / hhWithNw.length : 0;

  return {
    charts,
    summary: {
      total_aum: totalNetWorth,
      total_members: totalMembers,
      total_accounts: totalAccounts,
      liquid_vs_total: liquidVsTotal,
      average_net_worth: avgNetWorth,
      total_annual_income: totalIncome,
      total_households: households.length,
    },
  };
}

export async function getHouseholdInsights(
  id: number,
): Promise<{ charts: InsightChart[]; summary: Record<string, unknown> }> {
  const { data: household, error } = await supabase
    .from("households")
    .select("*, members(*), financial_accounts(*), audio_notes(*)")
    .eq("id", id)
    .single();
  if (error || !household) throw error || new Error("Household not found");

  const charts: InsightChart[] = [];
  const members = household.members || [];
  const accounts = household.financial_accounts || [];

  // 1. Liquid vs Illiquid Net Worth
  if (
    household.estimated_liquid_net_worth != null &&
    household.estimated_total_net_worth != null
  ) {
    const illiquid = Math.max(
      0,
      household.estimated_total_net_worth -
        household.estimated_liquid_net_worth,
    );
    charts.push({
      title: "Net Worth Breakdown",
      chart_type: "pie",
      data: [
        { label: "Liquid", value: household.estimated_liquid_net_worth },
        { label: "Illiquid", value: illiquid },
      ],
      description: "Breakdown of liquid vs illiquid net worth",
    });
  }

  // 2. Account types
  const accountTypes: Record<string, number> = {};
  for (const acc of accounts) {
    if (acc.account_type) {
      const at = normalizeAccountType(acc.account_type.trim());
      accountTypes[at] = (accountTypes[at] || 0) + 1;
    }
  }
  if (Object.keys(accountTypes).length > 0) {
    charts.push({
      title: "Account Types",
      chart_type: "pie",
      data: Object.entries(accountTypes).map(([k, v]) => ({
        label: k,
        value: v,
      })),
      description: "Distribution of account types in this household",
    });
  }

  // 3. Accounts per member
  const memberAccounts: Record<string, number> = {};
  for (const acc of accounts) {
    if (acc.member_id) {
      const member = (members as Row[]).find((m) => m.id === acc.member_id);
      if (member) {
        const name = `${member.first_name} ${member.last_name || ""}`.trim();
        memberAccounts[name] = (memberAccounts[name] || 0) + 1;
      }
    }
  }
  if (Object.keys(memberAccounts).length > 0) {
    charts.push({
      title: "Accounts per Member",
      chart_type: "bar",
      data: Object.entries(memberAccounts).map(([k, v]) => ({
        label: k,
        value: v,
      })),
      description: "Number of accounts held by each member",
    });
  }

  // 4. Investment experience
  const expFields: Record<string, string> = {
    Bonds: "years_experience_bonds",
    Stocks: "years_experience_stocks",
    Alternatives: "years_experience_alternatives",
    VAs: "years_experience_vas",
    "Mutual Funds": "years_experience_mutual_funds",
    Options: "years_experience_options",
    Partnerships: "years_experience_partnerships",
  };

  const expData: InsightData[] = [];
  for (const [label, attr] of Object.entries(expFields)) {
    let maxVal = 0;
    for (const acc of accounts) {
      const val = acc[attr] as number | null;
      if (val != null && val > maxVal) maxVal = val;
    }
    if (maxVal > 0) expData.push({ label, value: maxVal });
  }
  if (expData.length > 0) {
    charts.push({
      title: "Investment Experience (Years)",
      chart_type: "bar",
      data: expData,
      description:
        "Years of investment experience across different asset classes (max across all accounts)",
    });
  }

  const summary = {
    name: household.name,
    total_members: members.length,
    total_accounts: accounts.length,
    estimated_liquid_net_worth: household.estimated_liquid_net_worth,
    estimated_total_net_worth: household.estimated_total_net_worth,
    annual_income: household.annual_income,
    tax_bracket: household.tax_bracket,
    has_audio_notes: household.audio_notes
      ? household.audio_notes.length > 0
      : false,
    audio_notes_count: household.audio_notes ? household.audio_notes.length : 0,
  };

  return { charts, summary };
}

// ── Uploads ──
export async function uploadExcel(
  file: File,
): Promise<{ message: string; stats: Record<string, number> }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/upload/excel", {
    method: "POST",
    body: formData,
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.detail || "Upload failed");

  return body;
}

export async function uploadAudio(
  file: File,
  householdId: number,
): Promise<{ message: string; result: Record<string, unknown> }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("household_id", householdId.toString());

  const res = await fetch("/api/upload/audio", {
    method: "POST",
    body: formData,
  });

  const body = await res.json();
  if (!res.ok) throw new Error(body.detail || "Upload failed");
  return body;
}
