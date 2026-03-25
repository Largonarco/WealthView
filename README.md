# WealthView — Household Financial Data Manager

A full-stack application that helps financial advisors manage and understand their clients' financial data by ingesting Excel files and audio recordings, then presenting the data with meaningful insights and visualizations.

## Live Demo

> _Placeholder — add your hosted application link here after deployment._

---

## Tech Stack

- **Next.js** (App Router) with **TypeScript** — Full-stack React framework with server-side API routes
- **React** — UI component library
- **Supabase** — Managed PostgreSQL database with REST API via `@supabase/supabase-js`
- **OpenAI SDK** — GPT-4o-mini for intelligent column mapping & data extraction; Whisper for audio transcription
- **xlsx** — Excel and CSV file parsing (runs in Next.js API routes)
- **Tailwind CSS** — Utility-first styling
- **shadcn/ui** — Accessible, composable UI primitives
- **Recharts** — Composable charting library for data visualizations
- **Lucide React** — Icon library

---

## Features

### Data Processing

- **Excel Parsing**: Ingests `.xlsx`, `.xls`, and `.csv` files with variable column names. Uses GPT-4o-mini to intelligently map arbitrary column headers to expected internal fields — no hardcoded lookup table, so it handles typos, abbreviations, and novel naming conventions gracefully. Supports creating new households and enriching/updating existing ones.
- **Audio Processing**: Transcribes audio recordings using OpenAI Whisper, then extracts structured updates (financial changes, corrections, new information) using GPT-4o-mini. Automatically applies extracted updates to the database.

### Data Management

- Relational schema supporting **Households → Members → Financial Accounts** with bank details and audio notes
- Deduplication logic for members and accounts on re-upload
- Household-level aggregation of financial metrics
- PII masking (SSN, bank accounts, driver's license) at the data layer

### Frontend Application

- **Household Listing Page**: Card grid with search, summary statistics (total AUM, members, accounts), and quick navigation
- **Household Detail Page**: Tabbed interface with Overview, Members, Accounts, Bank Details, Audio Notes, and per-household Insights
- **Upload Dialog**: Drag-and-drop file upload for both Excel and audio files with real-time processing feedback
- **Insights Page**: Global analytics dashboard with 11 chart types:
  1. Total Net Worth by Household (bar)
  2. Liquid vs Illiquid Net Worth (stacked bar)
  3. Annual Income by Household (bar)
  4. Tax Bracket Distribution (donut)
  5. Risk Tolerance Distribution (donut)
  6. Members per Household (bar)
  7. Accounts per Household (bar)
  8. Account Type Distribution (donut)
  9. Custodian Distribution (donut)
  10. Net Worth to Income Ratio (bar)
  11. Investment Objective Distribution (donut)

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                   Next.js App                    │
│                                                  │
│  ┌────────────┐    ┌──────────────────────────┐ │
│  │  Frontend   │    │  API Routes (server-side) │ │
│  │  (React)    │    │  /api/upload/excel        │ │
│  │             │    │  /api/upload/audio         │ │
│  └──────┬──────┘    └────────────┬──────────────┘ │
│         │                        │                │
└─────────┼────────────────────────┼────────────────┘
          │                        │
          ▼                        ▼
   ┌──────────────┐       ┌──────────────┐
   │   Supabase    │       │  OpenAI API   │
   │  (PostgreSQL) │       │ Whisper + GPT │
   └──────────────┘       └──────────────┘
```

**Data reads** (households, insights) go directly from the browser to Supabase via the JS client — no API route needed.

**File processing** (Excel parsing, audio transcription) goes through Next.js API routes because it requires server-side secrets (OpenAI API key, Supabase service role key) and Node.js APIs (`fs`, `Buffer`).

### Data Processing Pipeline

**Excel Ingestion:**

1. File upload via Next.js API route → content detection (Excel vs CSV)
2. Column name normalization via GPT-4o-mini (raw headers + expected field descriptions → validated mapping)
3. Group rows by household name
4. For each household: create/update household → upsert members → upsert accounts → upsert bank details
5. Return processing statistics

**Audio Processing:**

1. File upload via Next.js API route with household association
2. OpenAI Whisper transcription
3. GPT-4o-mini structured extraction (JSON mode) for updates, corrections, and new information
4. Automatic application of extracted updates to database via Supabase
5. Storage of transcript, summary, and change log as audio notes

### Database Schema

```
Household (1) ──→ (N) Member
Household (1) ──→ (N) FinancialAccount
Household (1) ──→ (N) BankDetail
Household (1) ──→ (N) AudioNote
Member (1) ──→ (N) FinancialAccount
```

### Insights Generation

Insights are computed client-side from Supabase data:

- Aggregation across households for global views
- Per-household breakdowns for detail views
- Account type normalization for consistent categorization
- Ratio calculations (e.g., net worth to income) for comparative analysis

---

## Setup Instructions

### Prerequisites

- **Node.js 18+** and **npm**
- **Supabase project** — create one free at [supabase.com](https://supabase.com)
- **OpenAI API Key** (required for Excel column mapping and audio processing)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ft
```

### 2. Supabase Setup

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard)
2. Go to **SQL Editor** and run the contents of `supabase_schema.sql` to create all tables
3. Go to **Settings → API** and copy your **Project URL**, **anon key**, and **service_role key**

