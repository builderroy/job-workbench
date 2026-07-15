import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json()
  await prisma.jD.updateMany({
    where: { id: params.id, userId: (s.user as any).id },
    data: { title: body.title, company: body.company, content: body.content }
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions)
  if (!s?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  await prisma.jD.deleteMany({ where: { id: params.id, userId: (s.user as any).id } })
  return NextResponse.json({ ok: true })
}
