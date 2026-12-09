import { useEffect, useMemo, useRef, useState } from 'react'
import { Moon, Sparkles as Broom, Utensils, Home, Heart, CalendarClock } from 'lucide-react'
import { RULES, addDays, norm, sleepHours, status, streak, today } from './lib/logic'
import { supabase } from './lib/supabase'
import { AlertCard } from './Dashboard'
import { Badge, Fold, TimeField, btn, btn2, inp } from './ui'

const EMPTY = { sleep_time: '', wake_time: '', breakfast_time: '', pending_tasks: '', cleaning: false, clothes: false, dishes: false, chores_notes: '', tomorrow_tasks: '', tomorrow_notes: '', lunch_time: '', gym: false, gym_notes: '', badminton: false, badminton_end: '', badminton_notes: '', dinner_time: '', home_time: '', family_issue: false, family_note: '', anger: false, anger_note: '', sadness: false, sadness_note: '', porn_clean: null }
const isTime = k => /(_time|_end)$/.test(k)
// [default AM/PM, night-style (12-4 means after midnight)]
const PER = { sleep_time: ['PM', 1], wake_time: ['AM'], breakfast_time: ['AM'], lunch_time: ['PM'], dinner_time: ['PM', 1], badminton_end: ['PM', 1], home_time: ['PM', 1] }

