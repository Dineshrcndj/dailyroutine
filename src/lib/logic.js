export const DEFAULT_TARGETS = { wake_start: '06:00', wake_end: '07:00', breakfast: '09:00', lunch: '13:30', badminton: '21:15', dinner: '22:00', home: '22:30' }
export const MODELS = ['nvidia/nemotron-3.5-lightning-30b-a3b', 'nvidia/nemotron-3-nano-30b-a3b', 'meta/llama-3.3-70b-instruct', 'nvidia/nemotron-3.5-super-vl-120b-a12b']
export const RULES = [
  { f: 'wake_time', t: 'wake_end', label: 'Wake-up', verb: 'woke up', e: '⏰' },
  { f: 'breakfast_time', t: 'breakfast', label: 'Breakfast', verb: 'ate breakfast', e: '🍳' },
  { f: 'lunch_time', t: 'lunch', label: 'Lunch', verb: 'ate lunch', e: '🍱' },
  { f: 'badminton_end', t: 'badminton', label: 'Badminton finish', verb: 'finished badminton', e: '🏸', night: true },
  { f: 'dinner_time', t: 'dinner', label: 'Dinner', verb: 'ate dinner', e: '🍽️', night: true },
  { f: 'home_time', t: 'home', label: 'Reach home', verb: 'reached home', e: '🌙', night: true },
]
export const norm = t => (t ? String(t).slice(0, 5) : null)
const toMin = t => { if (!t) return null; const [h, m] = t.split(':'); return +h * 60 + +m }
const adj = (m, night) => (night && m < 240 ? m + 1440 : m) // 12:15 AM counts as after 11 PM
export const f12 = t => { if (!t) return ''; const [h, m] = t.split(':'); return `${+h % 12 || 12}:${m} ${+h < 12 ? 'AM' : 'PM'}` }
export const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
export const today = () => iso(new Date())
export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d) }
export const sleepHours = (s, w) => {
  if (!s || !w) return null
  let d = toMin(w) - toMin(s); if (d <= 0) d += 1440 // overnight crossover
  return +(d / 60).toFixed(2)
}
export function status(rule, value, T) {
  const v = norm(value); if (!v) return null
  const d = adj(toMin(v), rule.night) - adj(toMin(T[rule.t]), rule.night)
  if (d > 0) return { s: d > 30 ? 'late' : 'slightly', d }
  if (rule.f === 'wake_time' && toMin(v) < toMin(T.wake_start)) return { s: 'early', d }
  return { s: 'ok', d }
}
const desc = (a, b) => b.log_date.localeCompare(a.log_date)
export const prevLog = logs => [...logs].filter(l => l.log_date < today()).sort(desc)[0]
export function alertsFor(log, T) {
  if (!log) return []
  const day = log.log_date === addDays(today(), -1) ? 'yesterday' : `on ${log.log_date}`
  const a = []
  for (const r of RULES) {
    const s = status(r, log[r.f], T)
    if (s && (s.s === 'late' || s.s === 'slightly'))
      a.push({ f: r.f, text: `${r.e} You ${r.verb} late ${day} at ${f12(norm(log[r.f]))} (${s.d} min over)—${r.f === 'dinner_time' ? 'try to finish before' : 'aim for'} ${f12(T[r.t])}${r.f === 'dinner_time' ? '' : ' or earlier'} today!` })
  }
  if (log.family_issue) a.push({ f: 'home_time', text: `👨‍👩‍👧 Coming late caused a family issue ${day}. Leave early enough to be home by ${f12(T.home)}.` })
  if (log.porn_clean === false) a.push({ f: null, text: `💪 ${day[0].toUpperCase() + day.slice(1)} was a relapse. Reset calmly—plan your evening so you are not alone and idle late at night.` })
  if (log.anger) a.push({ f: null, text: `🧘 You felt anger ${day}${log.anger_note ? ': ' + log.anger_note : ''}. Pause and breathe before reacting today.` })
  return a
}
export const streak = (logs, pred) => { let n = 0; for (const l of [...logs].sort(desc)) { if (pred(l)) n++; else break } return n }
export function disciplinePct(logs, T) {
  let ok = 0, tot = 0
  for (const l of [...logs].sort(desc).slice(0, 7)) for (const r of RULES) { const s = status(r, l[r.f], T); if (s) { tot++; if (s.s !== 'late' && s.s !== 'slightly') ok++ } }
  return tot ? Math.round((ok / tot) * 100) : null
}
export function buildContext(logs, T, n = 14) {
  const yn = v => (v ? 'yes' : 'no')
  const rows = [...logs].sort(desc).slice(0, n).map(l => `${l.log_date}: slept ${norm(l.sleep_time) || '?'}, woke ${norm(l.wake_time) || '?'} (${l.sleep_hours ?? '?'}h); breakfast ${norm(l.breakfast_time) || '-'}; lunch ${norm(l.lunch_time) || '-'}; gym ${yn(l.gym)}; badminton ${yn(l.badminton)} ended ${norm(l.badminton_end) || '-'}; dinner ${norm(l.dinner_time) || '-'}; home ${norm(l.home_time) || '-'}; family issue ${yn(l.family_issue)}${l.family_note ? ' (' + l.family_note + ')' : ''}; anger ${yn(l.anger)}${l.anger_note ? ' (' + l.anger_note + ')' : ''}; sadness ${yn(l.sadness)}${l.sadness_note ? ' (' + l.sadness_note + ')' : ''}; porn control ${l.porn_clean == null ? '?' : l.porn_clean ? 'clean' : 'RELAPSE'}; pending tasks: ${l.pending_tasks || 'none'}; planned for next day: ${l.tomorrow_tasks || 'none'}; next-day notes: ${l.tomorrow_notes || 'none'}`)
  return `TARGET SCHEDULE: wake ${T.wake_start}-${T.wake_end}, breakfast by ${T.breakfast}, lunch by ${T.lunch}, badminton done by ${T.badminton}, dinner by ${T.dinner}, home by ${T.home}.\nCurrent porn-control streak: ${streak(logs, l => l.porn_clean === true)} days. Anger-free streak: ${streak(logs, l => l.anger === false)} days.\nLOGS (newest first):\n${rows.join('\n') || '(no logs yet)'}`
}
export function demoLogs() {
  const t = today(), d = n => addDays(t, -n)
  return [
    { log_date: d(1), sleep_time: '00:30', wake_time: '07:20', breakfast_time: '09:40', lunch_time: '14:10', gym: false, badminton: true, badminton_end: '21:50', dinner_time: '22:45', home_time: '23:10', family_issue: true, family_note: 'Mom waited up and was upset.', anger: true, anger_note: 'Argued with a friend over plans.', sadness: false, porn_clean: true, pending_tasks: 'Laundry', cleaning: false, clothes: false, dishes: true },
    { log_date: d(2), sleep_time: '23:45', wake_time: '06:40', breakfast_time: '08:30', lunch_time: '13:15', gym: true, gym_notes: 'Chest + triceps', badminton: true, badminton_end: '21:10', dinner_time: '21:55', home_time: '22:20', family_issue: false, anger: false, sadness: false, porn_clean: true, cleaning: true, clothes: false, dishes: true },
    { log_date: d(3), sleep_time: '23:10', wake_time: '06:15', breakfast_time: '08:45', lunch_time: '13:30', gym: false, badminton: true, badminton_end: '21:30', dinner_time: '22:20', home_time: '22:50', family_issue: false, anger: false, sadness: true, sadness_note: 'Felt low after a work call.', porn_clean: true, cleaning: false, clothes: true, dishes: false },
    { log_date: d(4), sleep_time: '01:15', wake_time: '07:45', breakfast_time: '09:30', lunch_time: '14:00', gym: false, badminton: false, dinner_time: '23:00', home_time: '23:30', family_issue: true, family_note: 'Missed dinner with family.', anger: true, anger_note: 'Stress about deadlines.', sadness: true, sadness_note: 'Lonely at night.', porn_clean: false, cleaning: false, clothes: false, dishes: false, pending_tasks: 'Bills, cleaning' },
    { log_date: d(5), sleep_time: '23:30', wake_time: '06:30', breakfast_time: '08:50', lunch_time: '13:20', gym: true, badminton: true, badminton_end: '21:05', dinner_time: '21:50', home_time: '22:15', family_issue: false, anger: false, sadness: false, porn_clean: true, cleaning: true, clothes: true, dishes: true },
  ].map(l => ({ ...l, sleep_hours: sleepHours(l.sleep_time, l.wake_time) }))
}
