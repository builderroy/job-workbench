'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const router = useRouter()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const r = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    })
    if (r.status === 409) {
      setErr('该邮箱已注册')
      return
    }
    if (!r.ok) {
      setErr('注册失败，请重试')
      return
    }
    await signIn('credentials', { email, password, redirect: false })
    router.push('/workbench')
  }

  return (
    <div className="auth-wrap">
      <h1>
        注册 <span style={{ color: 'var(--accent)' }}>求职工作台</span>
      </h1>
      <div className="sub">创建你的账号，简历云端保存</div>
      {err && <div className="err">{err}</div>}
      <form onSubmit={submit}>
        <div className="field">
          <label>姓名（可选）</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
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
            minLength={6}
          />
        </div>
        <button className="btn primary" style={{ width: '100%' }} type="submit">
          注册并进入
        </button>
      </form>
      <div style={{ marginTop: 14, fontSize: 13, color: 'var(--t3)' }}>
        已有账号？<a href="/login">登录</a>
      </div>
    </div>
  )
}
