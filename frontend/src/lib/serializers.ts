function maskSSN(ssn: string | null): string | null {
  if (!ssn) return null;
  const clean = ssn.replace(/\D/g, "");
  if (clean.length >= 4) return `***-**-${clean.slice(-4)}`;
  return "***-**-****";
}

function maskAccountNumber(acctNo: string | null): string | null {
  if (!acctNo) return null;
  const clean = acctNo.replace(/\D/g, "");
  if (clean.length >= 4) return `****${clean.slice(-4)}`;
  return "****";
}

function maskDL(dl: string | null): string | null {
  if (!dl) return null;
  if (dl.length >= 4) return `****${dl.slice(-4)}`;
  return "****";
}

export function serializeMember(m: Record<string, unknown>) {
  return {
    id: m.id,
    household_id: m.household_id,
    first_name: m.first_name,
    last_name: m.last_name,
    date_of_birth: m.date_of_birth,
    email: m.email,
    phone: m.phone,
    address: m.address,
    ssn: maskSSN(m.ssn as string | null),
    occupation: m.occupation,
    employer: m.employer,
    marital_status: m.marital_status,
    relationship_to_primary: m.relationship_to_primary,
    drivers_license_number: maskDL(m.drivers_license_number as string | null),
    drivers_license_state: m.drivers_license_state,
    drivers_license_issue_date: m.drivers_license_issue_date,
    drivers_license_expiry_date: m.drivers_license_expiry_date,
    extra_data: m.extra_data,
    created_at: m.created_at,
    updated_at: m.updated_at,
  };
}

export function serializeAccount(a: Record<string, unknown>) {
  return {
    id: a.id,
    household_id: a.household_id,
    member_id: a.member_id,
    account_type: a.account_type,
    custodian: a.custodian,
    account_number: maskAccountNumber(a.account_number as string | null),
    account_value: a.account_value,
    account_decision_making: a.account_decision_making,
    primary_use_of_funds: a.primary_use_of_funds,
    years_experience_bonds: a.years_experience_bonds,
    years_experience_stocks: a.years_experience_stocks,
    years_experience_alternatives: a.years_experience_alternatives,
    years_experience_vas: a.years_experience_vas,
    years_experience_mutual_funds: a.years_experience_mutual_funds,
    years_experience_options: a.years_experience_options,
    years_experience_partnerships: a.years_experience_partnerships,
    beneficiary1_name: a.beneficiary1_name,
    beneficiary1_percentage: a.beneficiary1_percentage,
    beneficiary1_dob: a.beneficiary1_dob,
    beneficiary2_name: a.beneficiary2_name,
    beneficiary2_percentage: a.beneficiary2_percentage,
    beneficiary2_dob: a.beneficiary2_dob,
    created_at: a.created_at,
    updated_at: a.updated_at,
  };
}

export function serializeBankDetail(b: Record<string, unknown>) {
  return {
    id: b.id,
    household_id: b.household_id,
    bank_name: b.bank_name,
    bank_type: b.bank_type,
    account_number: maskAccountNumber(b.account_number as string | null),
    routing_number: maskAccountNumber(b.routing_number as string | null),
    created_at: b.created_at,
    updated_at: b.updated_at,
  };
}

export function serializeAudioNote(n: Record<string, unknown>) {
  return {
    id: n.id,
    household_id: n.household_id,
    file_name: n.file_name,
    transcript: n.transcript,
    summary: n.summary,
    extracted_updates: n.extracted_updates,
    created_at: n.created_at,
  };
}

export function truncName(name: string, maxLen = 20): string {
  return name.length > maxLen ? name.substring(0, maxLen) + "..." : name;
}

export function normalizeAccountType(atype: string): string {
  const lower = atype.toLowerCase();
  if (lower.includes("ira") && lower.includes("roth")) return "Roth IRA";
  if (
    lower.includes("ira") &&
    (lower.includes("rollover") || lower.includes("roll"))
  )
    return "Rollover IRA";
  if (lower.includes("ira") && lower.includes("sep")) return "SEP IRA";
  if (lower.includes("ira") && lower.includes("simple")) return "SIMPLE IRA";
  if (lower.includes("ira") && lower.includes("bene")) return "Beneficiary IRA";
  if (lower.includes("ira")) return "IRA";
  if (lower.includes("trust")) return "Trust";
  if (lower.includes("joint") || lower.includes("jtwros")) return "Joint";
  if (lower.includes("tod")) return "Individual TOD";
  if (lower.includes("individual")) return "Individual";
  if (lower.includes("529")) return "529 Plan";
  if (lower.includes("401")) return "401(k)";
  if (lower.includes("ugma")) return "UGMA";
  return "Other";
}
