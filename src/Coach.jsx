import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Loader2 } from 'lucide-react'
import { API_BASE, supabase } from './lib/supabase'
import { buildContext } from './lib/logic'
import { btn, inp } from './ui'

const CHIPS = ['Analyze my last 7 days & spot weak habits', 'How can I stop eating dinner after 10 PM?', 'Help me control anger & stress triggers', "Plan tomorrow's 6:30 AM wake-up"]

export default function Coach({ logs, T, settings, preset, clearPreset }) {
  const [msgs, setMsgs] = useState([]), [input, setInput] = useState(''), [busy, setBusy] = useState(false), end = useRef()
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])
  useEffect(() => { if (preset) { send(preset); clearPreset() } }, [preset])
  async function send(text) {
    text = text.trim(); if (!text || busy) return
    const next = [...msgs, { role: 'user', content: text }]
    setMsgs(next); setInput(''); setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const r = await fetch(`${API_BASE}/api/ai-coach`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ messages: next.filter(m => !m.error), context: buildContext(logs, T, 14), model: settings.model, fast: localStorage.getItem('fast') === '1' }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Request failed')
      setMsgs([...next, { role: 'assistant', content: d.content, reasoning: d.reasoning }])
    } catch (e) {
      setMsgs([...next, { role: 'assistant', content: `${e.message}${API_BASE ? '' : ' (If this is the Android app, set VITE_API_BASE to your Vercel URL.)'}`, error: true }])
    }
    setBusy(false)
  }
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Bot size={20} className="text-indigo-600" />AI Routine Coach</h2>
      <p className="text-xs text-slate-500">Reads your last 14 days of logs. Model: {settings.model.split('/')[1]}</p>
      <div className="flex flex-wrap gap-2">{CHIPS.map(c => <button key={c} disabled={busy} onClick={() => send(c)} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 disabled:opacity-50">{c}</button>)}</div>
      <div className="min-h-[40vh] space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
            <div className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'bg-indigo-600 text-white' : m.error ? 'bg-red-50 text-red-700' : 'border border-slate-200 bg-white'}`}>
              {m.reasoning && <details className="mb-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-500"><summary className="cursor-pointer font-medium">AI Reasoning / Analysis</summary><div className="mt-2 whitespace-pre-wrap">{m.reasoning}</div></details>}
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Thinking through your logs…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={e => { e.preventDefault(); send(input) }} className="sticky bottom-20 flex gap-2 md:bottom-4">
        <input className={inp} placeholder="Ask your coach anything…" value={input} onChange={e => setInput(e.target.value)} />
        <button className={btn} disabled={busy}><Send size={16} /></button>
      </form>
    </div>
  )
}
