import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const { email, password, name } = await req.json()
  if (!email || !password) return NextResponse.json({ error: 'missing' }, { status: 400 })
  const exist = await prisma.user.findUnique({ where: { email } })
  if (exist) return NextResponse.json({ error: 'exists' }, { status: 409 })
  const hash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { email, name: name || null, passwordHash: hash }
  })
  return NextResponse.json({ ok: true, id: user.id })
}
