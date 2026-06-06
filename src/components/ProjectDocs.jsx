import { useState } from 'react'
import schemaSql from '../../db/schema.sql?raw'
import { TABLES, RELATIONSHIPS, SAMPLE_QUERIES } from '../data/schema'
import { PROJECT } from '../data/projectInfo'
import { Card, Button, Badge } from './ui'

const SUBTABS = ['Overview', 'ER Diagram', 'Schema', 'Sample Queries']

export default function ProjectDocs({ onClose }) {
  const [sub, setSub] = useState('Overview')

  return (
    <Card className="docs">
      <div className="docs-head">
        <div>
          <h3 className="section-title">📘 Project Docs</h3>
          <p className="muted small">Everything to present this project — schema, diagram, and details.</p>
        </div>
        <Button variant="ghost" onClick={onClose}>
          ✕ Close
        </Button>
      </div>

      <div className="docs-tabs">
        {SUBTABS.map((s) => (
          <button key={s} className={`docs-tab ${sub === s ? 'active' : ''}`} onClick={() => setSub(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="docs-body">
        {sub === 'Overview' && <Overview />}
        {sub === 'ER Diagram' && <ERDiagram />}
        {sub === 'Schema' && <Schema />}
        {sub === 'Sample Queries' && <Queries />}
      </div>
    </Card>
  )
}

function Overview() {
  return (
    <div className="doc-section">
      <h2 className="doc-h2">{PROJECT.name}</h2>
      <p className="doc-meta">
        {PROJECT.course} · {PROJECT.semester} · {PROJECT.instructor}
      </p>

      <div className="info-grid">
        {PROJECT.stack.map((s) => (
          <div className="info-cell" key={s.label}>
            <span className="info-key">{s.label}</span>
            <span className="info-val">{s.value}</span>
          </div>
        ))}
      </div>

      <h4 className="doc-h4">Team</h4>
      <ul className="doc-list">
        {PROJECT.team.map((m, i) => (
          <li key={i}>
            {m.name} <span className="muted">· {m.roll}</span>
          </li>
        ))}
      </ul>

      <h4 className="doc-h4">Summary</h4>
      <p className="doc-p">{PROJECT.summary}</p>

      <h4 className="doc-h4">Key features</h4>
      <ul className="doc-list">
        {PROJECT.features.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>

      <h4 className="doc-h4">Database concepts demonstrated</h4>
      <table className="table doc-table">
        <thead>
          <tr>
            <th>Concept</th>
            <th>Where</th>
          </tr>
        </thead>
        <tbody>
          {PROJECT.concepts.map((c, i) => (
            <tr key={i}>
              <td><strong>{c.c}</strong></td>
              <td className="muted">{c.where}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ERDiagram() {
  return (
    <div className="doc-section">
      <div className="doc-row">
        <h4 className="doc-h4" style={{ margin: 0 }}>Entity-Relationship Diagram</h4>
        <a className="link" href="/er-diagram.svg" target="_blank" rel="noreferrer">
          Open full size ↗
        </a>
      </div>
      <p className="muted small">
        <Badge tone="violet">PK</Badge> primary key · <Badge tone="blue">FK</Badge> foreign key ·
        cardinality shown as 1 / N · dashed line = optional relationship.
      </p>
      <div className="er-frame">
        <img src="/er-diagram.svg" alt="ER diagram" />
      </div>
    </div>
  )
}

function Schema() {
  const [showSql, setShowSql] = useState(false)
  return (
    <div className="doc-section">
      <div className="doc-row">
        <h4 className="doc-h4" style={{ margin: 0 }}>Tables &amp; columns</h4>
        <Button variant="ghost" onClick={() => setShowSql((v) => !v)}>
          {showSql ? 'Hide raw SQL' : 'View raw SQL (schema.sql)'}
        </Button>
      </div>

      {showSql ? (
        <pre className="sql-block">{schemaSql}</pre>
      ) : (
        <>
          <div className="schema-grid">
            {TABLES.map((t) => (
              <div className="schema-card" key={t.name}>
                <div className="schema-card-head">{t.name}</div>
                <p className="schema-desc">{t.desc}</p>
                <ul className="col-list">
                  {t.columns.map((c) => (
                    <li key={c.name}>
                      <span className="col-name">{c.name}</span>
                      <span className="col-type">{c.type}</span>
                      {c.key && (
                        <Badge tone={c.key.includes('PK') ? 'violet' : 'blue'}>{c.key}</Badge>
                      )}
                      {c.note && <span className="col-note">{c.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h4 className="doc-h4">Relationships</h4>
          <table className="table doc-table">
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Cardinality</th>
                <th>Via</th>
              </tr>
            </thead>
            <tbody>
              {RELATIONSHIPS.map((r, i) => (
                <tr key={i}>
                  <td><strong>{r.from}</strong></td>
                  <td><strong>{r.to}</strong></td>
                  <td><Badge tone="gray">{r.card}</Badge></td>
                  <td className="muted">{r.via}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}

function Queries() {
  return (
    <div className="doc-section">
      <h4 className="doc-h4" style={{ marginTop: 0 }}>Example queries you can run in the Supabase SQL editor</h4>
      {SAMPLE_QUERIES.map((q, i) => (
        <div className="query-block" key={i}>
          <div className="query-title">{q.title}</div>
          <pre className="sql-block">{q.sql}</pre>
        </div>
      ))}
    </div>
  )
}