### 3. Environment Setup

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp ../.env.example .env.local

# Edit .env.local and fill in:
#   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
#   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
#   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
#   OPENAI_API_KEY=your_openai_key
```

### 4. Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

### 5. Load Sample Data

1. Open `http://localhost:3000` in your browser
2. Click **Import Data** and upload the sample Excel file from the `sample_data/` directory
3. After households are created, upload a sample audio file to enrich a household

---

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (from Settings → API) | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/publishable key (from Settings → API) | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key — server-side only (from Settings → API) | Yes |
| `OPENAI_API_KEY` | OpenAI API key for column mapping and audio transcription | Yes |

---

## Project Structure

```
ft/
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   └── src/
│       ├── app/
│       │   ├── layout.tsx              # Root layout with navigation
│       │   ├── page.tsx                # Redirect to /households
│       │   ├── globals.css             # Global styles
│       │   ├── api/
│       │   │   └── upload/
│       │   │       ├── excel/
│       │   │       │   └── route.ts    # Excel upload API route
│       │   │       └── audio/
│       │   │           └── route.ts    # Audio upload API route
│       │   ├── households/
│       │   │   ├── page.tsx            # Households listing
│       │   │   └── [id]/
│       │   │       └── page.tsx        # Household detail page
│       │   └── insights/
│       │       └── page.tsx            # Global insights dashboard
│       ├── components/
│       │   ├── Navbar.tsx              # Top navigation bar
│       │   ├── TabsNav.tsx             # Tabbed navigation component
│       │   ├── UploadDialog.tsx        # File upload dialog
│       │   ├── ExpandableChartCard.tsx # Expandable chart wrapper
│       │   └── ui/                     # shadcn/ui components
│       ├── lib/
│       │   ├── api.ts                  # Data fetching (Supabase client + upload helpers)
│       │   ├── supabase.ts             # Supabase client (browser) + server client factory
│       │   ├── serializers.ts          # PII masking serializers
│       │   ├── insights.ts             # Chart helper utilities
│       │   ├── utils.ts                # Formatting utilities
│       │   └── server/
│       │       ├── openaiClient.ts     # OpenAI client singleton (server-only)
│       │       ├── excelParser.ts      # Excel/CSV parsing and data ingestion
│       │       └── audioProcessor.ts   # Audio transcription and AI extraction
│       └── hooks/
│           └── use-mobile.ts           # Mobile detection hook
├── sample_data/                        # Sample Excel/audio files for testing
├── supabase_schema.sql                 # SQL to create tables in Supabase
├── .env.example                        # Environment variable template
├── .gitignore
└── README.md
```

---

## Assumptions

1. **Column Name Variability** — GPT-4o-mini maps arbitrary Excel headers to known internal fields. The mapping is validated (no hallucinated targets, no duplicate assignments). Unmapped columns are preserved via `extra_data` JSON.

2. **Household Identification** — Households are identified by name. Re-uploads update rather than duplicate.

3. **Member Deduplication** — Members within a household are deduplicated by `first_name` + `last_name` combination. Re-uploading with the same member enriches existing data rather than creating duplicates.

4. **Income Aggregation** — If multiple distinct members have income data, the household income is set to the explicit household-level value from the Excel if available, otherwise falls back to summing unique member incomes.

5. **Audio Processing** — Audio files are always associated with an existing household. Structured updates extracted by GPT are applied directly to the database via Supabase.

6. **Data Completeness** — Not all fields are required. The UI gracefully handles missing data with "N/A" placeholders.

7. **SSN Security** — SSN values are masked at the data serialization layer (displayed as `***-**-XXXX`). Bank account numbers, routing numbers, and driver's license numbers are also masked.

8. **Account Values** — Many accounts in the sample data lack explicit dollar values. The system tracks account types and metadata regardless.

9. **Date Formats** — Dates are stored as strings to avoid format ambiguity across different Excel sources.

10. **Supabase RLS** — The application uses the Supabase anon key for client-side reads and the service role key for server-side writes. Row Level Security policies can be added for production use.