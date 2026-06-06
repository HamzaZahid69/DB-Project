import { useEffect, useState } from 'react'
import {
  getProjects,
  getClients,
  getTags,
  createProject,
  updateProject,
  deleteProject,
  setProjectTags,
} from '../api'
import { Card, Button, Modal, Field, Empty, Badge, StatusBadge, money } from './ui'

const blank = {
  client_id: '',
  title: '',
  description: '',
  status: 'active',
  hourly_rate: '',
  deadline: '',
}

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [clients, setClients] = useState([])
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [selTags, setSelTags] = useState([])

  async function load() {
    setLoading(true)
    try {
      const [p, c, t] = await Promise.all([getProjects(), getClients(), getTags()])
      setProjects(p)
      setClients(c)
      setTags(t)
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
    setForm({ ...blank, client_id: clients[0]?.client_id || '' })
    setSelTags([])
    setEditing({})
  }
  function openEdit(p) {
    setForm({
      client_id: p.client_id,
      title: p.title,
      description: p.description || '',
      status: p.status,
      hourly_rate: p.hourly_rate,
      deadline: p.deadline || '',
    })
    setSelTags((p.project_tags || []).map((pt) => pt.tags.tag_id))
    setEditing(p)
  }

  function toggleTag(id) {
    setSelTags((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  async function save(e) {
    e.preventDefault()
    try {
      const payload = {
        client_id: Number(form.client_id),
        title: form.title,
        description: form.description || null,
        status: form.status,
        hourly_rate: Number(form.hourly_rate || 0),
        deadline: form.deadline || null,
      }
      let projectId
      if (editing.project_id) {
        await updateProject(editing.project_id, payload)
        projectId = editing.project_id
      } else {
        const created = await createProject(payload)
        projectId = created.project_id
      }
      await setProjectTags(projectId, selTags)
      setEditing(null)
      await load()
    } catch (err) {
      alert('Could not save: ' + err.message)
    }
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.title}"? Its time entries are removed too.`)) return
    try {
      await deleteProject(p.project_id)
      await load()
    } catch (err) {
      alert('Could not delete: ' + err.message)
    }
  }

  return (
    <Card>
      <div className="page-head">
        <h3 className="section-title">Projects</h3>
        <Button onClick={openNew} disabled={clients.length === 0}>
          + New project
        </Button>
      </div>
      {clients.length === 0 && !loading && <Empty>Add a client first, then create projects.</Empty>}

      {loading ? (
        <Empty>Loading…</Empty>
      ) : error ? (
        <Empty>⚠️ {error}</Empty>
      ) : projects.length === 0 ? (
        <Empty>No projects yet.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Client</th>
              <th>Status</th>
              <th>Tags</th>
              <th className="num">Rate</th>
              <th>Deadline</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.project_id}>
                <td>{p.title}</td>
                <td className="muted">{p.clients?.name}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td>
                  <div className="tag-list">
                    {(p.project_tags || []).map((pt) => (
                      <Badge key={pt.tags.tag_id} tone="violet">
                        {pt.tags.name}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="num">{money(p.hourly_rate)}/h</td>
                <td className="muted">{p.deadline || '—'}</td>
                <td className="row-actions">
                  <button className="link" onClick={() => openEdit(p)}>
                    Edit
                  </button>
                  <button className="link danger" onClick={() => remove(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <Modal title={editing.project_id ? 'Edit project' : 'New project'} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <Field label="Client *">
              <select
                required
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
              >
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Title *">
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Description">
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div className="field-row">
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">active</option>
                  <option value="on_hold">on_hold</option>
                  <option value="completed">completed</option>
                </select>
              </Field>
              <Field label="Hourly rate ($)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.hourly_rate}
                  onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                />
              </Field>
              <Field label="Deadline">
                <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </Field>
            </div>
            <Field label="Tags (many-to-many)">
              <div className="tag-picker">
                {tags.map((t) => (
                  <button
                    type="button"
                    key={t.tag_id}
                    className={`chip ${selTags.includes(t.tag_id) ? 'chip-on' : ''}`}
                    onClick={() => toggleTag(t.tag_id)}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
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
