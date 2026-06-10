# CleanFlow

SaaS web application for cleaning companies in Germany (3–30 employees): manage clients, employees, schedules, attendance, jobs, completion reports and invoices – with subscription billing.

## Tech stack

- **Next.js 15** (App Router) + **TypeScript**
- **TailwindCSS** + **shadcn/ui**-style components (Radix primitives)
- **Supabase** – Postgres, Auth (email/password), Storage (photos & signatures)
- **Prisma ORM**
- **Stripe** – subscription billing (Basic €29 / Team €79 / Business €149, 14-day trial)
- **React Query** (server state) + **Zustand** (UI state)
- **@react-pdf/renderer** – invoice & completion-report PDFs
- **next-intl** – German/English localization, **next-themes** – dark mode

## Features

| Area | Highlights |
|---|---|
| Auth | Email/password (Supabase), roles: Admin / Manager / Employee |
| Dashboard | Total clients, active jobs, employees working today, monthly revenue, upcoming jobs, activity feed |
| Clients | CRUD, contact data, notes, search + status filter |
| Employees | CRUD, position, hourly rate, status (active/inactive/on leave) |
| Jobs | CRUD, employee assignment, scheduling, status workflow (Scheduled → In Progress → Completed / Cancelled), client + internal notes |
| Calendar | Week & month views, drag-and-drop rescheduling, click-to-create |
| Attendance | Check-in/out with GPS capture, working-hours calculation, history |
| Reports | Before/after photo upload (Supabase Storage), employee notes, customer signature pad, PDF export |
| Invoices | Manual creation, convert completed jobs, German VAT (USt.), sequential numbers (`RE-YYYY-NNNN`), PDF download, Draft/Sent/Paid/Overdue |
| Billing | Stripe Checkout + customer portal, webhook-synced subscription state, free trial |
| Bonus | Multi-tenant architecture, audit log + activity timeline, WhatsApp notification stub (`src/lib/notifications/whatsapp.ts`), AI quotation placeholder (`POST /api/ai/quote`) |

## Folder structure

```
prisma/
  schema.prisma          # full database schema (13 models)
  seed.ts                # demo data
messages/
  de.json, en.json       # translations
src/
  middleware.ts          # Supabase session refresh + route protection
  i18n/request.ts        # locale resolution (cookie-based)
  app/
    page.tsx             # landing page with pricing
    (auth)/login, register
    (dashboard)/         # authenticated shell (sidebar + header)
      dashboard, clients, employees, jobs, jobs/[id],
      calendar, attendance, invoices, invoices/[id],
      activity, settings, billing
    api/                 # route handlers (REST, tenant-scoped)
      auth/register, dashboard, clients, employees,
      jobs (+ report, photos, report/pdf), attendance (+ current),
      invoices (+ from-job, pdf), billing (+ checkout, portal),
      webhooks/stripe, company, activity, ai/quote, locale, me
  components/
    ui/                  # shadcn-style primitives
    layout/              # sidebar, header, page-header
    jobs/, reports/      # domain components
  lib/
    auth.ts              # session → app user, RBAC (requireUser)
    api.ts               # route-handler wrapper (errors, zod)
    prisma.ts, stripe.ts, plans.ts, audit.ts, validations.ts
    supabase/            # browser/server/admin clients
    pdf/                 # invoice & report PDF documents
  stores/ui-store.ts     # Zustand
```

## Security model

- **Multi-tenancy**: every tenant model carries `companyId`; every API route resolves the user via `requireUser()` and scopes all queries with it. Cross-tenant references (e.g. client of a job) are re-checked server-side.
- **RBAC**: `EMPLOYEE < MANAGER < ADMIN`. Mutations on clients/jobs/invoices require Manager; company settings, billing and employee deletion require Admin. Employees only see their own assigned jobs and attendance.
- **Validation**: all inputs parsed with Zod before touching the DB.
- **Storage**: photos/signatures live in a private bucket, accessed via short-lived signed URLs; uploads validated (type, size) and namespaced per company.
- **Stripe**: webhook signature verification; price IDs server-side only.
- **Service role key** is server-only (`server-only` import guard).

## Getting started

### 1. Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project (EU region recommended, e.g. `eu-central-1`)
- A [Stripe](https://stripe.com) account

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in:

- `DATABASE_URL` / `DIRECT_URL` – from Supabase → Settings → Database (pooler URLs)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` – Supabase → Settings → API
- Create a **private** Storage bucket named `cleanflow` (Supabase → Storage)
- `STRIPE_SECRET_KEY`, plus three monthly EUR prices (€29/€79/€149) and their IDs in `STRIPE_PRICE_BASIC/TEAM/BUSINESS`

### 3. Install & migrate

```bash
npm install
npx prisma migrate dev --name init   # or: npm run db:push
```

### 4. Seed demo data (optional)

```bash
SEED_ADMIN_AUTH_ID=<supabase-auth-user-uuid> \
SEED_ADMIN_EMAIL=<that-user-email> \
npm run db:seed
```

Easiest path: register through the app UI first (creates company + admin), or create an auth user in the Supabase dashboard and pass its UUID as above.

### 5. Stripe webhook (local)

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# copy the whsec_… into STRIPE_WEBHOOK_SECRET
```

### 6. Run

```bash
npm run dev
```

Open http://localhost:3000, register a company and start the 14-day trial.

## Deployment (Vercel + Supabase)

1. Push the repo to GitHub and import it in [Vercel](https://vercel.com).
2. Set all variables from `.env.example` in Vercel → Project → Settings → Environment Variables (set `NEXT_PUBLIC_APP_URL` to your production URL).
3. Build command is the default (`npm run build` – runs `prisma generate` first).
4. Apply the schema to production: `npx prisma migrate deploy` (CI step or locally against `DIRECT_URL`).
5. Stripe: create a webhook endpoint `https://<your-domain>/api/webhooks/stripe` with events `checkout.session.completed`, `customer.subscription.created|updated|deleted`; put the signing secret in `STRIPE_WEBHOOK_SECRET`.
6. Supabase Auth: set the Site URL to your production domain (Auth → URL configuration).

### Production checklist

- [ ] Private storage bucket `cleanflow` created
- [ ] `SUPABASE_SERVICE_ROLE_KEY` only in server env (never `NEXT_PUBLIC_*`)
- [ ] Stripe live keys + live price IDs
- [ ] Database backups enabled (Supabase → Database → Backups)
- [ ] Custom domain + HTTPS via Vercel

## Roadmap / extension points

- **WhatsApp notifications**: implement `WhatsAppProvider` in `src/lib/notifications/whatsapp.ts` with the Meta Cloud API or Twilio; trigger from job assignment/reminders via a queue.
- **AI quotations**: replace the rule-based logic in `src/app/api/ai/quote/route.ts` with an LLM call.
- **Employee logins**: link `Employee.userId` to invited users (Supabase invite flow) so staff can check in from their phones.
- **Recurring jobs**: the `Job.recurring` flag is in place; add a scheduler (cron) to materialize occurrences.
