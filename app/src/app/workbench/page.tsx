import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import Workbench from '@/components/Workbench'

export default async function WorkbenchPage() {
  const s = await getServerSession(authOptions)
  if (!s?.user) redirect('/login')
  const uid = (s.user as any).id
  const [resumes, jds, applications] = await Promise.all([
    prisma.resume.findMany({
      where: { userId: uid },
      orderBy: { updatedAt: 'desc' },
      include: { modules: true }
    }),
    prisma.jD.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' } }),
    prisma.application.findMany({
      where: { userId: uid },
      orderBy: { createdAt: 'desc' },
      include: { jd: true }
    })
  ])
  return (
    <Workbench
      initialResumes={resumes as any}
      initialJds={jds as any}
      initialApps={applications as any}
      userEmail={(s.user as any).email}
    />
  )
}
