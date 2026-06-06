// =============================================================================
// Data-access layer. Every database call the app makes lives here, so the UI
// components stay clean. Uses the Supabase JS client (query builder) plus one
// .rpc() call into our PostgreSQL stored function.
// =============================================================================
import { supabase } from './supabaseClient'

// Small helper: throw on error so callers can try/catch uniformly.
function unwrap({ data, error }) {
  if (error) throw error
  return data
}

/* ----------------------------- DASHBOARD -------------------------------- */
// Reads the v_client_dashboard VIEW (JOIN + GROUP BY aggregates done in SQL).
export async function getClientDashboard() {
  return unwrap(
    await supabase.from('v_client_dashboard').select('*').order('total_billed', { ascending: false })
  )
}

export async function getCounts() {
  const [clients, projects, invoices] = await Promise.all([
    supabase.from('clients').select('*', { count: 'exact', head: true }),
    supabase.from('projects').select('*', { count: 'exact', head: true }),
    supabase.from('invoices').select('*', { count: 'exact', head: true }),
  ])
  return {
    clients: clients.count ?? 0,
    projects: projects.count ?? 0,
    invoices: invoices.count ?? 0,
  }
}

/* ------------------------------ CLIENTS --------------------------------- */
export async function getClients() {
  return unwrap(await supabase.from('clients').select('*').order('name'))
}

export async function createClient(payload) {
  return unwrap(await supabase.from('clients').insert(payload).select().single())
}

export async function updateClient(id, payload) {
  return unwrap(await supabase.from('clients').update(payload).eq('client_id', id).select().single())
}

export async function deleteClient(id) {
  return unwrap(await supabase.from('clients').delete().eq('client_id', id))
}

/* ------------------------------ PROJECTS -------------------------------- */
// Nested select pulls the related client name in one query (a JOIN under the hood).
export async function getProjects() {
  return unwrap(
    await supabase
      .from('projects')
      .select('*, clients(name), project_tags(tags(tag_id, name))')
      .order('project_id', { ascending: false })
  )
}

export async function createProject(payload) {
  return unwrap(await supabase.from('projects').insert(payload).select().single())
}

export async function updateProject(id, payload) {
  return unwrap(await supabase.from('projects').update(payload).eq('project_id', id).select().single())
}

export async function deleteProject(id) {
  return unwrap(await supabase.from('projects').delete().eq('project_id', id))
}

/* -------------------------------- TAGS ---------------------------------- */
export async function getTags() {
  return unwrap(await supabase.from('tags').select('*').order('name'))
}

export async function setProjectTags(projectId, tagIds) {
  // Replace the project's tags: delete existing rows, then insert the new set.
  await supabase.from('project_tags').delete().eq('project_id', projectId)
  if (tagIds.length > 0) {
    const rows = tagIds.map((tag_id) => ({ project_id: projectId, tag_id }))
    unwrap(await supabase.from('project_tags').insert(rows))
  }
}

/* ---------------------------- TIME ENTRIES ------------------------------ */
export async function getTimeEntries() {
  return unwrap(
    await supabase
      .from('time_entries')
      .select('*, projects(title, hourly_rate, clients(name))')
      .order('entry_date', { ascending: false })
  )
}

export async function createTimeEntry(payload) {
  return unwrap(await supabase.from('time_entries').insert(payload).select().single())
}

export async function deleteTimeEntry(id) {
  return unwrap(await supabase.from('time_entries').delete().eq('entry_id', id))
}

/* ------------------------------ INVOICES -------------------------------- */
export async function getInvoices() {
  return unwrap(
    await supabase
      .from('invoices')
      .select('*, clients(name), invoice_items(item_id, description, amount), payments(amount)')
      .order('invoice_id', { ascending: false })
  )
}

// Calls the PostgreSQL stored FUNCTION (runs as a transaction server-side).
export async function generateInvoice(projectId) {
  return unwrap(await supabase.rpc('generate_invoice_for_project', { p_project_id: projectId }))
}

export async function updateInvoiceStatus(id, status) {
  return unwrap(await supabase.from('invoices').update({ status }).eq('invoice_id', id).select().single())
}

export async function deleteInvoice(id) {
  return unwrap(await supabase.from('invoices').delete().eq('invoice_id', id))
}

export async function recordPayment(payload) {
  return unwrap(await supabase.from('payments').insert(payload).select().single())
}
