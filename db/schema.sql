-- =============================================================================
-- Freelancer Mini-CRM  —  Database Schema (PostgreSQL / Supabase)
-- Database Course Final Project
-- =============================================================================
-- This script creates the full schema: 7 normalized tables (3NF), a many-to-many
-- relationship, foreign keys, indexes, a VIEW, a TRIGGER, a stored FUNCTION that
-- runs inside a TRANSACTION, plus seed data.
--
-- HOW TO RUN:
--   Open Supabase  ->  SQL Editor  ->  New query  ->  paste this whole file  ->  Run.
-- =============================================================================

-- Run this script top-to-bottom on a fresh database.
-- Drop existing objects first so the script is re-runnable (idempotent).
drop view  if exists v_client_dashboard         cascade;
drop table if exists payments                    cascade;
drop table if exists invoice_items               cascade;
drop table if exists invoices                    cascade;
drop table if exists project_tags                cascade;
drop table if exists tags                         cascade;
drop table if exists time_entries                cascade;
drop table if exists projects                     cascade;
drop table if exists clients                      cascade;

-- =============================================================================
-- 1. CLIENTS  — the freelancer's customers
-- =============================================================================
create table clients (
    client_id   bigserial primary key,
    name        text        not null,
    email       text        not null unique,
    company     text,
    phone       text,
    created_at  timestamptz not null default now()
);

-- =============================================================================
-- 2. PROJECTS  — work done for a client (1 client -> many projects)
-- =============================================================================
create table projects (
    project_id  bigserial primary key,
    client_id   bigint      not null references clients(client_id) on delete cascade,
    title       text        not null,
    description text,
    status      text        not null default 'active'
                            check (status in ('active','on_hold','completed')),
    hourly_rate numeric(10,2) not null default 0 check (hourly_rate >= 0),
    start_date  date        not null default current_date,
    deadline    date
);

-- =============================================================================
-- 3. TIME_ENTRIES  — hours logged against a project (1 project -> many entries)
-- =============================================================================
create table time_entries (
    entry_id    bigserial primary key,
    project_id  bigint      not null references projects(project_id) on delete cascade,
    description text        not null,
    hours       numeric(6,2) not null check (hours > 0),
    entry_date  date        not null default current_date,
    billable    boolean     not null default true,
    is_billed   boolean     not null default false,   -- set true once put on an invoice
    created_at  timestamptz not null default now()
);

-- =============================================================================
-- 4. TAGS  +  5. PROJECT_TAGS  — MANY-TO-MANY (a project can have many tags,
--    a tag can apply to many projects). Demonstrates a junction/bridge table.
-- =============================================================================
create table tags (
    tag_id  bigserial primary key,
    name    text not null unique
);

create table project_tags (
    project_id bigint not null references projects(project_id) on delete cascade,
    tag_id     bigint not null references tags(tag_id)         on delete cascade,
    primary key (project_id, tag_id)        -- composite PK = no duplicate pairs
);

-- =============================================================================
-- 6. INVOICES  — a bill sent to a client
-- =============================================================================
create table invoices (
    invoice_id   bigserial primary key,
    client_id    bigint      not null references clients(client_id) on delete cascade,
    issue_date   date        not null default current_date,
    due_date     date        not null default (current_date + 14),
    status       text        not null default 'draft'
                             check (status in ('draft','sent','paid','overdue')),
    total_amount numeric(12,2) not null default 0,
    notes        text
);

-- =============================================================================
-- 7. INVOICE_ITEMS  — line items on an invoice (optionally linked to a time entry)
-- =============================================================================
create table invoice_items (
    item_id       bigserial primary key,
    invoice_id    bigint       not null references invoices(invoice_id)  on delete cascade,
    time_entry_id bigint       references time_entries(entry_id)         on delete set null,
    description   text         not null,
    amount        numeric(12,2) not null check (amount >= 0)
);

