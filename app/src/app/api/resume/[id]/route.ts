import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const resume = await prisma.resume.findFirst({
    where: { id: params.id, userId: (s.user as any).id },
    include: { modules: true }
  })
  if (!resume) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ resume })
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json()
  const existing = await prisma.resume.findFirst({
    where: { id: params.id, userId: (s.user as any).id }
  })
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 })
  await prisma.module.deleteMany({ where: { resumeId: params.id } })
  const resume = await prisma.resume.update({
    where: { id: params.id },
    data: {
      title: body.title ?? existing.title,
      template: body.template ?? existing.template,
      modules: {
        create: (body.modules || []).map((m: any) => ({
          type: m.type,
          name: m.name,
          text: m.text,
          order: m.order,
          ats: m.ats ?? 80,
          isCustom: !!m.isCustom
        }))
      }
    },
    include: { modules: true }
  })
  return NextResponse.json({ resume })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  await prisma.resume.deleteMany({ where: { id: params.id, userId: (s.user as any).id } })
  return NextResponse.json({ ok: true })
}
