import fs from "fs";
import os from "os";
import path from "path";
import { getServerSupabase } from "../../supabase";
import { getOpenAIClient } from "./openaiClient";

const WHISPER_MAX_BYTES = 25 * 1024 * 1024;

const WRITABLE_HOUSEHOLD_FIELDS = new Set([
  "annual_income",
  "estimated_liquid_net_worth",
  "estimated_total_net_worth",
  "tax_bracket",
  "investment_objective",
  "risk_tolerance",
  "time_horizon",
  "source_of_funds",
  "liquidity_needs",
  "liquidity_time_horizon",
  "expense_range",
  "extra_data",
]);

const WRITABLE_MEMBER_FIELDS = new Set([
  "first_name",
  "last_name",
  "date_of_birth",
  "email",
  "phone",
  "address",
  "occupation",
  "employer",
  "marital_status",
  "relationship_to_primary",
  "drivers_license_number",
  "drivers_license_state",
  "drivers_license_issue_date",
  "drivers_license_expiry_date",
  "extra_data",
]);

const WRITABLE_ACCOUNT_FIELDS = new Set([
  "account_type",
  "custodian",
  "account_number",
  "account_value",
  "account_decision_making",
  "primary_use_of_funds",
  "years_experience_bonds",
  "years_experience_stocks",
  "years_experience_alternatives",
  "years_experience_vas",
  "years_experience_mutual_funds",
  "years_experience_options",
  "years_experience_partnerships",
  "beneficiary1_name",
  "beneficiary1_percentage",
  "beneficiary1_dob",
  "beneficiary2_name",
  "beneficiary2_percentage",
  "beneficiary2_dob",
]);

async function transcribeAudio(
  fileContent: Buffer,
  filename: string,
): Promise<string> {
  if (fileContent.length > WHISPER_MAX_BYTES) {
    throw new Error(
      `Audio file exceeds Whisper's 25 MB limit (${(fileContent.length / (1024 * 1024)).toFixed(1)} MB provided)`,
    );
  }

  const openai = getOpenAIClient();
  const suffix = path.extname(filename) || ".mp3";
  const tmpPath = path.join(os.tmpdir(), `audio_${Date.now()}${suffix}`);

  try {
    fs.writeFileSync(tmpPath, fileContent);

    const transcript = await openai.audio.transcriptions.create({
      model: "whisper-1",
      file: fs.createReadStream(tmpPath),
      response_format: "text",
    });

    return transcript as unknown as string;
  } finally {
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
  }
}

