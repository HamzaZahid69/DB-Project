import { useEffect, useState } from 'react'
import { getClients, createClient, updateClient, deleteClient } from '../api'
import { Card, Button, Modal, Field, Empty } from './ui'

const blank = { name: '', email: '', company: '', phone: '' }

export default function Clients() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(null) // null = closed, {} = new, {client} = edit
  const [form, setForm] = useState(blank)

  async function load() {
    setLoading(true)
    try {
      setClients(await getClients())
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])

  function openNew() {
    setForm(blank)
    setEditing({})
  }
  function openEdit(c) {
    setForm({ name: c.name, email: c.email, company: c.company || '', phone: c.phone || '' })
    setEditing(c)
  }

  async function save(e) {
    e.preventDefault()
    try {
      const payload = { ...form, company: form.company || null, phone: form.phone || null }
      if (editing.client_id) await updateClient(editing.client_id, payload)
      else await createClient(payload)
      setEditing(null)
      await load()
    } catch (err) {
      alert('Could not save: ' + err.message)
    }
  }

  async function remove(c) {
    if (!confirm(`Delete ${c.name}? This also deletes their projects and invoices.`)) return
    try {
      await deleteClient(c.client_id)
      await load()
    } catch (err) {
      alert('Could not delete: ' + err.message)
    }
  }

  return (
    <Card>
      <div className="page-head">
        <h3 className="section-title">Clients</h3>
        <Button onClick={openNew}>+ New client</Button>
      </div>

      {loading ? (
        <Empty>Loading…</Empty>
      ) : error ? (
        <Empty>⚠️ {error}</Empty>
      ) : clients.length === 0 ? (
        <Empty>No clients yet. Add your first one.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Company</th>
              <th>Phone</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.client_id}>
                <td>{c.name}</td>
                <td className="muted">{c.email}</td>
                <td>{c.company || '—'}</td>
                <td className="muted">{c.phone || '—'}</td>
                <td className="row-actions">
                  <button className="link" onClick={() => openEdit(c)}>
                    Edit
                  </button>
                  <button className="link danger" onClick={() => remove(c)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <Modal title={editing.client_id ? 'Edit client' : 'New client'} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <Field label="Name *">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Email *">
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Company">
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <div className="modal-actions">
              <Button variant="ghost" type="button" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  )
}