export default function Checkin({ uid, logs, T, fields, alerts, load, setSync, date, setDate }) {
  const dk = `draft:${uid}:${date}`
  const [f, setF] = useState(EMPTY), [custom, setCustom] = useState({}), [saved, setSaved] = useState('')
  const [key, setKey] = useState(''), [restored, setRestored] = useState(false), [hasDraft, setHasDraft] = useState(false), [n, setN] = useState(0)
  const dirty = useRef(false)

  // Load: an unsaved draft (kept on this device) wins over the cloud copy.
  useEffect(() => {
    let d = null
    try { d = JSON.parse(localStorage.getItem(dk)) } catch {}
    if (d && d.f) { setF({ ...EMPTY, ...d.f }); setCustom(d.custom || {}); setRestored(true); setHasDraft(true); dirty.current = true }
    else {
      const l = logs.find(x => x.log_date === date), nf = { ...EMPTY }
      if (l) Object.keys(EMPTY).forEach(k => { const v = l[k]; if (v != null) nf[k] = isTime(k) ? norm(v) : v })
      else { const p = logs.find(x => x.log_date === addDays(date, -1)); if (p?.tomorrow_tasks) nf.pending_tasks = p.tomorrow_tasks }
      setF(nf); setCustom(l?.custom_data || {}); setRestored(false); setHasDraft(false); dirty.current = false
    }
    setSaved(''); setKey(dk)
  }, [dk, logs, n])

  // Auto-save draft on every edit (silent).
  useEffect(() => {
    if (key !== dk || !dirty.current) return
    try { localStorage.setItem(dk, JSON.stringify({ f, custom, t: Date.now() })); setHasDraft(true) } catch {}
  }, [f, custom, key, dk])

  const set = (k, v) => { dirty.current = true; setF(p => ({ ...p, [k]: v })) }
  const setC = (id, v) => { dirty.current = true; setCustom(p => ({ ...p, [id]: v })) }
  const hours = useMemo(() => sleepHours(f.sleep_time, f.wake_time), [f.sleep_time, f.wake_time])
  const rule = k => RULES.find(r => r.f === k)

  // These are plain functions (not components) so inputs keep focus while typing.
  const Time = (k, label) => (
    <div key={k}>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-500"><span>{label}</span>{rule(k) && <Badge s={status(rule(k), f[k], T)} />}</div>
      <TimeField value={f[k]} onChange={v => set(k, v)} def={PER[k][0]} night={!!PER[k][1]} />
    </div>
  )
  const YN = (k, label) => (
    <div key={k}><div className="mb-1 text-xs text-slate-500">{label}</div>
      <div className="flex gap-2">{[['Yes', true], ['No', false]].map(([nm, v]) => <button type="button" key={nm} onClick={() => set(k, v)} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${f[k] === v ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{nm}</button>)}</div></div>
  )
  const Note = (k, label, span = true) => <label key={k} className={`block ${span ? 'sm:col-span-2' : ''}`}><div className="mb-1 text-xs text-slate-500">{label}</div><textarea rows={2} className={inp} value={f[k]} onChange={e => set(k, e.target.value)} /></label>
  const Chk = (k, label) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={!!f[k]} onChange={e => set(k, e.target.checked)} />{label}</label>

  async function save() {
    setSync('syncing')
    const p = { user_id: uid, log_date: date, sleep_hours: hours, custom_data: custom }
    Object.keys(EMPTY).forEach(k => { p[k] = f[k] === '' ? null : f[k] })
    const { error } = await supabase.from('daily_logs').upsert(p, { onConflict: 'user_id,log_date' })
    if (error) { setSync('error'); setSaved('Could not save: ' + error.message); return }
    try { localStorage.removeItem(dk) } catch {}
    dirty.current = false; setHasDraft(false); setRestored(false)
    await load(); setSaved('Saved to cloud ✓')
  }
  const discard = () => { try { localStorage.removeItem(dk) } catch {}; dirty.current = false; setN(x => x + 1) }
  const clean = streak(logs.filter(l => l.log_date !== date), l => l.porn_clean === true) + (f.porn_clean === true ? 1 : 0)
  const activeFields = fields.filter(x => x.active)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3"><h2 className="text-lg font-bold">{date === today() ? "Today's check-in" : 'Edit log'}</h2><input type="date" className={inp + ' !w-auto'} value={date} onChange={e => e.target.value && setDate(e.target.value)} /></div>
      {restored && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-500/40 bg-indigo-50 p-3 text-sm text-indigo-800">
          <span>Unsaved draft restored. Tap “Save to cloud” to keep it.</span>
          <button type="button" className={btn2} onClick={discard}>Discard</button>
        </div>
      )}
      {date === today() && <AlertCard alerts={alerts} />}
      <Fold title="Sleep & morning" icon={Moon}>
        {Time('sleep_time', "Yesterday's sleep time")}{Time('wake_time', "Today's wake-up time")}
        <div className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">Sleep duration: <b>{hours != null ? `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m` : '–'}</b></div>
        {Time('breakfast_time', 'Breakfast time (AM)')}
      </Fold>
      <Fold title="Chores & tasks" icon={Broom}>
        {Note('pending_tasks', "Pending tasks from yesterday")}
        <div className="flex flex-wrap gap-4 sm:col-span-2">{Chk('cleaning', 'Cleaning')}{Chk('clothes', 'Washing clothes')}{Chk('dishes', 'Washing dishes')}</div>
        {Note('chores_notes', 'Notes')}
      </Fold>
      <Fold title="Pending tasks & notes for tomorrow" icon={CalendarClock}>
        {Note('tomorrow_tasks', 'Pending tasks for tomorrow')}
        {Note('tomorrow_notes', 'Notes for tomorrow')}
      </Fold>
      <Fold title="Meals & evening" icon={Utensils}>
        {Time('lunch_time', 'Lunch time (PM)')}{Time('dinner_time', 'Dinner time (PM)')}
        {YN('gym', 'Gym workout')}{f.gym && Note('gym_notes', 'Gym notes', false)}
        {YN('badminton', 'Evening badminton')}
        {f.badminton && <>{Time('badminton_end', 'Badminton completion time')}{Note('badminton_notes', 'Badminton notes')}</>}
      </Fold>
      <Fold title="Night & family" icon={Home}>
        {Time('home_time', 'Time reached home')}{YN('family_issue', 'Family issues due to coming late')}
        {f.family_issue && Note('family_note', 'What happened, and what will you change?')}
      </Fold>
      <Fold title="Emotional & self-discipline" icon={Heart}>
        {YN('anger', 'Felt anger at anyone')}{f.anger && Note('anger_note', 'What triggered it?', false)}
        {YN('sadness', 'Felt sadness')}{f.sadness && Note('sadness_note', 'What was behind it?', false)}
        <div className="sm:col-span-2"><div className="mb-1 flex justify-between text-xs text-slate-500"><span>Porn control</span><span className="font-semibold text-emerald-600">Streak: {clean} days</span></div>
          <div className="flex gap-2">{[['Stayed clean', true, 'bg-emerald-600 border-emerald-600'], ['Relapse', false, 'bg-red-600 border-red-600']].map(([nm, v, c]) => <button type="button" key={nm} onClick={() => set('porn_clean', v)} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${f.porn_clean === v ? c + ' text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{nm}</button>)}</div></div>
      </Fold>
      {activeFields.length > 0 && (
        <Fold title="My custom fields">
          {activeFields.map(x => x.field_type === 'checkbox'
            ? <label key={x.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={!!custom[x.id]} onChange={e => setC(x.id, e.target.checked)} />{x.name}</label>
            : <label key={x.id} className="block"><div className="mb-1 text-xs text-slate-500">{x.name}</div><input type={x.field_type === 'number' ? 'number' : 'text'} className={inp} value={custom[x.id] ?? ''} onChange={e => setC(x.id, e.target.value)} /></label>)}
        </Fold>
      )}
      <div className="fixed inset-x-4 bottom-20 z-20 mx-auto flex max-w-5xl items-center justify-end gap-3 md:bottom-4">
        {(saved || hasDraft) && <span className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600 shadow">{saved || '✎ Draft saved on this device'}</span>}
        <button className={btn + ' shadow-lg'} onClick={save}>Save to cloud</button>
      </div>
    </div>
  )
}
