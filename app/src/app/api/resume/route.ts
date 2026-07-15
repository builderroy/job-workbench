import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { buildDefaultModules } from '@/lib/templates'

export async function GET() {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const resumes = await prisma.resume.findMany({
    where: { userId: (s.user as any).id },
    orderBy: { updatedAt: 'desc' },
    include: { modules: true }
  })
  return NextResponse.json({ resumes })
}

export async function POST(req: NextRequest) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json()
  const title = body.title || '未命名简历'
  const template = body.template || 'internet'
  const mods = buildDefaultModules(template)
  const resume = await prisma.resume.create({
    data: {
      userId: (s.user as any).id,
      title,
      template,
      modules: { create: mods }
    },
    include: { modules: true }
  })
  return NextResponse.json({ resume })
}
