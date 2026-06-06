// Edit these details for your submission / demo.
// They show up on the Project Docs → Overview tab.

export const PROJECT = {
  name: 'Freelo — Freelancer Mini-CRM',
  course: 'Database Systems — Final Project',
  instructor: 'Ma’am [instructor name]',
  semester: 'Spring 2026',
  team: [
    { name: '[Your name]', roll: '[Roll no.]' },
    // add teammates here:
    // { name: 'Teammate', roll: 'Roll no.' },
  ],
  summary:
    'Freelo is a CRM for freelancers to manage clients, projects, logged time, ' +
    'and invoices. The frontend is built with React (Vite) and talks to a ' +
    'PostgreSQL database hosted on Supabase. The project focuses on relational ' +
    'database design: a normalized schema, foreign keys, a many-to-many ' +
    'relationship, a view, a trigger, and a stored function that runs in a transaction.',
  stack: [
    { label: 'Frontend', value: 'React 19 + Vite' },
    { label: 'Database', value: 'PostgreSQL (Supabase)' },
    { label: 'Access layer', value: '@supabase/supabase-js + an RPC call to a SQL function' },
    { label: 'Tables', value: '8 (incl. a junction table)' },
  ],
  features: [
    'Full CRUD for clients, projects, and time entries',
    'Many-to-many tags on projects',
    'Dashboard with revenue-per-client chart, powered by a SQL view',
    'Generate an invoice from a project’s unbilled hours (calls a SQL function)',
    'Record payments; invoice status updates automatically',
  ],
  concepts: [
    { c: 'Normalization (3NF)', where: '8 tables, no redundant data' },
    { c: 'Primary & foreign keys', where: 'every table; ON DELETE CASCADE' },
    { c: 'Many-to-many', where: 'projects ↔ project_tags ↔ tags' },
    { c: 'Constraints', where: 'CHECK on status/amounts, UNIQUE on email/tag' },
    { c: 'Indexes', where: 'on foreign keys and date columns' },
    { c: 'View', where: 'v_client_dashboard (JOIN + GROUP BY)' },
    { c: 'Trigger', where: 'auto-recalculates invoice totals' },
    { c: 'Stored function + transaction', where: 'generate_invoice_for_project()' },
    { c: 'Aggregates & joins', where: 'dashboard and report queries' },
  ],
}
