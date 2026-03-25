import * as XLSX from "xlsx";
import { getServerSupabase } from "../../supabase";
import { getOpenAIClient } from "./openaiClient";

// Types
interface GPTColumnResult {
  mapping: Record<string, string | null>;
  scope: Record<string, "household" | "member">;
}

interface ProcessResult {
  error?: string;
  members_added?: number;
  columns_mapped?: number;
  accounts_added?: number;
  columns_unmapped?: number;
  households_created?: number;
  households_updated?: number;
  bank_details_added?: number;
}

// Helpers
function safeInt(value: unknown): number | null {
  if (value == null || value === "") return null;

  const num = parseInt(String(value).trim(), 10);
  return isNaN(num) ? null : num;
}

function safeStr(value: unknown): string | null {
  if (value == null) return null;

  if (value instanceof Date) {
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    const y = value.getFullYear();
    return `${m}/${d}/${y}`;
  }

  if (typeof value === "number" && value === Math.floor(value)) {
    const s = String(Math.floor(value)).trim();
    return s || null;
  }

  const s = String(value).trim();
  return s || null;
}

function parseCurrency(value: unknown): number | null {
  if (value == null || value === "") return null;

  if (typeof value === "number") return value;

  const cleaned = String(value).trim().replace(/[$,]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

// Expected Normalized Column Names
const EXPECTED_COLUMNS: Record<string, string> = {
  household_name:
    "The name of the household / client household / HH name. This is the grouping key.",
  first_name: "First name of the household member / client.",
  last_name: "Last name / surname of the household member / client.",
  account_type:
    "Type of financial account (e.g. IRA, Roth IRA, Joint, Trust, Individual, 401k, 529, etc.).",
  custodian:
    "The custodian / brokerage firm holding the account (e.g. Schwab, Fidelity).",
  phone: "Phone number of the member.",
  email: "Email address of the member.",
  address: "Mailing / home address of the member.",
  ssn: "Social Security Number (SSN) of the member.",
  dob: "Date of birth of the member.",
  occupation: "Occupation / job title of the member.",
  employer: "Employer / company the member works for.",
  tax_bracket: "Client / household tax bracket.",
  liquid_net_worth:
    "Estimated liquid net worth of the household (cash, stocks, bonds, etc.).",
  total_net_worth:
    "Estimated total net worth of the household (liquid + illiquid assets).",
  annual_income: "Annual income of the member or household.",
  exp_bonds: "Years of investment experience in bonds.",
  exp_stocks: "Years of investment experience in stocks.",
  exp_alternatives:
    "Years of investment experience in alternatives / alternative investments.",
  exp_vas: "Years of investment experience in variable annuities (VAs).",
  exp_mutual_funds: "Years of investment experience in mutual funds.",
  exp_options: "Years of investment experience in options.",
  exp_partnerships:
    "Years of investment experience in partnerships / limited partnerships.",
  investment_objective:
    "Primary investment objective (e.g. Growth, Income, Preservation).",
  risk_tolerance:
    "Risk tolerance level (e.g. Conservative, Moderate, Aggressive).",
  time_horizon: "Investment time horizon (e.g. Short-term, Long-term).",
  account_decision_making:
    "Who makes investment decisions for the account (e.g. Discretionary, Non-Discretionary).",
  source_of_funds:
    "Source of funds for the account (e.g. Salary, Inheritance, Business Income).",
  primary_use_of_funds:
    "Primary use / purpose of the account funds (e.g. Retirement, Education).",
  liquidity_needs:
    "Liquidity needs of the household (e.g. None, Moderate, Significant).",
  liquidity_time_horizon:
    "Liquidity time horizon of the household (e.g. None, Short-term, Long-term). This is separate from liquidity needs.",
  dl_number: "Driver's license or government ID number.",
  dl_state: "State that issued the driver's license / ID.",
  dl_issue_date: "Issue date of the driver's license / ID.",
  dl_expiry_date: "Expiration date of the driver's license / ID.",
  marital_status: "Marital status of the member (e.g. Single, Married).",
  relationship_to_primary:
    "Relationship of this member to the primary account holder (e.g. Spouse, Child).",
  bank_name: "Name of the bank for banking / ACH details.",
  bank_type:
    "Type of bank account (e.g. Checking, Savings). Sometimes labeled 'Bank Type - Checking/Savings'.",
  bank_account_no:
    "Bank account number. Note: this is the BANK account number, not a brokerage account number.",
  routing_number: "Bank routing number / ABA number for ACH transfers.",
  account_value:
    "Market value / balance / dollar value of the financial account.",
  expense_range: "Monthly or annual expense range of the household.",
  beneficiary1_name: "Name of the first / primary beneficiary.",
  beneficiary1_pct:
    "Percentage allocated to the first beneficiary (e.g. 100%, 50%).",
  beneficiary1_dob: "Date of birth of the first beneficiary.",
  beneficiary2_name: "Name of the second beneficiary.",
  beneficiary2_pct: "Percentage allocated to the second beneficiary.",
  beneficiary2_dob: "Date of birth of the second beneficiary.",
  account_number:
    "Brokerage / financial account number (not the bank account number).",
};

// GPT-based Column Normalization
/**
 * Calls GPT to:
 * 1. Map raw Excel column names as per given names.
 * 2. For columns it cannot map, classifies them as "household" or "member" scope.
 *
 * Both tasks are done in a single API call with a cheap model (gpt-4o-mini).
 */
async function getColumnMappingFromGPT(
  rawColumns: string[],
): Promise<GPTColumnResult> {
  const openai = getOpenAIClient();
  let parsed: Record<string, unknown>;

  const expectedList = Object.entries(EXPECTED_COLUMNS)
    .map(([key, desc]) => `  "${key}": ${desc}`)
    .join("\n");

  const prompt = `You are a data-mapping assistant. I have an Excel/CSV file with the following column headers (exactly as they appear in the file):

${JSON.stringify(rawColumns)}

I need you to do TWO things in a single JSON response.

**TASK 1 — Column mapping**
Map each column header to one of the following expected internal column names. Here are the expected columns and what they represent:

${expectedList}

**TASK 2 — Scope classification for unmapped columns**
For every column you could NOT map (i.e. you set to null in Task 1), classify whether it is:
- "household" — the column describes something about the household as a whole (e.g. advisor name, planning notes, household risk category, household goals)
- "member" — the column describes something about an individual person/member (e.g. citizenship, education level, preferred contact method, health status, personal notes)

This is a financial dataset where each row represents a member within a household. Household-level data is the same for everyone in the household. Member-level data is personal to each individual.

**Response format — return a single JSON object with exactly two keys:**
{
  "mapping": {
    "<exact original column header>": "<expected internal name>" or null,
    ...
  },
  "scope": {
    "<exact original column header>": "household" or "member",
    ...only include columns that are null in mapping...
  }
}

**Rules for mapping:**
1. Every original column header MUST appear as a key in "mapping".
2. Each expected internal column name should be used AT MOST once.
3. Be generous in matching — columns like "Phone #", "Phone Number", "Ph" should all map to "phone". Typos like "Years of Expience" should still match the closest expected column.
4. If a column clearly does not match any expected column, set its value to null.

**Rules for scope:**
1. Only include columns whose mapping value is null.
2. Every null-mapped column MUST appear in "scope".
3. When in doubt, prefer "member" — it is safer to store data per-person than to lose per-person variation.

Return ONLY the JSON object, no explanation.`;

  const response = await openai.chat.completions.create({
    temperature: 0,
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a precise data-mapping assistant. Always return valid JSON. Never include markdown fences or commentary.",
      },
      { role: "user", content: prompt },
    ],
  });
  const content = response.choices[0].message.content || "{}";

  try {
    parsed = JSON.parse(content);
  } catch {
    // Safe Fallback
    const mapping: Record<string, string | null> = {};
    const scope: Record<string, "household" | "member"> = {};
    for (const col of rawColumns) {
      mapping[col] = null;
      scope[col] = "member";
    }

    console.error("GPT returned invalid JSON for column mapping:", content);

    return { mapping, scope };
  }

  const scope: Record<string, "household" | "member"> = {};
  const mapping: Record<string, string | null> = (parsed.mapping ||
    {}) as Record<string, string | null>;

  // Validate Mapping: Expected Values Only
  const usedTargets = new Set<string>();
  const expectedKeys = new Set(Object.keys(EXPECTED_COLUMNS));

  for (const [rawCol, target] of Object.entries(mapping)) {
    if (target !== null) {
      if (!expectedKeys.has(target as string)) {
        mapping[rawCol] = null;
        console.warn(
          `GPT mapped "${rawCol}" to unknown target "${target}", discarding`,
        );
      } else if (usedTargets.has(target as string)) {
        mapping[rawCol] = null;
        console.warn(
          `GPT mapped "${rawCol}" to already-used target "${target}", discarding duplicate`,
        );
      } else {
        usedTargets.add(target as string);
      }
    }
  }

  // Check Unmapped Columns
  for (const col of rawColumns) {
    if (!(col in mapping)) {
      mapping[col] = null;
    }
  }

  // Build Validated Scope Map
  const rawScope: Record<string, string> = (parsed.scope || {}) as Record<
    string,
    string
  >;
  for (const [col, target] of Object.entries(mapping)) {
    if (target === null) {
      const gptScope = rawScope[col];
      // Fallback to "member"
      scope[col] =
        gptScope === "household" || gptScope === "member" ? gptScope : "member";
    }
  }

  return { mapping, scope };
}

