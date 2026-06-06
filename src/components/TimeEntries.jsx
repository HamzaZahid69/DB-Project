import { useEffect, useState } from 'react'
import { getTimeEntries, getProjects, createTimeEntry, deleteTimeEntry } from '../api'
import { Card, Button, Modal, Field, Empty, Badge } from './ui'

const blank = { project_id: '', description: '', hours: '', entry_date: '', billable: true }

export default function TimeEntries() {
  const [entries, setEntries] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(blank)

  async function load() {
    setLoading(true)
    try {
      const [e, p] = await Promise.all([getTimeEntries(), getProjects()])
      setEntries(e)
      setProjects(p)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])

  function openNew() {
    const today = new Date().toISOString().slice(0, 10)
    setForm({ ...blank, project_id: projects[0]?.project_id || '', entry_date: today })
    setOpen(true)
  }

  async function save(e) {
    e.preventDefault()
    try {
      await createTimeEntry({
        project_id: Number(form.project_id),
        description: form.description,
        hours: Number(form.hours),
        entry_date: form.entry_date,
        billable: form.billable,
      })
      setOpen(false)
      await load()
    } catch (err) {
      alert('Could not save: ' + err.message)
    }
  }

  async function remove(en) {
    if (!confirm('Delete this time entry?')) return
    try {
      await deleteTimeEntry(en.entry_id)
      await load()
    } catch (err) {
      alert('Could not delete: ' + err.message)
    }
  }

  return (
    <Card>
      <div className="page-head">
        <h3 className="section-title">Time Entries</h3>
        <Button onClick={openNew} disabled={projects.length === 0}>
          + Log time
        </Button>
      </div>
      {projects.length === 0 && !loading && <Empty>Create a project first.</Empty>}

      {loading ? (
        <Empty>Loading…</Empty>
      ) : error ? (
        <Empty>⚠️ {error}</Empty>
      ) : entries.length === 0 ? (
        <Empty>No time logged yet.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Project</th>
              <th>Client</th>
              <th>Description</th>
              <th className="num">Hours</th>
              <th>Billable</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((en) => (
              <tr key={en.entry_id}>
                <td className="muted">{en.entry_date}</td>
                <td>{en.projects?.title}</td>
                <td className="muted">{en.projects?.clients?.name}</td>
                <td>{en.description}</td>
                <td className="num">{Number(en.hours).toFixed(2)}</td>
                <td>
                  {en.billable ? (
                    en.is_billed ? (
                      <Badge tone="green">billed</Badge>
                    ) : (
                      <Badge tone="blue">billable</Badge>
                    )
                  ) : (
                    <Badge tone="gray">non-billable</Badge>
                  )}
                </td>
                <td className="row-actions">
                  <button className="link danger" onClick={() => remove(en)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {open && (
        <Modal title="Log time" onClose={() => setOpen(false)}>
          <form onSubmit={save}>
            <Field label="Project *">
              <select
                required
                value={form.project_id}
                onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              >
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.title} — {p.clients?.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description *">
              <input
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div className="field-row">
              <Field label="Hours *">
                <input
                  required
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={form.hours}
                  onChange={(e) => setForm({ ...form, hours: e.target.value })}
                />
              </Field>
              <Field label="Date *">
                <input
                  required
                  type="date"
                  value={form.entry_date}
                  onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                />
              </Field>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={form.billable}
                onChange={(e) => setForm({ ...form, billable: e.target.checked })}
              />
              Billable
            </label>
            <div className="modal-actions">
              <Button variant="ghost" type="button" onClick={() => setOpen(false)}>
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
