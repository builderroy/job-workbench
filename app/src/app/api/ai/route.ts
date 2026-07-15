import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { callAI } from '@/lib/ai'

const SYS: Record<string, string> = {
  quantify:
    '你是资深简历优化师。把给定模块内容改写为更量化的表达，保留原意，用中文，补充可量化的成果（数字 / 百分比 / 时效），不要编造不存在的数据，只基于原文合理显化成果。直接输出优化后的全文，不要解释。',
  jd: '你是简历优化师。根据给定 JD，把模块内容调整为更贴合 JD 关键词的表达，保留真实信息，用中文。直接输出优化后的全文，不要解释。',
  rewrite:
    '你是简历优化师。把给定模块内容重写为更专业、简洁、有力的表达，用中文。直接输出重写后的全文，不要解释。',
  interview:
    '根据简历与 JD，生成 6 条针对性的面试备战问题（含追问方向），用中文，分点输出。'
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { type, text, jd } = await req.json()
  if (!SYS[type]) return NextResponse.json({ error: 'bad type' }, { status: 400 })
  let user = text || ''
  if (type === 'jd' && jd) user += `\n\n目标 JD：\n${jd}`
  if (type === 'interview') user = `简历：\n${text}\n\nJD：\n${jd || '（无）'}`
  try {
    const out = await callAI(SYS[type], user)
    return NextResponse.json({ result: out })
  } catch (e: any) {
    const msg = e?.message || 'error'
    if (msg === 'NO_API_KEY')
      return NextResponse.json(
        { error: '未配置 OPENAI_API_KEY，请在 .env 中填入你的 LLM Key（支持 DeepSeek / 通义 / OpenAI 等 OpenAI 兼容服务）。' },
        { status: 400 }
      )
    return NextResponse.json({ error: msg }, { status: 502 })
  }
}
