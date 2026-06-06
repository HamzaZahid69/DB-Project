import { useEffect, useState } from 'react'
import { getClientDashboard, getCounts } from '../api'
import { Card, Empty, money } from './ui'

export default function Dashboard() {
  const [rows, setRows] = useState([])
  const [counts, setCounts] = useState({ clients: 0, projects: 0, invoices: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([getClientDashboard(), getCounts()])
      .then(([dash, c]) => {
        setRows(dash)
        setCounts(c)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Empty>Loading dashboard…</Empty>
  if (error) return <Empty>⚠️ {error}</Empty>

  const totalBilled = rows.reduce((s, r) => s + Number(r.total_billed), 0)
  const totalOutstanding = rows.reduce((s, r) => s + Number(r.outstanding), 0)
  const maxBilled = Math.max(1, ...rows.map((r) => Number(r.total_billed)))

  return (
    <div className="dash">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-eyebrow">Overview</span>
          <h1 className="hero-title">{money(totalBilled)} billed across {rows.length} clients</h1>
          <p className="hero-sub">
            {money(totalOutstanding)} still outstanding · {counts.projects} projects · {counts.invoices} invoices
          </p>
        </div>
        <div className="hero-art" aria-hidden="true" />
      </section>

      <div className="stat-grid">
        <Card className="stat">
          <span className="stat-label">Clients</span>
          <span className="stat-value">{counts.clients}</span>
        </Card>
        <Card className="stat">
          <span className="stat-label">Projects</span>
          <span className="stat-value">{counts.projects}</span>
        </Card>
        <Card className="stat">
          <span className="stat-label">Invoices</span>
          <span className="stat-value">{counts.invoices}</span>
        </Card>
        <Card className="stat">
          <span className="stat-label">Total Billed</span>
          <span className="stat-value">{money(totalBilled)}</span>
        </Card>
        <Card className="stat">
          <span className="stat-label">Outstanding</span>
          <span className="stat-value accent-red">{money(totalOutstanding)}</span>
        </Card>
      </div>

      <Card>
        <h3 className="section-title">Revenue by client</h3>
        <p className="muted small">
          Sourced from the <code>v_client_dashboard</code> SQL view (JOIN + GROUP BY).
        </p>
        {rows.length === 0 ? (
          <Empty>No data yet — add clients and generate an invoice.</Empty>
        ) : (
          <div className="bars">
            {rows.map((r) => (
              <div className="bar-row" key={r.client_id}>
                <span className="bar-name" title={r.client_name}>
                  {r.client_name}
                </span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${(Number(r.total_billed) / maxBilled) * 100}%` }}
                  />
                </div>
                <span className="bar-value">{money(r.total_billed)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h3 className="section-title">Client breakdown</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Company</th>
              <th className="num">Projects</th>
              <th className="num">Billed</th>
              <th className="num">Paid</th>
              <th className="num">Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.client_id}>
                <td>{r.client_name}</td>
                <td className="muted">{r.company || '—'}</td>
                <td className="num">{r.project_count}</td>
                <td className="num">{money(r.total_billed)}</td>
                <td className="num">{money(r.total_paid)}</td>
                <td className="num accent-red">{money(r.outstanding)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
