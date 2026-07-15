import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function Home() {
  const s = await getServerSession(authOptions)
  if (s?.user) redirect('/workbench')
  redirect('/login')
}
