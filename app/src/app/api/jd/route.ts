import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const jds = await prisma.jD.findMany({
    where: { userId: (s.user as any).id },
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json({ jds })
}

export async function POST(req: NextRequest) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json()
  const jd = await prisma.jD.create({
    data: {
      userId: (s.user as any).id,
      title: body.title || '未命名 JD',
      company: body.company || null,
      content: body.content || ''
    }
  })
  return NextResponse.json({ jd })
}
