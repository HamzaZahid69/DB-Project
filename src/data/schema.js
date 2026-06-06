// Human-readable model of the database, used by the "Schema" docs tab.
// Mirrors db/schema.sql.

export const TABLES = [
  {
    name: 'clients',
    desc: 'The freelancer’s customers.',
    columns: [
      { name: 'client_id', type: 'bigserial', key: 'PK' },
      { name: 'name', type: 'text', note: 'not null' },
      { name: 'email', type: 'text', note: 'not null, unique' },
      { name: 'company', type: 'text' },
      { name: 'phone', type: 'text' },
      { name: 'created_at', type: 'timestamptz', note: 'default now()' },
    ],
  },
  {
    name: 'projects',
    desc: 'Work done for a client. One client has many projects.',
    columns: [
      { name: 'project_id', type: 'bigserial', key: 'PK' },
      { name: 'client_id', type: 'bigint', key: 'FK', note: '→ clients' },
      { name: 'title', type: 'text', note: 'not null' },
      { name: 'description', type: 'text' },
      { name: 'status', type: 'text', note: "check: active / on_hold / completed" },
      { name: 'hourly_rate', type: 'numeric(10,2)', note: 'check ≥ 0' },
      { name: 'start_date', type: 'date' },
      { name: 'deadline', type: 'date' },
    ],
  },
  {
    name: 'time_entries',
    desc: 'Hours logged against a project.',
    columns: [
      { name: 'entry_id', type: 'bigserial', key: 'PK' },
      { name: 'project_id', type: 'bigint', key: 'FK', note: '→ projects' },
      { name: 'description', type: 'text', note: 'not null' },
      { name: 'hours', type: 'numeric(6,2)', note: 'check > 0' },
      { name: 'entry_date', type: 'date' },
      { name: 'billable', type: 'boolean', note: 'default true' },
      { name: 'is_billed', type: 'boolean', note: 'set true once invoiced' },
      { name: 'created_at', type: 'timestamptz' },
    ],
  },
  {
    name: 'tags',
    desc: 'Skill / category labels.',
    columns: [
      { name: 'tag_id', type: 'bigserial', key: 'PK' },
      { name: 'name', type: 'text', note: 'not null, unique' },
    ],
  },
  {
    name: 'project_tags',
    desc: 'Junction table — resolves the many-to-many between projects and tags.',
    columns: [
      { name: 'project_id', type: 'bigint', key: 'PK,FK', note: '→ projects' },
      { name: 'tag_id', type: 'bigint', key: 'PK,FK', note: '→ tags' },
    ],
  },
  {
    name: 'invoices',
    desc: 'A bill sent to a client.',
    columns: [
      { name: 'invoice_id', type: 'bigserial', key: 'PK' },
      { name: 'client_id', type: 'bigint', key: 'FK', note: '→ clients' },
      { name: 'issue_date', type: 'date' },
      { name: 'due_date', type: 'date', note: 'default +14 days' },
      { name: 'status', type: 'text', note: 'check: draft / sent / paid / overdue' },
      { name: 'total_amount', type: 'numeric(12,2)', note: 'kept in sync by trigger' },
      { name: 'notes', type: 'text' },
    ],
  },
  {
    name: 'invoice_items',
    desc: 'Line items on an invoice, optionally linked to a time entry.',
    columns: [
      { name: 'item_id', type: 'bigserial', key: 'PK' },
      { name: 'invoice_id', type: 'bigint', key: 'FK', note: '→ invoices' },
      { name: 'time_entry_id', type: 'bigint', key: 'FK', note: '→ time_entries (nullable)' },
      { name: 'description', type: 'text' },
      { name: 'amount', type: 'numeric(12,2)', note: 'check ≥ 0' },
    ],
  },
  {
    name: 'payments',
    desc: 'Money received against an invoice.',
    columns: [
      { name: 'payment_id', type: 'bigserial', key: 'PK' },
      { name: 'invoice_id', type: 'bigint', key: 'FK', note: '→ invoices' },
      { name: 'amount', type: 'numeric(12,2)', note: 'check > 0' },
      { name: 'payment_date', type: 'date' },
      { name: 'method', type: 'text', note: 'check: cash / card / bank_transfer / other' },
    ],
  },
]

export const RELATIONSHIPS = [
  { from: 'clients', to: 'projects', card: '1 : N', via: 'projects.client_id' },
  { from: 'clients', to: 'invoices', card: '1 : N', via: 'invoices.client_id' },
  { from: 'projects', to: 'time_entries', card: '1 : N', via: 'time_entries.project_id' },
  { from: 'projects', to: 'tags', card: 'M : N', via: 'project_tags (junction)' },
  { from: 'invoices', to: 'invoice_items', card: '1 : N', via: 'invoice_items.invoice_id' },
  { from: 'time_entries', to: 'invoice_items', card: '1 : 0..1', via: 'invoice_items.time_entry_id' },
  { from: 'invoices', to: 'payments', card: '1 : N', via: 'payments.invoice_id' },
]

export const SAMPLE_QUERIES = [
  {
    title: 'Revenue billed per client (VIEW: JOIN + GROUP BY)',
    sql: `select * from v_client_dashboard\norder by total_billed desc;`,
  },
  {
    title: 'Total hours logged per project (aggregate)',
    sql: `select p.title, sum(te.hours) as total_hours\n  from projects p\n  left join time_entries te on te.project_id = p.project_id\n group by p.title\n order by total_hours desc nulls last;`,
  },
  {
    title: 'All tags on each project (many-to-many JOIN)',
    sql: `select p.title, string_agg(t.name, ', ') as tags\n  from projects p\n  join project_tags pt on pt.project_id = p.project_id\n  join tags t on t.tag_id = pt.tag_id\n group by p.title;`,
  },
  {
    title: 'Generate an invoice from unbilled hours (FUNCTION + TRANSACTION)',
    sql: `select generate_invoice_for_project(3);`,
  },
  {
    title: 'Outstanding balance per invoice (correlated subquery)',
    sql: `select i.invoice_id, i.total_amount,\n       i.total_amount - coalesce(\n         (select sum(amount) from payments p\n           where p.invoice_id = i.invoice_id), 0) as outstanding\n  from invoices i\n order by outstanding desc;`,
  },
]
