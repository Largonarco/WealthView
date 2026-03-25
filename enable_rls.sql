-- Enable Row Level Security on all tables
alter table households enable row level security;
alter table members enable row level security;
alter table financial_accounts enable row level security;
alter table bank_details enable row level security;
alter table audio_notes enable row level security;

-- Allow anon role to read all rows (public read access)
create policy "anon_read_households" on households
  for select to anon using (true);

create policy "anon_read_members" on members
  for select to anon using (true);

create policy "anon_read_financial_accounts" on financial_accounts
  for select to anon using (true);

create policy "anon_read_bank_details" on bank_details
  for select to anon using (true);

create policy "anon_read_audio_notes" on audio_notes
  for select to anon using (true);

-- Allow anon role to delete households (used by client-side deleteHousehold)
create policy "anon_delete_households" on households
  for delete to anon using (true);

-- Note: inserts and updates go through the service_role key
-- which bypasses RLS entirely, so no write policies are needed for anon.
