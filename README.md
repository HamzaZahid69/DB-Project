# Freelancer Mini-CRM — Database Course Final Project

A small CRM for freelancers to manage **clients, projects, logged time, and invoices**.
Built with **React (Vite)** on the frontend and **PostgreSQL (hosted on Supabase)** as the database.

The focus of this project is the **database**: a normalized relational schema with
foreign keys, a many-to-many relationship, a SQL view, a trigger, and a stored
function that runs inside a transaction.

---

## 1. What the database demonstrates

| Concept | Where it lives |
|---|---|
| 7 normalized tables (3NF) | `db/schema.sql` |
| Primary & foreign keys, referential integrity (`ON DELETE CASCADE`) | all tables |
| **Many-to-many** relationship | `projects` ↔ `project_tags` ↔ `tags` |
| Check constraints & enums (status, method) | `projects`, `invoices`, `payments` |
| Indexes on foreign keys & dates | bottom of schema |
| **VIEW** with JOIN + GROUP BY aggregates | `v_client_dashboard` (powers the Dashboard) |
| **TRIGGER** | `trg_recalc_invoice_total` keeps `invoices.total_amount` correct |
| **Stored FUNCTION + TRANSACTION** | `generate_invoice_for_project()` |
| Example report queries | comments at the end of `db/schema.sql` |

### Schema overview

```
clients ──< projects ──< time_entries
   │            │
   │            └──< project_tags >── tags        (many-to-many)
   │
   └──< invoices ──< invoice_items
            │
            └──< payments
```

---

## 2. Set up the database (Supabase)

1. Create a free account at [supabase.com](https://supabase.com) and make a **New project**
   (remember the database password; pick a region near you).
2. In the project, open **SQL Editor → New query**.
3. Open `db/schema.sql` from this repo, copy the whole file, paste it in, and click **Run**.
   This creates all tables, the view, trigger, function, and sample data.
4. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** key

---

## 3. Run the app

```bash
npm install            # install dependencies
cp .env.example .env   # then edit .env (on Windows: copy .env.example .env)
```

Put your Supabase values in `.env`:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Then start it:

```bash
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

> **Note on Row Level Security:** new Supabase tables have RLS enabled, which blocks
> the anon key. For this course project the simplest path is to **disable RLS** on the
> tables (Supabase → Table editor → each table → *Disable RLS*), or run in the SQL editor:
> ```sql
> alter table clients disable row level security;
> alter table projects disable row level security;
> alter table time_entries disable row level security;
> alter table tags disable row level security;
> alter table project_tags disable row level security;
> alter table invoices disable row level security;
> alter table invoice_items disable row level security;
> alter table payments disable row level security;
> ```
> (Fine for a demo — don't do this on a real public app.)

---

## 4. Using the app

- **Dashboard** — totals + revenue-by-client chart, read from the `v_client_dashboard` view.
- **Clients** — add / edit / delete clients (CRUD).
- **Projects** — projects belong to a client; assign **tags** (many-to-many).
- **Time** — log billable / non-billable hours against a project.
- **Invoices** — click **“Generate from unbilled hours”** to call the
  `generate_invoice_for_project()` SQL function; record payments; mark sent/paid.

---

## 5. Project structure

```
db/schema.sql            ← the database (show this to your instructor)
src/
  supabaseClient.js      ← Supabase connection
  api.js                 ← every DB query the app makes
  App.jsx                ← layout + navigation
  components/
    Dashboard.jsx
    Clients.jsx
    Projects.jsx
    TimeEntries.jsx
    Invoices.jsx
    ui.jsx               ← shared UI pieces
```

---

## 6. Tech stack

- React 19 + Vite
- @supabase/supabase-js
- PostgreSQL (Supabase)
