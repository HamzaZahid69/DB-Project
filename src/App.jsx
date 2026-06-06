import { useState } from 'react'
import Dashboard from './components/Dashboard'
import Clients from './components/Clients'
import Projects from './components/Projects'
import TimeEntries from './components/TimeEntries'
import Invoices from './components/Invoices'
import ProjectDocs from './components/ProjectDocs'
import './App.css'

const TABS = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊', el: Dashboard, sub: 'Revenue and activity at a glance' },
  { key: 'clients', label: 'Clients', icon: '👥', el: Clients, sub: 'Manage your client list' },
  { key: 'projects', label: 'Projects', icon: '📁', el: Projects, sub: 'Track projects and their tags' },
  { key: 'time', label: 'Time', icon: '⏱️', el: TimeEntries, sub: 'Log billable and non-billable hours' },
  { key: 'invoices', label: 'Invoices', icon: '🧾', el: Invoices, sub: 'Generate invoices and record payments' },
]

const DOCS = { key: 'docs', label: 'Project Docs', sub: 'Schema, ER diagram & project details' }

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const isDocs = tab === 'docs'
  const current = isDocs ? DOCS : TABS.find((t) => t.key === tab)
  const Active = isDocs ? null : current.el

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">F</span>
          <div>
            <strong>Freelo</strong>
            <small>Freelancer CRM</small>
          </div>
        </div>
        <nav>
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`nav-item ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              <span className="nav-icon">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className={`nav-item ${isDocs ? 'active' : ''}`}
            onClick={() => setTab('docs')}
            title="Project documentation for the demo"
          >
            <span className="nav-icon">⚙️</span>
            Project Docs
          </button>
          <div className="sidebar-foot">PostgreSQL · Supabase · React</div>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <h2>{current.label}</h2>
          <span className="topbar-sub">{current.sub}</span>
        </header>
        <div className="page">
          {isDocs ? <ProjectDocs onClose={() => setTab('dashboard')} /> : <Active />}
        </div>
      </main>
    </div>
  )
}
