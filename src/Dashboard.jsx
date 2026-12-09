import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ClipboardList, Bot, Flame, Moon, ShieldCheck, Target, Smile } from 'lucide-react'
import { RULES, alertsFor, demoLogs, disciplinePct, status, streak, prevLog } from './lib/logic'
import { supabase } from './lib/supabase'
import { btn, Card } from './ui'

export const AlertCard = ({ alerts }) => alerts.length ? (
  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-800"><AlertTriangle size={16} />Fix these today</h3>
    <ul className="space-y-1 text-sm text-amber-900">{alerts.map((a, i) => <li key={i}>{a.text}</li>)}</ul>
  </div>
) : null

function Ring({ pct }) {
  const r = 34, c = 2 * Math.PI * r, p = pct == null ? 0 : pct
  return (
    <svg width="92" height="92" viewBox="0 0 88 88" className="shrink-0">
      <circle cx="44" cy="44" r={r} stroke="rgba(255,255,255,.2)" strokeWidth="8" fill="none" />
      <circle cx="44" cy="44" r={r} stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} transform="rotate(-90 44 44)" />
      <text x="44" y="50" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">{pct == null ? '–' : pct + '%'}</text>
    </svg>
  )
}

export default function Dashboard({ logs, T, alerts, ask, uid, load, setSync }) {
  const week = [...logs].sort((a, b) => a.log_date.localeCompare(b.log_date)).slice(-7)
  const sl = week.filter(l => l.sleep_hours != null)
  const avg = sl.length ? (sl.reduce((s, l) => s + +l.sleep_hours, 0) / sl.length).toFixed(1) : '–'
  const pct = disciplinePct(logs, T)
  const pl = prevLog(logs), hr = new Date().getHours(), hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'
  const kpis = [
    [ShieldCheck, 'Porn-control streak', `${streak(logs, l => l.porn_clean === true)} days`, 'text-emerald-600'],
    [Smile, 'Anger-free streak', `${streak(logs, l => l.anger === false)} days`, 'text-sky-600'],
    [Moon, '7-day sleep average', avg === '–' ? '–' : `${avg} h`, 'text-indigo-600'],
    [Target, 'Schedule discipline', pct == null ? '–' : `${pct}%`, pct >= 70 ? 'text-emerald-600' : 'text-amber-600'],
  ]
  const sleepData = week.map(l => ({ d: l.log_date.slice(5), h: l.sleep_hours != null ? +l.sleep_hours : null }))
  const punct = week.map(l => { let ok = 0, late = 0; RULES.forEach(r => { const s = status(r, l[r.f], T); if (s) (s.s === 'late' || s.s === 'slightly') ? late++ : ok++ }); return { d: l.log_date.slice(5), 'On target': ok, Late: late } })
  const heat = [
    ['Sleep ≥ 7h', l => (l.sleep_hours == null ? null : l.sleep_hours >= 7)],
    ['Woke on time', l => { const s = status(RULES[0], l.wake_time, T); return s ? s.s !== 'late' && s.s !== 'slightly' : null }],
    ['Gym', l => l.gym, true], ['Badminton', l => l.badminton, true],
    ['Anger-free', l => (l.anger == null ? null : !l.anger)], ['Stayed clean', l => l.porn_clean],
  ]
  async function demo() {
    setSync('syncing')
    const { error } = await supabase.from('daily_logs').upsert(demoLogs().map(l => ({ ...l, user_id: uid })), { onConflict: 'user_id,log_date' })
    if (error) alert(error.message); await load()
  }
  if (!logs.length) return (
    <Card title="Welcome">
      <p className="mb-3 text-sm text-slate-600">No logs yet. Add today's check-in, or load 5 days of sample data to try the charts, alerts and AI coach.</p>
      <button className={btn} onClick={demo}>Load demo data</button>
    </Card>
  )
  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white shadow-lg shadow-indigo-950/50">
        <div>
          <div className="text-lg font-bold">{hello} 👋</div>
          <div className="text-xs text-white/80">Schedule discipline this week</div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-white/15 px-2.5 py-1">🔥 {streak(logs, l => l.porn_clean === true)}d clean</span>
            <span className="rounded-full bg-white/15 px-2.5 py-1">😌 {streak(logs, l => l.anger === false)}d anger-free</span>
            <span className="rounded-full bg-white/15 px-2.5 py-1">😴 {avg}h sleep</span>
          </div>
        </div>
        <Ring pct={pct} />
      </div>
      <AlertCard alerts={alerts} />
      {pl && (pl.tomorrow_tasks || pl.tomorrow_notes) && (
        <Card title="Planned for today (from your last check-in)" icon={ClipboardList}>
          <div className="whitespace-pre-wrap text-sm text-slate-700">{pl.tomorrow_tasks}</div>
          {pl.tomorrow_notes && <div className="mt-2 whitespace-pre-wrap text-xs text-slate-500">📝 {pl.tomorrow_notes}</div>}
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(([I, l, v, c]) => <Card key={l}><I size={18} className={c} /><div className={`mt-2 text-2xl font-bold ${c}`}>{v}</div><div className="text-xs text-slate-500">{l}</div></Card>)}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Sleep trend (hours)" icon={Moon}><div className="h-52"><ResponsiveContainer><AreaChart data={sleepData}><CartesianGrid strokeDasharray="3 3" stroke="#25304a" /><XAxis dataKey="d" fontSize={11} /><YAxis fontSize={11} domain={[0, 10]} /><Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #25304a', borderRadius: 8, color: '#e1e6f2' }} /><Area dataKey="h" stroke="#818cf8" fill="#6366f1" fillOpacity={0.35} /></AreaChart></ResponsiveContainer></div></Card>
        <Card title="Punctuality (times on target vs late)" icon={Target}><div className="h-52"><ResponsiveContainer><BarChart data={punct}><CartesianGrid strokeDasharray="3 3" stroke="#25304a" /><XAxis dataKey="d" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #25304a', borderRadius: 8, color: '#e1e6f2' }} /><Legend /><Bar dataKey="On target" stackId="a" fill="#10b981" /><Bar dataKey="Late" stackId="a" fill="#ef4444" /></BarChart></ResponsiveContainer></div></Card>
      </div>
      <Card title="7-day habit heatmap" icon={Flame}>
        <div className="overflow-x-auto"><table className="w-full text-xs"><tbody>
          {heat.map(([n, fn, neutral]) => <tr key={n}><td className="whitespace-nowrap py-1 pr-2 text-slate-600">{n}</td>{week.map(l => { const v = fn(l); return <td key={l.log_date} className="p-0.5"><div title={l.log_date} className={`h-6 rounded ${v === true ? 'bg-emerald-500' : v === false ? (neutral ? 'bg-slate-200' : 'bg-red-400') : 'bg-slate-100'}`} /></td> })}</tr>)}
          <tr><td /> {week.map(l => <td key={l.log_date} className="text-center text-[10px] text-slate-400">{l.log_date.slice(8)}</td>)}</tr>
        </tbody></table></div>
      </Card>
      <Card title="Ask AI Coach about today" icon={Bot}>
        <div className="flex flex-wrap gap-2">
          {['Analyze my last 7 days & spot weak habits', 'Plan tomorrow\'s 6:30 AM wake-up'].map(q => <button key={q} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700" onClick={() => ask(q)}>{q}</button>)}
        </div>
      </Card>
    </>
  )
}