async function extractUpdatesFromTranscript(
  transcript: string,
  householdName: string,
): Promise<Record<string, unknown>> {
  const openai = getOpenAIClient();
  let result: Record<string, unknown>;

  const prompt = `You are a financial data extraction assistant. Analyze this transcript of a conversation between a wealth manager and a client from the household "${householdName}".

Extract any updates, corrections, or new information mentioned in the conversation. Return a JSON object with the following structure:

{
    "summary": "A brief summary of the conversation",
    "household_updates": {
        "annual_income": null or number,
        "estimated_liquid_net_worth": null or number,
        "estimated_total_net_worth": null or number,
        "tax_bracket": null or string,
        "investment_objective": null or string,
        "risk_tolerance": null or string,
        "time_horizon": null or string
    },
    "member_updates": [
        {
            "first_name": "string",
            "last_name": "string or null",
            "updates": {
                "occupation": null or string,
                "employer": null or string,
                "phone": null or string,
                "email": null or string,
                "address": null or string,
                "marital_status": null or string
            }
        }
    ],
    "account_updates": [
        {
            "member_first_name": "string",
            "account_type": "string",
            "updates": {
                "account_value": null or number,
                "custodian": null or string
            }
        }
    ],
    "new_information": [
        "Any new goals, preferences, or details mentioned"
    ],
    "corrections": [
        "Any corrections to existing data mentioned"
    ]
}

Only include fields that were actually mentioned or can be reasonably inferred from the conversation. Use null for fields not discussed.

Transcript:
${transcript}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a precise financial data extraction assistant. Always return valid JSON.",
      },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.1,
  });

  try {
    result = JSON.parse(response.choices[0].message.content || "{}");
  } catch {
    result = {};
  }

  result.summary = result.summary || "";
  result.corrections = result.corrections || [];
  result.member_updates = result.member_updates || [];
  result.account_updates = result.account_updates || [];
  result.new_information = result.new_information || [];
  result.household_updates = result.household_updates || {};

  return result;
}

async function applyUpdates(
  household: Record<string, unknown>,
  updates: Record<string, unknown>,
): Promise<string[]> {
  const supabase = getServerSupabase();
  const changesMade: string[] = [];

  // Apply Household Updates
  const hhUpdates = (updates.household_updates || {}) as Record<
    string,
    unknown
  >;
  const hhPatch: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(hhUpdates)) {
    if (value != null && WRITABLE_HOUSEHOLD_FIELDS.has(field)) {
      const oldValue = household[field];
      hhPatch[field] = value;
      changesMade.push(`Household ${field}: ${oldValue} -> ${value}`);
    }
  }
  if (Object.keys(hhPatch).length > 0) {
    const { error } = await supabase
      .from("households")
      .update(hhPatch)
      .eq("id", household.id as number);
    if (error) throw error;
  }

  // Apply Member Updates
  const memberUpdates = (updates.member_updates || []) as Record<
    string,
    unknown
  >[];
  for (const mu of memberUpdates) {
    const firstName = mu.first_name as string;
    if (!firstName) continue;

    let query = supabase
      .from("members")
      .select("*")
      .eq("household_id", household.id as number)
      .ilike("first_name", firstName);

    if (mu.last_name) {
      query = query.ilike("last_name", mu.last_name as string);
    }

    const { data: members } = await query;
    const member = members && members.length > 0 ? members[0] : null;

    if (member && mu.updates) {
      const memberPatch: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(
        mu.updates as Record<string, unknown>,
      )) {
        if (value != null && WRITABLE_MEMBER_FIELDS.has(field)) {
          const oldValue = member[field];
          memberPatch[field] = value;
          changesMade.push(
            `Member ${firstName} ${field}: ${oldValue} -> ${value}`,
          );
        }
      }
      if (Object.keys(memberPatch).length > 0) {
        const { error } = await supabase
          .from("members")
          .update(memberPatch)
          .eq("id", member.id);
        if (error) throw error;
      }
    }
  }

  // Apply Account Updates
  const accountUpdates = (updates.account_updates || []) as Record<
    string,
    unknown
  >[];
  for (const au of accountUpdates) {
    const memberName = au.member_first_name as string;
    const accountType = au.account_type as string;
    if (!memberName || !accountType) continue;

    const { data: members } = await supabase
      .from("members")
      .select("id")
      .eq("household_id", household.id as number)
      .ilike("first_name", memberName)
      .limit(1);

    const member = members && members.length > 0 ? members[0] : null;
    if (!member) continue;

    const { data: accounts } = await supabase
      .from("financial_accounts")
      .select("*")
      .eq("member_id", member.id)
      .ilike("account_type", accountType)
      .limit(1);

    const account = accounts && accounts.length > 0 ? accounts[0] : null;
    if (account && au.updates) {
      const acctPatch: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(
        au.updates as Record<string, unknown>,
      )) {
        if (value != null && WRITABLE_ACCOUNT_FIELDS.has(field)) {
          const oldValue = account[field];
          acctPatch[field] = value;
          changesMade.push(
            `Account ${accountType} ${field}: ${oldValue} -> ${value}`,
          );
        }
      }
      if (Object.keys(acctPatch).length > 0) {
        const { error } = await supabase
          .from("financial_accounts")
          .update(acctPatch)
          .eq("id", account.id);
        if (error) throw error;
      }
    }
  }

  return changesMade;
}

export async function processAudio(
  fileContent: Buffer,
  filename: string,
  householdId: number,
): Promise<Record<string, unknown>> {
  const supabase = getServerSupabase();

  const { data: household, error: hhError } = await supabase
    .from("households")
    .select("*")
    .eq("id", householdId)
    .single();

  if (hhError || !household) {
    return { error: "Household not found" };
  }

  // Step 1: Transcribe
  const transcript = await transcribeAudio(fileContent, filename);

  // Step 2: Extract Updates
  const updates = await extractUpdatesFromTranscript(
    transcript,
    household.name as string,
  );

  // Step 3: Apply Updates
  const changes = await applyUpdates(
    household as Record<string, unknown>,
    updates,
  );

  // Step 4: Save Audio Note
  const { error: noteError } = await supabase.from("audio_notes").insert({
    transcript,
    file_name: filename,
    household_id: householdId,
    summary: (updates.summary as string) || "",
    extracted_updates: JSON.stringify({
      updates,
      changes_applied: changes,
    }),
  });
  if (noteError) throw noteError;

  return {
    transcript,
    changes_applied: changes,
    updates_extracted: updates,
    summary: (updates.summary as string) || "",
    corrections: updates.corrections || [],
    new_information: updates.new_information || [],
  };
}
