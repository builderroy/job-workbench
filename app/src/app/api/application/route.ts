import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const applications = await prisma.application.findMany({
    where: { userId: (s.user as any).id },
    orderBy: { createdAt: 'desc' },
    include: { jd: true }
  })
  return NextResponse.json({ applications })
}

export async function POST(req: NextRequest) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json()
  const application = await prisma.application.create({
    data: {
      userId: (s.user as any).id,
      company: body.company || null,
      position: body.position || null,
      jdId: body.jdId || null,
      status: body.status || 'applied'
    }
  })
  return NextResponse.json({ application })
}
