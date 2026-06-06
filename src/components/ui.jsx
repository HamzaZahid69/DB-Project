// Small shared UI building blocks used across pages.

export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>
}

export function Badge({ children, tone = 'gray' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Button({ children, variant = 'primary', ...props }) {
  return (
    <button className={`btn btn-${variant}`} {...props}>
      {children}
    </button>
  )
}

// A simple modal dialog used by the "add / edit" forms.
export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="modal-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function StatusBadge({ status }) {
  const tone =
    {
      active: 'blue',
      completed: 'green',
      on_hold: 'amber',
      draft: 'gray',
      sent: 'blue',
      paid: 'green',
      overdue: 'red',
    }[status] || 'gray'
  return <Badge tone={tone}>{status.replace('_', ' ')}</Badge>
}

export const money = (n) =>
  '$' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
