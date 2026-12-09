import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { RULES } from './logic'
export const native = Capacitor.isNativePlatform()
let timer
export async function enableNotifications() {
  if (native) return (await LocalNotifications.requestPermissions()).display === 'granted'
  if (!('Notification' in window)) return false
  return (await Notification.requestPermission()) === 'granted'
}
async function show(title, body) {
  if (native) await LocalNotifications.schedule({ notifications: [{ id: Math.floor(Math.random() * 1e6) + 100, title, body, schedule: { at: new Date(Date.now() + 1000) } }] })
  else new Notification(title, { body })
}
export const testNotification = msg => show('Routine Tracker', msg || 'Smart reminders are working ✅')
// Reminder list: one per target time; body mentions yesterday's misses for that item.
function slots(T, alerts) {
  const list = [{ k: 'wake_start', label: 'Wake-up window starts', f: 'wake_time' }]
  RULES.forEach(r => list.push({ k: r.t, label: `${r.label} deadline`, f: r.f }))
  return list.map((s, i) => {
    const a = alerts.find(x => x.f === s.f)
    const [h, m] = T[s.k].split(':').map(Number)
    return { id: i + 1, h, m, title: `${s.label} is now`, body: a ? a.text : 'Stay on target today 💪' }
  })
}
export async function scheduleReminders(T, alerts) {
  const items = slots(T, alerts)
  if (native) {
    const p = await LocalNotifications.getPending()
    if (p.notifications.length) await LocalNotifications.cancel(p)
    await LocalNotifications.schedule({ notifications: items.map(i => ({ id: i.id, title: i.title, body: i.body, schedule: { on: { hour: i.h, minute: i.m }, allowWhileIdle: true } })) })
  } else {
    clearInterval(timer)
    let last = ''
    timer = setInterval(() => {
      const n = new Date(), key = `${n.getHours()}:${n.getMinutes()}`
      if (key === last) return
      const hit = items.find(i => i.h === n.getHours() && i.m === n.getMinutes())
      if (hit && Notification.permission === 'granted') { last = key; new Notification(hit.title, { body: hit.body }) }
    }, 20000)
  }
}
export async function stopReminders() {
  clearInterval(timer)
  if (native) { const p = await LocalNotifications.getPending(); if (p.notifications.length) await LocalNotifications.cancel(p) }
}
