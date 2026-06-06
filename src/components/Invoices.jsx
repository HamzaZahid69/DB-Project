import { useEffect, useState } from 'react'
import {
  getInvoices,
  getProjects,
  generateInvoice,
  updateInvoiceStatus,
  deleteInvoice,
  recordPayment,
} from '../api'
import { Card, Button, Modal, Field, Empty, StatusBadge, money } from './ui'

function paidOf(inv) {
  return (inv.payments || []).reduce((s, p) => s + Number(p.amount), 0)
}

export default function Invoices() {
  const [invoices, setInvoices] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [genOpen, setGenOpen] = useState(false)
  const [genProject, setGenProject] = useState('')
  const [busy, setBusy] = useState(false)
  const [payFor, setPayFor] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('bank_transfer')

  async function load() {
    setLoading(true)
    try {
      const [inv, p] = await Promise.all([getInvoices(), getProjects()])
      setInvoices(inv)
      setProjects(p)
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

  function openGen() {
    setGenProject(projects[0]?.project_id || '')
    setGenOpen(true)
  }

  async function doGenerate(e) {
    e.preventDefault()
    setBusy(true)
    try {
      // Calls the PostgreSQL stored function (a server-side transaction).
      const newId = await generateInvoice(Number(genProject))
      setGenOpen(false)
      if (newId == null) {
        alert('No unbilled billable hours on that project — nothing to invoice.')
      } else {
        alert('Created invoice #' + newId)
      }
      await load()
    } catch (err) {
      alert('Could not generate invoice: ' + err.message)
    } finally {
      setBusy(false)
    }
  }

  async function setStatus(inv, status) {
    try {
      await updateInvoiceStatus(inv.invoice_id, status)
      await load()
    } catch (err) {
      alert(err.message)
    }
  }

  async function remove(inv) {
    if (!confirm(`Delete invoice #${inv.invoice_id}?`)) return
    try {
      await deleteInvoice(inv.invoice_id)
      await load()
    } catch (err) {
      alert(err.message)
    }
  }

  function openPay(inv) {
    const due = Number(inv.total_amount) - paidOf(inv)
    setPayFor(inv)
    setPayAmount(due > 0 ? due.toFixed(2) : '')
    setPayMethod('bank_transfer')
  }

  async function savePayment(e) {
    e.preventDefault()
    try {
      await recordPayment({
        invoice_id: payFor.invoice_id,
        amount: Number(payAmount),
        method: payMethod,
        payment_date: new Date().toISOString().slice(0, 10),
      })
      // Auto-mark paid if fully covered.
      const newPaid = paidOf(payFor) + Number(payAmount)
      if (newPaid >= Number(payFor.total_amount)) {
        await updateInvoiceStatus(payFor.invoice_id, 'paid')
      }
      setPayFor(null)
      await load()
    } catch (err) {
      alert('Could not record payment: ' + err.message)
    }
  }

  return (
    <Card>
      <div className="page-head">
        <h3 className="section-title">Invoices</h3>
        <Button onClick={openGen} disabled={projects.length === 0}>
          ⚡ Generate from unbilled hours
        </Button>
      </div>
      <p className="muted small">
        “Generate” calls the <code>generate_invoice_for_project()</code> SQL function — it bundles a project’s
        unbilled billable hours into one invoice inside a transaction.
      </p>

      {loading ? (
        <Empty>Loading…</Empty>
      ) : error ? (
        <Empty>⚠️ {error}</Empty>
      ) : invoices.length === 0 ? (
        <Empty>No invoices yet. Generate one from a project’s logged hours.</Empty>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Client</th>
              <th>Issued</th>
              <th>Due</th>
              <th className="num">Items</th>
              <th className="num">Total</th>
              <th className="num">Paid</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => {
              const paid = paidOf(inv)
              return (
                <tr key={inv.invoice_id}>
                  <td>#{inv.invoice_id}</td>
                  <td>{inv.clients?.name}</td>
                  <td className="muted">{inv.issue_date}</td>
                  <td className="muted">{inv.due_date}</td>
                  <td className="num">{inv.invoice_items?.length || 0}</td>
                  <td className="num">{money(inv.total_amount)}</td>
                  <td className="num">{money(paid)}</td>
                  <td>
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="row-actions">
                    {inv.status !== 'paid' && (
                      <button className="link" onClick={() => openPay(inv)}>
                        Payment
                      </button>
                    )}
                    {inv.status === 'draft' && (
                      <button className="link" onClick={() => setStatus(inv, 'sent')}>
                        Mark sent
                      </button>
                    )}
                    <button className="link danger" onClick={() => remove(inv)}>
                      Delete
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {genOpen && (
        <Modal title="Generate invoice" onClose={() => setGenOpen(false)}>
          <form onSubmit={doGenerate}>
            <p className="muted small">
              Picks all unbilled, billable time entries on the chosen project and turns them into an invoice.
            </p>
            <Field label="Project">
              <select value={genProject} onChange={(e) => setGenProject(e.target.value)}>
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.title} — {p.clients?.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="modal-actions">
              <Button variant="ghost" type="button" onClick={() => setGenOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Generating…' : 'Generate'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {payFor && (
        <Modal title={`Record payment — invoice #${payFor.invoice_id}`} onClose={() => setPayFor(null)}>
          <form onSubmit={savePayment}>
            <p className="muted small">
              Total {money(payFor.total_amount)} · Already paid {money(paidOf(payFor))}
            </p>
            <Field label="Amount *">
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </Field>
            <Field label="Method">
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option value="bank_transfer">bank_transfer</option>
                <option value="card">card</option>
                <option value="cash">cash</option>
                <option value="other">other</option>
              </select>
            </Field>
            <div className="modal-actions">
              <Button variant="ghost" type="button" onClick={() => setPayFor(null)}>
                Cancel
              </Button>
              <Button type="submit">Save payment</Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  )
}