-- =============================================================================
-- 8. PAYMENTS  — money received against an invoice
-- =============================================================================
create table payments (
    payment_id   bigserial primary key,
    invoice_id   bigint       not null references invoices(invoice_id) on delete cascade,
    amount       numeric(12,2) not null check (amount > 0),
    payment_date date         not null default current_date,
    method       text         not null default 'bank_transfer'
                             check (method in ('cash','card','bank_transfer','other'))
);

-- =============================================================================
-- INDEXES  — speed up the foreign-key lookups and date filtering used in reports
-- =============================================================================
create index idx_projects_client      on projects(client_id);
create index idx_time_entries_project on time_entries(project_id);
create index idx_time_entries_date    on time_entries(entry_date);
create index idx_invoices_client      on invoices(client_id);
create index idx_invoice_items_invoice on invoice_items(invoice_id);
create index idx_payments_invoice     on payments(invoice_id);

-- =============================================================================
-- TRIGGER  — keep invoices.total_amount in sync automatically whenever the
--            invoice_items of that invoice change (insert / update / delete).
-- =============================================================================
create or replace function fn_recalc_invoice_total()
returns trigger
language plpgsql
as $$
declare
    affected_invoice bigint;
begin
    -- On DELETE the changed row is in OLD; otherwise in NEW.
    affected_invoice := coalesce(new.invoice_id, old.invoice_id);

    update invoices
       set total_amount = coalesce(
               (select sum(amount) from invoice_items
                 where invoice_id = affected_invoice), 0)
     where invoice_id = affected_invoice;

    return null;   -- AFTER trigger: return value is ignored
end;
$$;

create trigger trg_recalc_invoice_total
after insert or update or delete on invoice_items
for each row
execute function fn_recalc_invoice_total();

-- =============================================================================
-- VIEW  — per-client dashboard: totals via JOIN + GROUP BY aggregates.
--         Used by the app's Dashboard screen.
-- =============================================================================
create or replace view v_client_dashboard as
select
    c.client_id,
    c.name                                          as client_name,
    c.company,
    count(distinct p.project_id)                    as project_count,
    coalesce(sum(distinct_inv.total_amount), 0)     as total_billed,
    coalesce(sum(distinct_inv.paid_amount), 0)      as total_paid,
    coalesce(sum(distinct_inv.total_amount), 0)
        - coalesce(sum(distinct_inv.paid_amount), 0) as outstanding
from clients c
left join projects p on p.client_id = c.client_id
left join lateral (
    -- one row per invoice for this client, with its payments summed
    select i.invoice_id,
           i.total_amount,
           coalesce((select sum(amount) from payments pay
                      where pay.invoice_id = i.invoice_id), 0) as paid_amount
    from invoices i
    where i.client_id = c.client_id
) distinct_inv on true
group by c.client_id, c.name, c.company;

-- =============================================================================
-- STORED FUNCTION + TRANSACTION
-- Generates an invoice for a project from all its UNBILLED, BILLABLE time
-- entries. All steps run inside one function body = a single transaction:
-- if anything fails, nothing is committed (atomicity).
--
-- Called from the React app via supabase.rpc('generate_invoice_for_project', ...).
-- Returns the new invoice_id (or null if there were no billable hours).
-- =============================================================================
create or replace function generate_invoice_for_project(p_project_id bigint)
returns bigint
language plpgsql
as $$
declare
    v_client_id  bigint;
    v_rate       numeric(10,2);
    v_invoice_id bigint;
    v_count      int;
begin
    -- Look up the project's client and rate.
    select client_id, hourly_rate
      into v_client_id, v_rate
      from projects
     where project_id = p_project_id;

    if v_client_id is null then
        raise exception 'Project % does not exist', p_project_id;
    end if;

    -- Are there any unbilled billable hours to invoice?
    select count(*) into v_count
      from time_entries
     where project_id = p_project_id
       and billable = true
       and is_billed = false;

    if v_count = 0 then
        return null;   -- nothing to invoice
    end if;

    -- 1) Create the invoice header (total starts at 0; trigger will fill it).
    insert into invoices (client_id, status, notes)
    values (v_client_id, 'draft',
            'Auto-generated from unbilled hours for project #' || p_project_id)
    returning invoice_id into v_invoice_id;

    -- 2) Turn each unbilled time entry into an invoice line item.
    --    amount = hours * project hourly_rate. The TRIGGER recomputes the
    --    invoice total after each insert.
    insert into invoice_items (invoice_id, time_entry_id, description, amount)
    select v_invoice_id,
           te.entry_id,
           te.description || ' (' || te.hours || 'h @ ' || v_rate || ')',
           te.hours * v_rate
      from time_entries te
     where te.project_id = p_project_id
       and te.billable = true
       and te.is_billed = false;

    -- 3) Mark those time entries as billed so they are not invoiced twice.
    update time_entries
       set is_billed = true
     where project_id = p_project_id
       and billable = true
       and is_billed = false;

    return v_invoice_id;
