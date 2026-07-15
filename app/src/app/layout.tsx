import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '求职工作台',
  description: 'AI 原生的简历工作台'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
