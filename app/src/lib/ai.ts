export type AITask = 'quantify' | 'jd' | 'rewrite' | 'interview'

export async function callAI(system: string, user: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY
  const base = (process.env.OPENAI_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '')
  const model = process.env.OPENAI_MODEL || 'deepseek-chat'
  if (!key) throw new Error('NO_API_KEY')
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.4
    })
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error('AI_ERROR:' + res.status + ' ' + t.slice(0, 200))
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || ''
}
