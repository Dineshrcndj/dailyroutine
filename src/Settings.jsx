import { useState } from 'react'
import { Bell, Clock, Cpu, Download, LogOut, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { MODELS } from './lib/logic'
import { enableNotifications, native, stopReminders, testNotification } from './lib/notify'
import { supabase } from './lib/supabase'
import { btn, btn2, Card, inp } from './ui'

const LABELS = [['wake_start', 'Wake-up window starts'], ['wake_end', 'Wake-up window ends'], ['breakfast', 'Breakfast deadline'], ['lunch', 'Lunch deadline'], ['badminton', 'Badminton finish deadline'], ['dinner', 'Dinner deadline'], ['home', 'Reach home deadline']]

export default function Settings({ uid, logs, fields, settings, saveSettings, load, setSync }) {
  const [T, setT] = useState(settings.targets), [name, setName] = useState(''), [type, setType] = useState('text'), [note, setNote] = useState('')
  async function toggleNotif() {
    if (settings.notifications) { await stopReminders(); return saveSettings({ notifications: false }) }
    if (await enableNotifications()) saveSettings({ notifications: true }); else setNote('Notification permission was denied. Allow it in your device or browser settings.')
  }
  async function addField() {
    if (!name.trim()) return
    setSync('syncing'); const { error } = await supabase.from('custom_fields').insert({ user_id: uid, name: name.trim(), field_type: type })
    if (error) alert(error.message); setName(''); load()
  }
  async function fieldOp(id, op) {
    setSync('syncing'); const q = supabase.from('custom_fields')
    const { error } = op === 'del' ? await q.delete().eq('id', id) : await q.update({ active: op }).eq('id', id)
    if (error) alert(error.message); load()
  }
  function exportJson() {
    const json = JSON.stringify({ exported_at: new Date().toISOString(), settings, custom_fields: fields, daily_logs: logs }, null, 2)
    if (native) { navigator.clipboard.writeText(json).then(() => setNote('Backup JSON copied to clipboard. Paste it into a notes app or email.')); return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `routine-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  }
  return (
    <>
      {note && <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800">{note}</div>}
      <Card title="Target schedule" icon={Clock}>
        <div className="grid gap-3 sm:grid-cols-2">{LABELS.map(([k, l]) => <label key={k} className="block text-xs text-slate-500">{l}<input type="time" className={inp + ' mt-1'} value={T[k]} onChange={e => setT({ ...T, [k]: e.target.value })} /></label>)}</div>
        <button className={btn + ' mt-3'} onClick={() => saveSettings({ targets: T }).then(() => setNote('Schedule saved.'))}>Save schedule</button>
      </Card>
      <Card title="AI model" icon={Cpu}>
        <select className={inp} value={settings.model} onChange={e => saveSettings({ model: e.target.value })}>{MODELS.map(m => <option key={m} value={m}>{m}</option>)}</select>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" defaultChecked={localStorage.getItem('fast') === '1'} onChange={e => localStorage.setItem('fast', e.target.checked ? '1' : '0')} />Fast mode (skip deep thinking)</label>
        <p className="mt-2 text-xs text-slate-500">The lightning model is faster. The 120B model gives deeper analysis but is slower.</p>
      </Card>
      <Card title="Smart reminders" icon={Bell}>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={toggleNotif}>{settings.notifications ? 'Turn off reminders' : 'Enable smart reminders'}</button>
          <button className={btn2} onClick={() => testNotification().catch(e => setNote(e.message))}>Test notification</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{native ? 'Reminders fire daily at each target time, even when the app is closed.' : 'In a browser, reminders only fire while this tab is open. The Android app is more reliable.'}</p>
      </Card>
      <Card title="Custom tracking fields" icon={SlidersHorizontal}>
        <div className="flex flex-wrap gap-2">
          <input className={inp + ' flex-1'} placeholder="e.g. Water glasses, Meditation done" value={name} onChange={e => setName(e.target.value)} />
          <select className={inp + ' !w-auto'} value={type} onChange={e => setType(e.target.value)}><option value="text">Text</option><option value="number">Number</option><option value="checkbox">Yes / No</option></select>
          <button className={btn} onClick={addField}><Plus size={16} /></button>
        </div>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">{fields.map(f => <li key={f.id} className="flex items-center justify-between py-2"><span className={f.active ? '' : 'text-slate-400 line-through'}>{f.name} <i className="text-xs text-slate-400">({f.field_type})</i></span><span className="flex gap-2"><button className="text-xs text-indigo-600" onClick={() => fieldOp(f.id, !f.active)}>{f.active ? 'Hide' : 'Show'}</button><button className="text-red-600" onClick={() => fieldOp(f.id, 'del')}><Trash2 size={15} /></button></span></li>)}</ul>
      </Card>
      <Card title="Backup & account" icon={Download}>
        <div className="flex flex-wrap gap-2"><button className={btn2} onClick={exportJson}>Export JSON backup</button><button className={btn2} onClick={() => supabase.auth.signOut()}><LogOut size={14} className="mr-1 inline" />Sign out</button></div>
      </Card>
    </>
  )
}
