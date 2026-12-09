import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { f12, norm, iso } from './lib/logic'
import { supabase } from './lib/supabase'
import { Card, btn2, inp } from './ui'

export default function History({ logs, edit, load, setSync }) {
  const [q, setQ] = useState(''), [m, setM] = useState(new Date())
  const rows = logs.filter(l => JSON.stringify(l).toLowerCase().includes(q.toLowerCase()))
  const has = new Set(logs.map(l => l.log_date))
  const first = new Date(m.getFullYear(), m.getMonth(), 1), pad = first.getDay(), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
  async function del(l) {
    if (!confirm(`Delete the log for ${l.log_date}?`)) return
    setSync('syncing'); const { error } = await supabase.from('daily_logs').delete().eq('id', l.id)
    if (error) alert(error.message); await load()
  }
  const t = v => f12(norm(v)) || '–'
  return (
    <>
      <Card title="Calendar">
        <div className="mb-2 flex items-center justify-between"><button className={btn2} onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))}><ChevronLeft size={16} /></button><b className="text-sm">{m.toLocaleString('default', { month: 'long', year: 'numeric' })}</b><button className={btn2} onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))}><ChevronRight size={16} /></button></div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {'SMTWTFS'.split('').map((d, i) => <div key={i} className="text-slate-400">{d}</div>)}
          {Array.from({ length: pad }).map((_, i) => <div key={'p' + i} />)}
          {Array.from({ length: days }).map((_, i) => { const d = iso(new Date(m.getFullYear(), m.getMonth(), i + 1)); return <button key={d} disabled={!has.has(d)} onClick={() => edit(d)} className={`aspect-square rounded-lg ${has.has(d) ? 'bg-indigo-100 font-semibold text-indigo-700' : 'text-slate-400'}`}>{i + 1}</button> })}
        </div>
      </Card>
      <Card title={`All days (${rows.length})`}>
        <input className={inp + ' mb-3'} placeholder="Search dates or notes…" value={q} onChange={e => setQ(e.target.value)} />
        {!rows.length && <p className="text-sm text-slate-500">No logs match. Add a check-in to see it here.</p>}
        <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-500"><tr>{['Date', 'Sleep', 'Wake', 'Dinner', 'Home', 'Clean', ''].map(h => <th key={h} className="px-2 py-1 font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map(l => <tr key={l.id} className="border-t border-slate-100"><td className="px-2 py-2 font-medium">{l.log_date}</td><td className="px-2">{l.sleep_hours ?? '–'}h</td><td className="px-2">{t(l.wake_time)}</td><td className="px-2">{t(l.dinner_time)}</td><td className="px-2">{t(l.home_time)}</td><td className="px-2">{l.porn_clean == null ? '–' : l.porn_clean ? '✅' : '❌'}</td>
            <td className="whitespace-nowrap px-2"><button className="p-1 text-indigo-600" onClick={() => edit(l.log_date)}><Pencil size={15} /></button><button className="p-1 text-red-600" onClick={() => del(l)}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>
      </Card>
    </>
  )
}
