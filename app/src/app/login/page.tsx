'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const router = useRouter()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const r = await signIn('credentials', { email, password, redirect: false })
    if (r?.error) setErr('邮箱或密码错误')
    else router.push('/workbench')
  }

  return (
    <div className="auth-wrap">
      <h1>
        登录 <span style={{ color: 'var(--accent)' }}>求职工作台</span>
      </h1>
      <div className="sub">AI 原生的简历工作台</div>
      {err && <div className="err">{err}</div>}
      <form onSubmit={submit}>
        <div className="field">
          <label>邮箱</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </div>
        <div className="field">
          <label>密码</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
        </div>
        <button className="btn primary" style={{ width: '100%' }} type="submit">
          登录
        </button>
      </form>
      <div style={{ marginTop: 14, fontSize: 13, color: 'var(--t3)' }}>
        还没有账号？<a href="/register">注册</a>
      </div>
    </div>
  )
}