/**
 * Sanitise a raw column header into a safe snake_case key.
 * Used as a fallback for columns GPT could not map.
 */
function sanitiseColumnName(col: string): string {
  return col
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/#/g, "")
    .replace(/\//g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

/**
 * Build a resolved column rename map from a GPT mapping.
 * Columns GPT mapped get the internal name; unmapped columns get a
 * sanitised fallback so no data is lost.
 */
function buildColMap(
  rawColumns: string[],
  gptMapping: Record<string, string | null>,
  gptScope: Record<string, "household" | "member">,
): {
  colMap: Record<string, string>;
  extraScope: Record<string, "household" | "member">;
} {
  const usedNames = new Set<string>();
  const colMap: Record<string, string> = {};
  const extraScope: Record<string, "household" | "member"> = {};

  for (const col of rawColumns) {
    const mapped = gptMapping[col];
    let target = mapped || sanitiseColumnName(col);
    // Deduplicate: Append Suffix, If Used
    if (usedNames.has(target)) {
      let i = 2;
      while (usedNames.has(`${target}_${i}`)) i++;
      target = `${target}_${i}`;
    }
    usedNames.add(target);
    colMap[col] = target;

    // Carry Over Scope Classification
    if (!mapped && col in gptScope) {
      extraScope[target] = gptScope[col];
    }
  }
  return { colMap, extraScope };
}

/**
 * Rename columns in every row according to a pre-computed colMap.
 */
function applyColumnMapping(
  rows: Record<string, unknown>[],
  colMap: Record<string, string>,
): Record<string, unknown>[] {
  return rows.map((row) => {
    const newRow: Record<string, unknown> = {};

    for (const [oldCol, newCol] of Object.entries(colMap)) {
      if (oldCol in row) {
        newRow[newCol] = row[oldCol];
      }
    }

    return newRow;
  });
}

function mergeSheets(
  sheets: Record<string, unknown>[][],
): Record<string, unknown>[] {
  if (sheets.length === 0) return [];
  if (sheets.length === 1) return sheets[0];

  // Group Sheets by Column Similarity — 80% Overlap Required
  const groups: Record<string, unknown>[][][] = [];
  for (const sheet of sheets) {
    if (sheet.length === 0) continue;
    const cols = new Set(Object.keys(sheet[0]));
    let merged = false;
    for (const group of groups) {
      const groupCols = new Set(Object.keys(group[0][0]));
      const overlap = [...cols].filter((c) => groupCols.has(c)).length;
      const union = new Set([...cols, ...groupCols]).size;
      if (union > 0 && overlap / union > 0.8) {
        group.push(sheet);
        merged = true;
        break;
      }
    }
    if (!merged) {
      groups.push([sheet]);
    }
  }

  // Select the largest group by total row count — discard unrelated sheets
  const mergedGroups = groups.map((group) => group.flat());
  if (mergedGroups.length === 1) return mergedGroups[0];

  let largest = mergedGroups[0];
  for (let i = 1; i < mergedGroups.length; i++) {
    if (mergedGroups[i].length > largest.length) {
      largest = mergedGroups[i];
    }
  }
  return largest;
}

function firstNonNull(
  rows: Record<string, unknown>[],
  field: string,
  converter: (v: unknown) => unknown = safeStr,
): unknown {
  for (const row of rows) {
    const val = converter(row[field]);
    if (val != null) return val;
  }

  return null;
}

export async function processExcel(
  fileContent: Buffer,
  filename: string,
): Promise<ProcessResult> {
  let allRows: Record<string, unknown>[];
  const isCsv = filename.toLowerCase().endsWith(".csv");
  let extraScope: Record<string, "household" | "member"> = {};

  try {
    // For Excel Files, Parse Date Cells -> JS Date objects
    // For CSV, No Typed Cells
    const workbook = XLSX.read(fileContent, {
      raw: isCsv,
      type: "buffer",
      cellDates: !isCsv,
    });

    // ── Step 1: Parse Every Sheet into Raw Rows ──
    const rawSheets: Record<string, unknown>[][] = [];
    if (isCsv) {
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
        raw: true,
      });
      if (rows.length > 0) rawSheets.push(rows);
    } else {
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(
          sheet,
          {
            raw: false,
            dateNF: 'mm"/"dd"/"yyyy',
          },
        );
        if (rows.length > 0) rawSheets.push(rows);
      }
    }
    if (rawSheets.length === 0) {
      return { error: "No data found in the file" };
    }

    // ── Step 2: Collect All Unique Column Headers Across Sheets ──
    const allRawColumns = new Set<string>();
    for (const sheet of rawSheets) {
      for (const col of Object.keys(sheet[0])) {
        allRawColumns.add(col);
      }
    }
    const uniqueColumns = [...allRawColumns];

    // ── Step 3: Single GPT Call - Map Every Header + Classify Extras ──
    const gptResult = await getColumnMappingFromGPT(uniqueColumns);
    const { colMap, extraScope: builtScope } = buildColMap(
      uniqueColumns,
      gptResult.mapping,
      gptResult.scope,
    );
    extraScope = builtScope;

    console.log("Extra column scopes:", extraScope);
    console.log("Column mapping resolved (single GPT call):", colMap);

    // ── Step 4: Apply Mapping to Every Sheet's Rows ──
    if (rawSheets.length === 1) {
      allRows = applyColumnMapping(rawSheets[0], colMap);
    } else {
      const normalizedSheets = rawSheets.map((sheet) =>
        applyColumnMapping(sheet, colMap),
      );
      allRows = mergeSheets(normalizedSheets);
    }
  } catch (err) {
    // Let OpenAI / API key Errors Propagate
    if (err instanceof Error && err.message?.includes("OPENAI_API_KEY")) {
      throw err;
    }
    return { error: `Error reading file: ${err}` };
  }
  if (allRows.length === 0) {
    return { error: "No data found in the file" };
  }
  // Check for household_name column
  if (!allRows[0].hasOwnProperty("household_name")) {
    return { error: "Could not find household name column in the data" };
  }

  const resolvedKeys = new Set(Object.keys(allRows[0]));
  const expectedKeys = new Set(Object.keys(EXPECTED_COLUMNS));
  const mappedCount = [...resolvedKeys].filter((k) =>
    expectedKeys.has(k),
  ).length;
  const unmappedCount = resolvedKeys.size - mappedCount;
  const extraColumnKeys = [...resolvedKeys].filter((k) => !expectedKeys.has(k));

  const stats: ProcessResult = {
    members_added: 0,
    accounts_added: 0,
    households_created: 0,
    households_updated: 0,
    bank_details_added: 0,
    columns_mapped: mappedCount,
    columns_unmapped: unmappedCount,
  };

  // Group by Household
  const householdGroups: Record<string, Record<string, unknown>[]> = {};
  for (const row of allRows) {
    const hhName = safeStr(row.household_name);
    if (!hhName) continue;
    if (!householdGroups[hhName]) {
      householdGroups[hhName] = [];
    }
    householdGroups[hhName].push(row);
  }

  const supabase = getServerSupabase();

  try {
    for (const [hhName, group] of Object.entries(householdGroups)) {
      // Get Household Data
      const hhData: Record<string, unknown> = {
        estimated_liquid_net_worth: firstNonNull(
          group,
          "liquid_net_worth",
          parseCurrency,
        ),
        estimated_total_net_worth: firstNonNull(
          group,
          "total_net_worth",
          parseCurrency,
        ),
        annual_income: firstNonNull(group, "annual_income", parseCurrency),
        tax_bracket: firstNonNull(group, "tax_bracket"),
        investment_objective: firstNonNull(group, "investment_objective"),
        risk_tolerance: firstNonNull(group, "risk_tolerance"),
        time_horizon: firstNonNull(group, "time_horizon"),
        source_of_funds: firstNonNull(group, "source_of_funds"),
        liquidity_needs: firstNonNull(group, "liquidity_needs"),
        liquidity_time_horizon: firstNonNull(group, "liquidity_time_horizon"),
        expense_range: firstNonNull(group, "expense_range"),
      };

      // Income: prefer the explicit household-level value from the Excel.
      // Only fall back to summing unique member incomes when no household value exists.
      if (hhData.annual_income == null) {
        const memberIncomes: Record<string, number> = {};
        for (const row of group) {
          const fn = safeStr(row.first_name);
          const ln = safeStr(row.last_name);
          const income = parseCurrency(row.annual_income);
          if (fn && income != null && income > 0) {
            const key = `${fn}_${ln}`;
            if (!(key in memberIncomes)) {
              memberIncomes[key] = income;
            }
          }
        }
        const totalIncome =
          Object.keys(memberIncomes).length > 0
            ? Object.values(memberIncomes).reduce((a, b) => a + b, 0)
            : null;
        if (totalIncome != null) {
          hhData.annual_income = totalIncome;
        }
      }

      // Collect Extra Data
      const householdExtras: Record<string, unknown> = {};
      const memberExtrasMap: Record<string, Record<string, unknown>> = {};

      if (extraColumnKeys.length > 0) {
        for (const extraKey of extraColumnKeys) {
          const scope = extraScope[extraKey] || "member";

          if (scope === "household") {
            const val = firstNonNull(group, extraKey);
            if (val != null) {
              householdExtras[extraKey] = val;
            }
          } else {
            for (const row of group) {
              const fn = safeStr(row.first_name);
              const ln = safeStr(row.last_name);
              if (!fn) continue;
              const mKey = `${fn}_${ln}`.toLowerCase();
              const val = safeStr(row[extraKey]);
              if (val != null) {
                if (!memberExtrasMap[mKey]) memberExtrasMap[mKey] = {};
                if (!(extraKey in memberExtrasMap[mKey])) {
                  memberExtrasMap[mKey][extraKey] = val;
                }
              }
            }
          }
        }
      }

      if (Object.keys(householdExtras).length > 0) {
        hhData.extra_data = JSON.stringify(householdExtras);
      }

      // Remove null values from hhData so we don't overwrite existing data with nulls
      const hhPatch: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(hhData)) {
        if (value != null) hhPatch[key] = value;
      }

      // Find / Create Household
      const { data: existingHh } = await supabase
        .from("households")
        .select("*")
        .eq("name", hhName)
        .limit(1)
        .single();

      let household: Record<string, unknown>;

      if (existingHh) {
        const { data: updated, error: updateErr } = await supabase
          .from("households")
          .update(hhPatch)
          .eq("id", existingHh.id)
          .select()
          .single();
        if (updateErr) throw updateErr;
        household = updated;
        stats.households_updated!++;
      } else {
        const { data: created, error: createErr } = await supabase
          .from("households")
          .insert({ name: hhName, ...hhPatch })
          .select()
          .single();
        if (createErr) throw createErr;
        household = created;
        stats.households_created!++;
      }

      // Pre-load Existing Household Members
      const { data: existingMembers } = await supabase
        .from("members")
        .select("*")
        .eq("household_id", household.id);
      const memberLookup = new Map<string, Record<string, unknown>>();
      for (const m of existingMembers || []) {
        const key = `${(m.first_name || "").toLowerCase()}_${(m.last_name || "").toLowerCase()}`;
        memberLookup.set(key, m);
      }

      // Pre-load Existing Household Accounts
      const { data: existingAccounts } = await supabase
        .from("financial_accounts")
        .select("*")
        .eq("household_id", household.id);
      const accountLookup = new Map<string, Record<string, unknown>>();
      for (const a of existingAccounts || []) {
        const key = `${a.member_id}_${(a.account_type || "").toLowerCase()}`;
        accountLookup.set(key, a);
      }

      // Pre-load Existing Household Bank Details
      const { data: existingBankDetails } = await supabase
        .from("bank_details")
        .select("*")
        .eq("household_id", household.id);
      const bankLookup = new Map<string, Record<string, unknown>>();
      for (const b of existingBankDetails || []) {
        const key = `${(b.bank_name || "").toLowerCase()}_${b.account_number || ""}`;
        bankLookup.set(key, b);
      }

      // Process Members and Accounts
      const seenMembers: Record<string, Record<string, unknown>> = {};

      for (const row of group) {
        const firstName = safeStr(row.first_name);
        const lastName = safeStr(row.last_name);
        if (!firstName) continue;

        const memberKey = `${firstName}_${lastName}`.toLowerCase();

        if (!(memberKey in seenMembers)) {
          const existingMember = memberLookup.get(memberKey) || null;

          const memberData: Record<string, unknown> = {
            first_name: firstName,
            last_name: lastName,
            date_of_birth: safeStr(row.dob),
            email: safeStr(row.email),
            phone: safeStr(row.phone),
            address: safeStr(row.address),
            ssn: safeStr(row.ssn),
            occupation: safeStr(row.occupation),
            employer: safeStr(row.employer),
            marital_status: safeStr(row.marital_status),
            relationship_to_primary: safeStr(row.relationship_to_primary),
            drivers_license_number: safeStr(row.dl_number),
            drivers_license_state: safeStr(row.dl_state),
            drivers_license_issue_date: safeStr(row.dl_issue_date),
            drivers_license_expiry_date: safeStr(row.dl_expiry_date),
          };

          // Attach Member Level Extra Data
          const memberExtras = memberExtrasMap[memberKey];
          if (memberExtras && Object.keys(memberExtras).length > 0) {
            memberData.extra_data = JSON.stringify(memberExtras);
          }

          // Build patch with only non-null values
          const memberPatch: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(memberData)) {
            if (value != null) memberPatch[key] = value;
          }

          if (existingMember) {
            const { data: updated, error: err } = await supabase
              .from("members")
              .update(memberPatch)
              .eq("id", existingMember.id)
              .select()
              .single();
            if (err) throw err;
            seenMembers[memberKey] = updated;
          } else {
            const { data: created, error: err } = await supabase
              .from("members")
              .insert({ household_id: household.id, ...memberPatch })
              .select()
              .single();
            if (err) throw err;
            memberLookup.set(memberKey, created);
            seenMembers[memberKey] = created;
            stats.members_added!++;
          }
        }

        const member = seenMembers[memberKey];

        // Process Account
        const accountType = safeStr(row.account_type);
        if (accountType) {
          const acctKey = `${member.id}_${accountType.toLowerCase()}`;
          const existingAccount = accountLookup.get(acctKey) || null;

          const accountData: Record<string, unknown> = {
            account_type: accountType,
            account_number: safeStr(row.account_number),
            custodian: safeStr(row.custodian),
            account_value: parseCurrency(row.account_value),
            account_decision_making: safeStr(row.account_decision_making),
            primary_use_of_funds: safeStr(row.primary_use_of_funds),
            years_experience_bonds: safeInt(row.exp_bonds),
            years_experience_stocks: safeInt(row.exp_stocks),
            years_experience_alternatives: safeInt(row.exp_alternatives),
            years_experience_vas: safeInt(row.exp_vas),
            years_experience_mutual_funds: safeInt(row.exp_mutual_funds),
            years_experience_options: safeInt(row.exp_options),
            years_experience_partnerships: safeInt(row.exp_partnerships),
            beneficiary1_name: safeStr(row.beneficiary1_name),
            beneficiary1_percentage: safeStr(row.beneficiary1_pct),
            beneficiary1_dob: safeStr(row.beneficiary1_dob),
            beneficiary2_name: safeStr(row.beneficiary2_name),
            beneficiary2_percentage: safeStr(row.beneficiary2_pct),
            beneficiary2_dob: safeStr(row.beneficiary2_dob),
          };

          // Build patch with only non-null values
          const acctPatch: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(accountData)) {
            if (value != null) acctPatch[key] = value;
          }

          if (existingAccount) {
            const { error: err } = await supabase
              .from("financial_accounts")
              .update(acctPatch)
              .eq("id", existingAccount.id);
            if (err) throw err;
          } else {
            const { data: created, error: err } = await supabase
              .from("financial_accounts")
              .insert({
                household_id: household.id,
                member_id: member.id,
                ...acctPatch,
              })
              .select()
              .single();
            if (err) throw err;
            accountLookup.set(acctKey, created);
            stats.accounts_added!++;
          }
        }

        // Process Bank Details
        const bankName = safeStr(row.bank_name);
        if (bankName) {
          const bankAccountNo = safeStr(row.bank_account_no);
          const bankKey = `${bankName.toLowerCase()}_${bankAccountNo || ""}`;
          const existingBank = bankLookup.get(bankKey) || null;

          if (!existingBank) {
            const { data: created, error: err } = await supabase
              .from("bank_details")
              .insert({
                household_id: household.id,
                bank_name: bankName,
                bank_type: safeStr(row.bank_type),
                account_number: bankAccountNo,
                routing_number: safeStr(row.routing_number),
              })
              .select()
              .single();
            if (err) throw err;
            bankLookup.set(bankKey, created);
            stats.bank_details_added!++;
          }
        }
      }
    }
  } catch (err) {
    console.error("Error processing Excel file:", err);
    return { error: `Error processing file: ${err}` };
  }

  return stats;
}
