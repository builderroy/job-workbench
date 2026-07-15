import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

function tokenize(text: string): string[] {
  return text
    .split(/[^\u4e00-\u9fa5a-zA-Z0-9+#.]+/)
    .map((t) => t.trim())
    .filter(Boolean)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const { resumeText = '', jdContent = '' } = await req.json()
  const jdTokens = Array.from(new Set(tokenize(jdContent).filter((t) => t.length >= 2)))
  const resumeLower = (resumeText || '').toLowerCase()
  const matched: string[] = []
  const missing: string[] = []
  jdTokens.forEach((t) => {
    if (resumeLower.includes(t.toLowerCase())) matched.push(t)
    else missing.push(t)
  })
  const known = matched.length + missing.length
  const score = known ? Math.round((matched.length / known) * 100) : 0
  return NextResponse.json({
    score,
    matched: matched.slice(0, 40),
    missing: missing.slice(0, 40),
    total: known
  })
}
