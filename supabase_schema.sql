-- WealthView Database Schema for Supabase
-- Run this in the Supabase SQL Editor to create all tables

-- Households
create table if not exists households (
  id bigint generated always as identity primary key,
  name varchar not null unique,
  extra_data text,
  estimated_liquid_net_worth float8,
  estimated_total_net_worth float8,
  annual_income float8,
  tax_bracket varchar,
  investment_objective varchar,
  risk_tolerance varchar,
  time_horizon varchar,
  source_of_funds varchar,
  liquidity_needs varchar,
  liquidity_time_horizon varchar,
  expense_range varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Members
create table if not exists members (
  id bigint generated always as identity primary key,
  household_id bigint not null references households(id) on delete cascade,
  first_name varchar not null,
  last_name varchar,
  date_of_birth varchar,
  email varchar,
  phone varchar,
  address varchar,
  ssn varchar,
  occupation varchar,
  employer varchar,
  marital_status varchar,
  relationship_to_primary varchar,
  drivers_license_number varchar,
  drivers_license_state varchar,
  drivers_license_issue_date varchar,
  drivers_license_expiry_date varchar,
  extra_data text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Financial Accounts
create table if not exists financial_accounts (
  id bigint generated always as identity primary key,
  household_id bigint not null references households(id) on delete cascade,
  member_id bigint references members(id) on delete set null,
  account_type varchar,
  custodian varchar,
  account_number varchar,
  account_value float8,
  account_decision_making varchar,
  primary_use_of_funds varchar,
  years_experience_bonds int,
  years_experience_stocks int,
  years_experience_alternatives int,
  years_experience_vas int,
  years_experience_mutual_funds int,
  years_experience_options int,
  years_experience_partnerships int,
  beneficiary1_name varchar,
  beneficiary1_percentage varchar,
  beneficiary1_dob varchar,
  beneficiary2_name varchar,
  beneficiary2_percentage varchar,
  beneficiary2_dob varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Bank Details
create table if not exists bank_details (
  id bigint generated always as identity primary key,
  household_id bigint not null references households(id) on delete cascade,
  bank_name varchar,
  bank_type varchar,
  account_number varchar,
  routing_number varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Audio Notes
create table if not exists audio_notes (
  id bigint generated always as identity primary key,
  household_id bigint not null references households(id) on delete cascade,
  file_name varchar,
  transcript text,
  summary text,
  extracted_updates text,
  created_at timestamptz default now()
);

-- Auto-update updated_at on row changes
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger households_updated_at before update on households
  for each row execute function update_updated_at();

create trigger members_updated_at before update on members
  for each row execute function update_updated_at();

create trigger financial_accounts_updated_at before update on financial_accounts
  for each row execute function update_updated_at();

create trigger bank_details_updated_at before update on bank_details
  for each row execute function update_updated_at();