end;
$$;

-- =============================================================================
-- SEED DATA  — sample rows so the app has something to show immediately.
-- =============================================================================
insert into clients (name, email, company, phone) values
  ('Ayesha Khan',   'ayesha@brightlabs.io',   'Bright Labs',      '+92-300-1112233'),
  ('Daniyal Raza',  'dan@nimbusapps.com',      'Nimbus Apps',      '+92-301-4455667'),
  ('Sara Ahmed',    'sara@greencart.pk',       'GreenCart',        '+92-321-7788990'),
  ('Omar Farooq',   'omar@finlytics.co',       'Finlytics',        '+92-333-2223344');

insert into tags (name) values
  ('Web'), ('Mobile'), ('UI/UX'), ('Backend'), ('Urgent');

insert into projects (client_id, title, description, status, hourly_rate, start_date, deadline) values
  (1, 'Marketing Website',     'Company landing site + blog',        'active',    45.00, current_date - 30, current_date + 15),
  (1, 'Brand Redesign',        'New logo and design system',         'completed', 60.00, current_date - 90, current_date - 20),
  (2, 'iOS App MVP',           'First version of the mobile app',    'active',    70.00, current_date - 20, current_date + 40),
  (3, 'Checkout Revamp',       'Speed up and redesign checkout',     'on_hold',   55.00, current_date - 10, current_date + 30),
  (4, 'Analytics Dashboard',   'Internal KPI dashboard',             'active',    65.00, current_date - 5,  current_date + 25);

insert into project_tags (project_id, tag_id) values
  (1,1),(1,3),
  (2,3),
  (3,2),(3,5),
  (4,1),(4,4),
  (5,1),(5,4);

insert into time_entries (project_id, description, hours, entry_date, billable) values
  (1, 'Homepage layout',          6.5, current_date - 5, true),
  (1, 'Blog template',            4.0, current_date - 4, true),
  (1, 'Internal planning call',   1.0, current_date - 4, false),
  (3, 'Project setup & CI',       3.5, current_date - 3, true),
  (3, 'Login screen',             5.0, current_date - 2, true),
  (5, 'Data model design',        4.0, current_date - 2, true),
  (5, 'Chart components',         7.5, current_date - 1, true);

-- Generate an invoice for project 1 using the stored function (demo).
select generate_invoice_for_project(1);

-- Record a partial payment against that invoice (invoice #1) for demo realism.
insert into payments (invoice_id, amount, payment_date, method)
values (1, 200.00, current_date - 1, 'bank_transfer');

-- Mark it as 'sent'.
update invoices set status = 'sent' where invoice_id = 1;

-- =============================================================================
-- HANDY REPORT QUERIES (examples you can show / explain in your demo)
-- =============================================================================
-- a) Revenue billed per client (JOIN + GROUP BY):
--    select * from v_client_dashboard order by total_billed desc;
--
-- b) Total hours logged per project (aggregate):
--    select p.title, sum(te.hours) as total_hours
--      from projects p left join time_entries te on te.project_id = p.project_id
--     group by p.title order by total_hours desc nulls last;
--
-- c) All tags on each project (many-to-many JOIN):
--    select p.title, string_agg(t.name, ', ') as tags
--      from projects p
--      join project_tags pt on pt.project_id = p.project_id
--      join tags t on t.tag_id = pt.tag_id
--     group by p.title;
-- =============================================================================
