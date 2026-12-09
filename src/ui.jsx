import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
export const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100'
export const btn = 'rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50'
export const btn2 = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'
export const Card = ({ title, icon: I, children, className = '' }) => (
  <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
    {title && <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">{I && <I size={16} className="text-indigo-600" />}{title}</h3>}
    {children}
  </section>
)
export function Fold({ title, icon: I, children, open = true }) {
  const [o, setO] = useState(open)
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button type="button" onClick={() => setO(!o)} className="flex w-full items-center gap-2 p-4 text-left text-sm font-semibold text-slate-800">
        {I && <I size={16} className="text-indigo-600" />}<span className="flex-1">{title}</span><ChevronDown size={16} className={`transition ${o ? 'rotate-180' : ''}`} />
      </button>
      {o && <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">{children}</div>}
    </section>
  )
}
export function Badge({ s }) {
  if (!s) return null
  const m = { ok: ['On target', 'bg-emerald-100 text-emerald-700'], slightly: [`Late +${s.d}m`, 'bg-amber-100 text-amber-700'], late: [`Late +${s.d}m`, 'bg-red-100 text-red-700'], early: ['Early', 'bg-amber-100 text-amber-700'] }[s.s]
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${m[1]}`}>{m[0]}</span>
}

const HRS = Array.from({ length: 12 }, (_, i) => i + 1)
const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))
// 12-hour time picker. AM/PM is preset per meal; "night" fields flip to AM for 12-4 (after midnight). Value is "HH:MM" (24h).
export function TimeField({ value, onChange, def = 'AM', night = false }) {
  const [pp, setPp] = useState(def)
  const has = !!value
  const h24 = has ? +value.slice(0, 2) : 0
  const m = has ? value.slice(3, 5) : ''
  const per = has ? (h24 < 12 ? 'AM' : 'PM') : pp
  const h12 = has ? h24 % 12 || 12 : ''
  const build = (h, mm, p) => `${String((h % 12) + (p === 'PM' ? 12 : 0)).padStart(2, '0')}:${mm}`
  const pickH = v => {
    if (v === '') return onChange('')
    const h = +v; let p = per
    if (night && p === 'PM' && (h === 12 || h <= 4)) { p = 'AM'; setPp('AM') }
    onChange(build(h, m || '00', p))
  }
  const sel = 'rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600'
  return (
    <div className="flex items-center gap-1.5">
      <select className={sel} value={h12} onChange={e => pickH(e.target.value)}><option value="">--</option>{HRS.map(h => <option key={h} value={h}>{h}</option>)}</select>
      <span className="text-slate-400">:</span>
      <select className={sel} value={m} disabled={!has} onChange={e => onChange(build(h12, e.target.value, per))}>{!has && <option value="">--</option>}{MINS.map(x => <option key={x} value={x}>{x}</option>)}</select>
      <div className="ml-1 flex overflow-hidden rounded-lg border border-slate-300">
        {['AM', 'PM'].map(p => <button type="button" key={p} onClick={() => { setPp(p); if (has) onChange(build(h12, m, p)) }} className={`px-2.5 py-2 text-xs font-semibold ${per === p ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>{p}</button>)}
      </div>
      {has && <button type="button" onClick={() => onChange('')} className="px-1 text-lg leading-none text-slate-400" aria-label="Clear time">×</button>}
    </div>
  )
}
