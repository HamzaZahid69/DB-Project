// Generates public/er-diagram.svg — a clean entity-relationship diagram
// for the Freelo schema. Run: node scripts/gen-er.mjs
import { writeFileSync } from 'fs'

const ACCENT = '#4f46e5'
const ROW_H = 20
const HEAD_H = 30

// table boxes: id -> {x, y, w, title, cols:[{name, key}] }
const T = {
  clients: {
    x: 40, y: 40, w: 185, title: 'clients',
    cols: [
      { name: 'client_id', key: 'PK' },
      { name: 'name' }, { name: 'email' }, { name: 'company' },
      { name: 'phone' }, { name: 'created_at' },
    ],
  },
  projects: {
    x: 410, y: 40, w: 195, title: 'projects',
    cols: [
      { name: 'project_id', key: 'PK' },
      { name: 'client_id', key: 'FK' },
      { name: 'title' }, { name: 'description' }, { name: 'status' },
      { name: 'hourly_rate' }, { name: 'start_date' }, { name: 'deadline' },
    ],
  },
  time_entries: {
    x: 790, y: 40, w: 205, title: 'time_entries',
    cols: [
      { name: 'entry_id', key: 'PK' },
      { name: 'project_id', key: 'FK' },
      { name: 'description' }, { name: 'hours' }, { name: 'entry_date' },
      { name: 'billable' }, { name: 'is_billed' }, { name: 'created_at' },
    ],
  },
  tags: {
    x: 40, y: 320, w: 185, title: 'tags',
    cols: [{ name: 'tag_id', key: 'PK' }, { name: 'name' }],
  },
  project_tags: {
    x: 410, y: 320, w: 195, title: 'project_tags',
    cols: [{ name: 'project_id', key: 'PK,FK' }, { name: 'tag_id', key: 'PK,FK' }],
  },
  invoice_items: {
    x: 790, y: 320, w: 205, title: 'invoice_items',
    cols: [
      { name: 'item_id', key: 'PK' },
      { name: 'invoice_id', key: 'FK' },
      { name: 'time_entry_id', key: 'FK' },
      { name: 'description' }, { name: 'amount' },
    ],
  },
  invoices: {
    x: 410, y: 500, w: 195, title: 'invoices',
    cols: [
      { name: 'invoice_id', key: 'PK' },
      { name: 'client_id', key: 'FK' },
      { name: 'issue_date' }, { name: 'due_date' }, { name: 'status' },
      { name: 'total_amount' }, { name: 'notes' },
    ],
  },
  payments: {
    x: 790, y: 520, w: 205, title: 'payments',
    cols: [
      { name: 'payment_id', key: 'PK' },
      { name: 'invoice_id', key: 'FK' },
      { name: 'amount' }, { name: 'payment_date' }, { name: 'method' },
    ],
  },
}

const height = (t) => HEAD_H + t.cols.length * ROW_H
const bottom = (t) => t.y + height(t)
const midY = (t) => t.y + height(t) / 2

// relationship connectors as polylines [ [x,y], ... ] with cardinality + optional dashed
const REL = [
  { pts: [[225, 115], [410, 115]], from: '1', to: 'N' },                                   // clients - projects
  { pts: [[605, 135], [790, 135]], from: '1', to: 'N' },                                   // projects - time_entries
  { pts: [[507, bottom(T.projects)], [507, 320]], from: '1', to: 'N' },                    // projects - project_tags
  { pts: [[225, 355], [410, 355]], from: '1', to: 'N' },                                   // tags - project_tags
  { pts: [[130, bottom(T.clients)], [130, 270], [320, 270], [320, 545], [410, 545]], from: '1', to: 'N' }, // clients - invoices
  { pts: [[605, 560], [690, 560], [690, 380], [790, 380]], from: '1', to: 'N' },           // invoices - invoice_items
  { pts: [[892, bottom(T.time_entries)], [892, 320]], from: '1', to: '0..1', dashed: true },// time_entries - invoice_items
  { pts: [[605, 610], [790, 610]], from: '1', to: 'N' },                                   // invoices - payments
]

function roundedRect(x, y, w, h, r) {
  return `M${x + r},${y} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${w - 2 * r} a${r},${r} 0 0 1 -${r},-${r} v-${h - 2 * r} a${r},${r} 0 0 1 ${r},-${r} z`
}
function headPath(x, y, w, r) {
  // rounded top corners only
  return `M${x},${y + HEAD_H} v-${HEAD_H - r} a${r},${r} 0 0 1 ${r},-${r} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${HEAD_H - r} z`
}

function renderTable(t) {
  const h = height(t)
  let s = `<g>`
  s += `<path d="${roundedRect(t.x, t.y, t.w, h, 8)}" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>`
  s += `<path d="${headPath(t.x, t.y, t.w, 8)}" fill="${ACCENT}"/>`
  s += `<text x="${t.x + 12}" y="${t.y + 20}" fill="#fff" font-size="13" font-weight="700" font-family="Inter,sans-serif">${t.title}</text>`
  t.cols.forEach((c, i) => {
    const ry = t.y + HEAD_H + i * ROW_H
    if (i > 0) s += `<line x1="${t.x}" y1="${ry}" x2="${t.x + t.w}" y2="${ry}" stroke="#eef2f6" stroke-width="1"/>`
    const isKey = c.key && c.key.includes('PK')
    s += `<text x="${t.x + 12}" y="${ry + 14}" font-size="11.5" font-family="Inter,sans-serif" font-weight="${isKey ? 700 : 400}" fill="#334155">${c.name}</text>`
    if (c.key) {
      const fill = c.key.includes('PK') ? '#eef2ff' : '#ecfeff'
      const col = c.key.includes('PK') ? '#4338ca' : '#0e7490'
      const tw = c.key.length * 6 + 10
      s += `<rect x="${t.x + t.w - tw - 10}" y="${ry + 3}" width="${tw}" height="14" rx="7" fill="${fill}"/>`
      s += `<text x="${t.x + t.w - tw / 2 - 10}" y="${ry + 13}" font-size="9" font-weight="700" text-anchor="middle" font-family="Inter,sans-serif" fill="${col}">${c.key}</text>`
    }
  })
  return s + `</g>`
}

function renderRel(r) {
  const d = r.pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
  const a = r.pts[0], b = r.pts[r.pts.length - 1]
  let s = `<path d="${d}" fill="none" stroke="#94a3b8" stroke-width="1.6"${r.dashed ? ' stroke-dasharray="5 4"' : ''}/>`
  s += `<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="#64748b"/>`
  s += `<circle cx="${b[0]}" cy="${b[1]}" r="3.5" fill="#64748b"/>`
  // cardinality labels near each end
  s += `<text x="${a[0] + (a[0] < b[0] ? 8 : -8)}" y="${a[1] - 6}" font-size="11" font-weight="700" text-anchor="${a[0] < b[0] ? 'start' : 'end'}" font-family="Inter,sans-serif" fill="#475569">${r.from}</text>`
  s += `<text x="${b[0] + (b[0] < a[0] ? 8 : -8)}" y="${b[1] - 6}" font-size="11" font-weight="700" text-anchor="${b[0] < a[0] ? 'start' : 'end'}" font-family="Inter,sans-serif" fill="#475569">${r.to}</text>`
  return s
}

const W = 1030, H = 700
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Inter,sans-serif">
  <rect width="${W}" height="${H}" fill="#f8fafc"/>
  ${REL.map(renderRel).join('\n  ')}
  ${Object.values(T).map(renderTable).join('\n  ')}
</svg>`

writeFileSync('public/er-diagram.svg', svg)
console.log('wrote public/er-diagram.svg')
