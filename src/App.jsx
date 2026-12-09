import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, ClipboardCheck, Bot, History as Hist, Settings as Cog, Cloud, CloudOff, Loader2 } from 'lucide-react'
import { supabase } from './lib/supabase'
import { DEFAULT_TARGETS, MODELS, alertsFor, prevLog, today } from './lib/logic'
import { scheduleReminders, stopReminders } from './lib/notify'
import { btn, inp, Card } from './ui'
import Dashboard from './Dashboard'
import Checkin from './Checkin'
import Coach from './Coach'
import History from './History'
import Settings from './Settings'

const TABS = [['dash', 'Dashboard', LayoutDashboard], ['check', 'Check-in', ClipboardCheck], ['coach', 'AI Coach', Bot], ['hist', 'History', Hist], ['set', 'Settings', Cog]]

function Auth() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [up, setUp] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  async function go(e) {
    e.preventDefault(); setBusy(true); setMsg('')
    const { data, error } = up ? await supabase.auth.signUp({ email, password: pw }) : await supabase.auth.signInWithPassword({ email, password: pw })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (up && !data.session) setMsg('Account created. Check your email to confirm, then sign in.')
  }
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={go} className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Routine Tracker</h1>
        <p className="text-sm text-slate-500">{up ? 'Create your account' : 'Sign in to sync your routine'}</p>
        <input className={inp} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className={inp} type="password" placeholder="Password (6+ characters)" minLength={6} value={pw} onChange={e => setPw(e.target.value)} required />
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <button className={btn + ' w-full'} disabled={busy}>{up ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="w-full text-sm text-indigo-600" onClick={() => setUp(!up)}>{up ? 'Have an account? Sign in' : 'New here? Create an account'}</button>
      </form>
    </div>
  )
}

function Main({ session }) {
  const [tab, setTab] = useState('dash'), [logs, setLogs] = useState([]), [row, setRow] = useState(null), [fields, setFields] = useState([])
  const [sync, setSync] = useState('syncing'), [date, setDate] = useState(today()), [preset, setPreset] = useState(''), [loaded, setLoaded] = useState(false)
  const uid = session.user.id
  const T = { ...DEFAULT_TARGETS, ...(row?.targets || {}) }
  const settings = { targets: T, model: row?.model || MODELS[0], notifications: !!row?.notifications }
  const alerts = alertsFor(prevLog(logs), T)

  const load = useCallback(async () => {
    setSync('syncing')
    const [a, b, c] = await Promise.all([
      supabase.from('daily_logs').select('*').order('log_date', { ascending: false }).limit(400),
      supabase.from('user_settings').select('*').maybeSingle(),
      supabase.from('custom_fields').select('*').order('created_at'),
    ])
    if (a.error || b.error || c.error) return setSync('error')
    setLogs(a.data); setRow(b.data); setFields(c.data); setSync('synced'); setLoaded(true)
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const off = () => setSync('offline'), on = () => load()
    window.addEventListener('offline', off); window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [load])
  useEffect(() => {
    if (!loaded) return
    if (settings.notifications) scheduleReminders(T, alerts).catch(() => {}); else stopReminders().catch(() => {})
  }, [loaded, JSON.stringify(T), settings.notifications, logs])

  async function saveSettings(patch) {
    const next = { ...settings, ...patch }
    setSync('syncing')
    const { error } = await supabase.from('user_settings').upsert({ user_id: uid, targets: next.targets, model: next.model, notifications: next.notifications, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    if (error) { setSync('error'); alert(error.message) } else await load()
  }
  const ctx = { uid, logs, T, settings, fields, alerts, load, setSync, sync }
  const edit = d => { setDate(d); setTab('check') }
  const ask = q => { setPreset(q); setTab('coach') }

  const SyncPill = () => {
    const m = { synced: [Cloud, 'Synced', 'text-emerald-600'], syncing: [Loader2, 'Syncing…', 'text-indigo-600 animate-spin'], error: [CloudOff, 'Sync error', 'text-red-600'], offline: [CloudOff, 'Offline', 'text-amber-600'] }[sync]
    const I = m[0]
    return <span className="flex items-center gap-1 text-xs text-slate-600"><I size={14} className={m[2]} />{m[1]}</span>
  }
  return (
    <div className="mx-auto max-w-5xl pb-36 md:pb-24">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between"><h1 className="font-bold">Routine Tracker</h1><SyncPill /></div>
        <nav className="mt-2 hidden gap-1 md:flex">
          {TABS.map(([k, n, I]) => <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}><I size={15} />{n}</button>)}
        </nav>
      </header>
      <main className="space-y-4 p-4">
        {tab === 'dash' && <Dashboard {...ctx} ask={ask} />}
        {tab === 'check' && <Checkin {...ctx} date={date} setDate={setDate} />}
        {tab === 'coach' && <Coach {...ctx} preset={preset} clearPreset={() => setPreset('')} />}
        {tab === 'hist' && <History {...ctx} edit={edit} />}
        {tab === 'set' && <Settings {...ctx} saveSettings={saveSettings} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.map(([k, n, I]) => <button key={k} onClick={() => setTab(k)} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${tab === k ? 'font-semibold text-indigo-600' : 'text-slate-500'}`}><I size={20} />{n.replace('Check-in', 'Today')}</button>)}
      </nav>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="grid h-screen place-items-center text-slate-500">Loading…</div>
  return session ? <Main session={session} /> : <Auth />
}
