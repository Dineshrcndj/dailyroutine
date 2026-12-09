// Vercel serverless route. NVIDIA key stays on the server (process.env.NVIDIA_API_KEY).
const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
const MODELS = ['nvidia/nemotron-3.5-lightning-30b-a3b', 'nvidia/nemotron-3-nano-30b-a3b', 'meta/llama-3.3-70b-instruct', 'nvidia/nemotron-3.5-super-vl-120b-a12b']
const SB = 'https://nuzgtawbozfwrmuyvcnh.supabase.co'
const SB_KEY = 'sb_publishable_T4ms2lRJe4MmYPwPZFgNbg_fkaNMTyg'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' })
  if (!process.env.NVIDIA_API_KEY) return res.status(500).json({ error: 'NVIDIA_API_KEY is not set in Vercel environment variables.' })

  // Only signed-in users of this app may spend the NVIDIA quota.
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const who = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } }).catch(() => null)
  if (!who || !who.ok) return res.status(401).json({ error: 'Please sign in again.' })

  const { messages = [], context = '', model, fast } = req.body || {}
  const useModel = MODELS.includes(model) ? model : MODELS[0]
  const system = `You are a warm, direct personal lifestyle and routine coach. Use the user's own logs below to give specific, practical advice. Be concise, kind, non-judgmental, and action-oriented. For porn-control, anger and sadness topics be supportive and practical (triggers, replacement habits, evening structure); suggest professional help if things seem serious.\n\n${String(context).slice(0, 12000)}`
  const body = {
    model: useModel,
    messages: [{ role: 'system', content: system }, ...messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 4000) }))],
    temperature: 0.7, top_p: 0.95, stream: false,
    max_tokens: fast ? 1200 : 4096,
    ...(useModel.startsWith('nvidia/') ? { chat_template_kwargs: { enable_thinking: !fast }, ...(fast ? {} : { reasoning_budget: 4096 }) } : {}),
  }
  try {
    const r = await fetch(NVIDIA_URL, { method: 'POST', headers: { Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const text = await r.text()
    if (!r.ok) return res.status(r.status).json({ error: `NVIDIA error ${r.status} (model: ${useModel}): ${text.slice(0, 300)}` })
    const msg = JSON.parse(text).choices?.[0]?.message || {}
    let content = msg.content || ''
    let reasoning = msg.reasoning_content || msg.reasoning || ''
    const m = content.match(/<think>([\s\S]*?)<\/think>/)
    if (m) { reasoning = reasoning || m[1].trim(); content = content.replace(m[0], '').trim() }
    return res.status(200).json({ content, reasoning, model: useModel })
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach NVIDIA: ' + e.message })
  }
}
