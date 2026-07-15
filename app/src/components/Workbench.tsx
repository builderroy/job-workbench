'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { signOut } from 'next-auth/react'
import { validateResume } from '@/lib/ats'
import { TEMPLATES, PRESET_MODULES } from '@/lib/templates'

type Module = {
  id?: string
  type: string
  name: string
  text: string
  order: number
  ats?: number
  isCustom?: boolean
}
type ResumeT = { id: string; title: string; template: string; version: number; modules: Module[] }
type JDT = { id: string; title: string; company?: string; content: string }

const TYPE_LABEL: Record<string, string> = {
  quantify: '量化润色',
  jd: '匹配 JD',
  rewrite: '重写表达'
}

export default function Workbench({
  initialResumes,
  initialJds,
  initialApps,
  userEmail
}: {
  initialResumes: ResumeT[]
  initialJds: JDT[]
  initialApps: any[]
  userEmail: string
}) {
  const [resumes, setResumes] = useState<ResumeT[]>(initialResumes)
  const [jds, setJds] = useState<JDT[]>(initialJds)
  const [apps, setApps] = useState<any[]>(initialApps)
  const [activeId, setActiveId] = useState<string | null>(initialResumes[0]?.id ?? null)
  const [activeJdId, setActiveJdId] = useState<string | null>(initialJds[0]?.id ?? null)
  const [selMod, setSelMod] = useState<string | null>(null)
  const [diffs, setDiffs] = useState<Record<string, { old: string; new: string; type: string }>>({})
  const [chat, setChat] = useState<{ role: 'me' | 'ai'; text: string }[]>([
    {
      role: 'ai',
      text: '你好，我是你的简历 AI 副驾。点选左侧模块即可内联优化，右侧可看 JD 匹配与行动栈。'
    }
  ])
  const [actions, setActions] = useState<{ id: number; mod: string; type: string; status: string }[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [match, setMatch] = useState<{ score: number; matched: string[]; missing: string[] } | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newTpl, setNewTpl] = useState('internet')
  const [interview, setInterview] = useState<string>('')
  const actionSeq = useRef(1)
  const saveTimer = useRef<any>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ id: string; pos: 'before' | 'after' } | null>(null)
  const [rightOpen, setRightOpen] = useState(true)

  // 记住右栏折叠偏好（像 IDE 一样持久化）
  useEffect(() => {
    const v = localStorage.getItem('jw-right-open')
    if (v !== null) setRightOpen(v === '1')
  }, [])
  useEffect(() => {
    localStorage.setItem('jw-right-open', rightOpen ? '1' : '0')
  }, [rightOpen])

  const active = resumes.find((r) => r.id === activeId) || null
  const ats = useMemo(() => (active ? validateResume(active.modules, active.title) : null), [active])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 4000)
  }

  function persist() {
    const r = resumes.find((x) => x.id === activeId)
    if (!r) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      await fetch(`/api/resume/${r.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: r.title,
          template: r.template,
          modules: r.modules.map((m) => ({
            type: m.type,
            name: m.name,
            text: m.text,
            order: m.order,
            ats: m.ats,
            isCustom: m.isCustom
          }))
        })
      })
    }, 600)
  }

  function updateText(id: string, text: string) {
    setResumes((rs) =>
      rs.map((r) =>
        r.id === activeId
          ? { ...r, modules: r.modules.map((m) => (m.id === id ? { ...m, text } : m)) }
          : r
      )
    )
    persist()
  }

  function addModule(name: string, custom = false) {
    if (!active) return
    const mod: Module = {
      type: custom ? 'custom' : name,
      name,
      text: custom ? '在此填写自定义模块内容…' : '',
      order: active.modules.length,
      ats: 80,
      isCustom: custom
    }
    setResumes((rs) =>
      rs.map((r) => (r.id === activeId ? { ...r, modules: [...r.modules, mod] } : r))
    )
    setShowAdd(false)
    persist()
  }

  function deleteModule(id: string) {
    setResumes((rs) =>
      rs.map((r) =>
        r.id === activeId ? { ...r, modules: r.modules.filter((m) => m.id !== id) } : r
      )
    )
    persist()
  }

  function onDrop() {
    if (!dragId || !dropTarget || !active) return
    const mods = [...active.modules]
    const from = mods.findIndex((m) => m.id === dragId)
    if (from < 0) return
    const [m] = mods.splice(from, 1)
    let to = mods.findIndex((x) => x.id === dropTarget.id)
    if (dropTarget.pos === 'after') to += 1
    mods.splice(to, 0, m)
    const reordered = mods.map((x, i) => ({ ...x, order: i }))
    setResumes((rs) => rs.map((r) => (r.id === activeId ? { ...r, modules: reordered } : r)))
    setDragId(null)
    setDropTarget(null)
    persist()
  }

  async function aiOptimize(id: string, type: string) {
    const m = active!.modules.find((x) => x.id === id)
    if (!m) return
    const jd = jds.find((j) => j.id === activeJdId)
    setBusy(true)
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, text: m.text, jd: jd?.content || '' })
      })
      const data = await res.json()
      if (data.error) {
        showToast(data.error)
        return
      }
      setDiffs((d) => ({ ...d, [id]: { old: m.text, new: data.result, type } }))
    } catch {
      showToast('AI 调用失败，请检查网络或 Key 配置')
    } finally {
      setBusy(false)
    }
  }

  function adopt(id: string) {
    const d = diffs[id]
    if (!d || !active) return
    updateText(id, d.new)
    const mod = active.modules.find((m) => m.id === id)
    if (mod)
      setActions((a) => [
        { id: actionSeq.current++, mod: mod.name, type: d.type, status: 'ok' },
        ...a
      ])
    setDiffs((d) => {
      const n = { ...d }
      delete n[id]
      return n
    })
  }

  function reject(id: string) {
    const d = diffs[id]
    const mod = active?.modules.find((m) => m.id === id)
    if (mod && d)
      setActions((a) => [
        { id: actionSeq.current++, mod: mod.name, type: d.type, status: 'no' },
        ...a
      ])
    setDiffs((d) => {
      const n = { ...d }
      delete n[id]
      return n
    })
  }

  async function createResume() {
    const res = await fetch('/api/resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle || '未命名简历', template: newTpl })
    })
    const data = await res.json()
    setResumes((rs) => [data.resume, ...rs])
    setActiveId(data.resume.id)
    setShowNew(false)
    setNewTitle('')
  }

  async function removeResume(id: string) {
    await fetch(`/api/resume/${id}`, { method: 'DELETE' })
    setResumes((rs) => rs.filter((r) => r.id !== id))
    if (activeId === id) setActiveId(null)
  }

  async function runMatch() {
    if (!active) return
    const resumeText = active.modules.map((m) => `${m.name}\n${m.text}`).join('\n')
    const jd = jds.find((j) => j.id === activeJdId)
    if (!jd) {
      showToast('请先在左侧选择一个职位 JD')
      return
    }
    const res = await fetch('/api/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText, jdContent: jd.content })
    })
    const data = await res.json()
    setMatch({ score: data.score, matched: data.matched, missing: data.missing })
  }

  async function genInterview() {
    if (!active) return
    const resumeText = active.modules.map((m) => `${m.name}\n${m.text}`).join('\n')
    const jd = jds.find((j) => j.id === activeJdId)
    setBusy(true)
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'interview', text: resumeText, jd: jd?.content || '' })
      })
      const data = await res.json()
      setInterview(data.result || '生成失败')
    } catch {
      showToast('面试问题生成失败')
    } finally {
      setBusy(false)
    }
  }

  function switchTemplate(key: string) {
    if (!active) return
    setResumes((rs) =>
      rs.map((r) => (r.id === activeId ? { ...r, template: key } : r))
    )
    persist()
  }

  function exportResume(format: 'pdf' | 'word') {
    if (!active) return
    const tpl = TEMPLATES.find((t) => t.key === active.template) || TEMPLATES[0]
    const lines = [`${active.title}`, '—'.repeat(20), userEmail]
    active.modules.forEach((m) => {
      lines.push('', `## ${m.name}`)
      m.text
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => lines.push(t))
    })
    const content = lines.join('\n')
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${active.title}</title>
<style>@page{size:A4;margin:18mm}body{font-family:'Noto Sans SC',sans-serif;color:#1a2233;line-height:1.7;max-width:800px;margin:24px auto;padding:0 16px}
h1{font-size:22px;margin:0} .contact{color:#44506a;font-size:13px;margin:2px 0 10px;border-bottom:2px solid #2d6ae8;padding-bottom:8px}
h2{font-size:15px;color:#2d6ae8;margin:14px 0 4px} p{margin:2px 0;white-space:pre-wrap}</style></head>
<body><h1>${active.title}</h1><div class="contact">${userEmail} · 模板：${tpl.name}</div>
${active.modules.map((m) => `<h2>${m.name}</h2>` + m.text.split('\n').map((t) => `<p>${t.replace(/</g, '&lt;')}</p>`).join('')).join('')}
<div style="margin-top:18px;color:#8a93a6;font-size:12px">由「求职工作台」导出 · ATS 安全单栏版式</div></body></html>`

    if (format === 'pdf') {
      const w = window.open('', '_blank')
      if (w) {
        w.document.write(html)
        w.document.close()
        w.focus()
        setTimeout(() => w.print(), 300)
      }
    } else {
      const blob = new Blob(['﻿', html], { type: 'application/msword' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${active.title}.doc`
      a.click()
      URL.revokeObjectURL(url)
    }
    if (ats) {
      const errs = ats.issues.filter((i) => i.level === 'error')
      showToast(
        errs.length
          ? `已导出 ${format.toUpperCase()}（严谨校验 ${errs.length} 项待优化，仍可先投递）`
          : `已导出 ${format.toUpperCase()} ✅ 严谨校验通过（约 ${ats.pages} 页）`
      )
    }
  }

  return (
    <div>
      <div className="topbar">
        <div className="brand">
          求职<span>工作台</span>
        </div>
        <div className="right">
          <span className="who">{userEmail}</span>
          <button className="btn sm" onClick={() => signOut({ callbackUrl: '/login' })}>
            退出
          </button>
        </div>
      </div>

      <div className={'shell' + (rightOpen ? '' : ' right-collapsed')}>
        {/* 左：资产树 */}
        <div className="col left">
          <div className="tree-h">简历版本</div>
          {resumes.map((r) => (
            <div
              key={r.id}
              className={'node' + (r.id === activeId ? ' sel' : '')}
              onClick={() => setActiveId(r.id)}
            >
              <span className="caret open">▸</span>
              {r.title}
              <span
                className="del"
                style={{ marginLeft: 'auto' }}
                onClick={(e) => {
                  e.stopPropagation()
                  removeResume(r.id)
                }}
              >
                删
              </span>
            </div>
          ))}
          <div className="node" onClick={() => setShowNew((v) => !v)} style={{ color: 'var(--accent)' }}>
            ＋ 新建简历
          </div>
          {showNew && (
            <div style={{ padding: '8px 16px' }}>
              <input
                className="inp"
                placeholder="简历标题"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <select
                className="inp"
                value={newTpl}
                onChange={(e) => setNewTpl(e.target.value)}
                style={{ marginBottom: 8 }}
              >
                {TEMPLATES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.name}（{t.pageTarget}）
                  </option>
                ))}
              </select>
              <button className="btn primary sm" onClick={createResume}>
                创建
              </button>
            </div>
          )}

          <div className="tree-h">职位 JD</div>
          {jds.length === 0 && (
            <div style={{ padding: '4px 16px', color: 'var(--t3)', fontSize: 13 }}>暂无，右下角添加</div>
          )}
          {jds.map((j) => (
            <div
              key={j.id}
              className={'node' + (j.id === activeJdId ? ' sel' : '')}
              onClick={() => setActiveJdId(j.id)}
            >
              <span className="caret open">▸</span>
              {j.title}
            </div>
          ))}

          <div className="tree-h">投递追踪（{apps.length}）</div>
          {apps.map((a: any) => (
            <div key={a.id} className="node">
              <span className="caret open">▸</span>
              {a.company || a.position || '投递'}
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--t3)' }}>
                {a.status}
              </span>
            </div>
          ))}
        </div>

        {/* 中：画布 */}
        <div className="col center">
          <div className="canvas-head">
            <div>
              <div className="t">{active ? active.title : '未选择简历'}</div>
              <div className="sub">
                {active
                  ? `模板：${TEMPLATES.find((t) => t.key === active.template)?.name} · ATS 安全 · 约 ${
                      ats?.pages || 1
                    } 页`
                  : '先在左侧选择或新建一份简历'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {active && (
                <select
                  className="inp"
                  style={{ width: 130 }}
                  value={active.template}
                  onChange={(e) => switchTemplate(e.target.value)}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
              <button className="btn sm" onClick={() => exportResume('pdf')}>
                导出 PDF
              </button>
              <button className="btn sm" onClick={() => exportResume('word')}>
                导出 Word
              </button>
            </div>
          </div>

          <div className="canvas-body">
            {!active && (
              <div style={{ color: 'var(--t3)', textAlign: 'center', padding: 40 }}>
                左侧新建或选择一份简历开始编辑
              </div>
            )}
            {active?.modules.map((m) => (
              <div
                key={m.id}
                className={
                  'mod' +
                  (m.id === selMod ? ' sel' : '') +
                  (dragId === m.id ? ' dragging' : '') +
                  (dropTarget?.id === m.id ? ' ' + (dropTarget?.pos === 'before' ? 'drop-before' : 'drop-after') : '')
                }
                draggable
                onDragStart={() => setDragId(m.id || null)}
                onDragEnd={() => {
                  setDragId(null)
                  setDropTarget(null)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                  setDropTarget({ id: m.id!, pos })
                }}
                onDrop={onDrop}
                onClick={() => setSelMod(m.id || null)}
              >
                <div className="mh">
                  <span className="grip" title="拖动排序">
                    ⠿
                  </span>
                  <span className="dot" />
                  <span className="nm">{m.name}</span>
                  <span className="right">
                    <span className="ats">ATS {m.ats ?? 80}</span>
                    <span
                      className="del"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteModule(m.id!)
                      }}
                    >
                      删除
                    </span>
                  </span>
                </div>
                {diffs[m.id!] ? (
                  <div className="diff" style={{ padding: '0 14px 12px' }}>
                    <div className="old">{diffs[m.id!].old}</div>
                    <div className="new">{diffs[m.id!].new}</div>
                    <div className="acts">
                      <button className="btn sm primary" onClick={(e) => { e.stopPropagation(); adopt(m.id!) }}>
                        采纳
                      </button>
                      <button className="btn sm ghost" onClick={(e) => { e.stopPropagation(); reject(m.id!) }}>
                        驳回
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="body"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => updateText(m.id!, e.currentTarget.textContent || '')}
                  >
                    {m.text}
                  </div>
                )}
                <div className="airow">
                  <button className="btn sm" disabled={busy} onClick={(e) => { e.stopPropagation(); aiOptimize(m.id!, 'quantify') }}>
                    {busy ? <span className="spinner" /> : null}量化
                  </button>
                  <button className="btn sm" onClick={(e) => { e.stopPropagation(); aiOptimize(m.id!, 'jd') }}>
                    匹配JD
                  </button>
                  <button className="btn sm" onClick={(e) => { e.stopPropagation(); aiOptimize(m.id!, 'rewrite') }}>
                    重写
                  </button>
                </div>
              </div>
            ))}

            {active && (
              <div className="add-mod" onClick={() => setShowAdd((v) => !v)}>
                ＋ 添加模块
              </div>
            )}
            {active && showAdd && (
              <div className="add-panel">
                {PRESET_MODULES.map((p) => (
                  <button key={p} className="chip-btn" onClick={() => addModule(p)}>
                    {p}
                  </button>
                ))}
                <input
                  className="inp"
                  placeholder="自定义模块名"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.target as HTMLInputElement).value)
                      addModule((e.target as HTMLInputElement).value, true)
                  }}
                />
                <button
                  className="btn sm primary"
                  onClick={() => {
                    const v = (document.querySelector('.add-panel input') as HTMLInputElement)?.value
                    if (v) addModule(v, true)
                  }}
                >
                  添加自定义
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 右：AI 坞（可折叠） */}
        <div className={'col right' + (rightOpen ? '' : ' collapsed')}>
          {!rightOpen ? (
            <div className="rail" onClick={() => setRightOpen(true)} title="展开 AI 副驾">
              <button
                className="rail-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  setRightOpen(true)
                }}
                title="展开 AI 副驾"
                aria-label="展开 AI 副驾"
              >
                «
              </button>
              <svg className="rail-ic" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z"
                  fill="var(--accent)"
                />
                <circle cx="18" cy="17" r="2" fill="var(--teal)" />
              </svg>
              <div className="rail-label">AI 副驾</div>
              {ats && ats.issues.some((i) => i.level === 'error') && <span className="rail-badge" />}
            </div>
          ) : (
            <>
              <div className="dock-h dock-head-row">
                <span>AI 副驾</span>
                <button
                  className="rail-btn"
                  onClick={() => setRightOpen(false)}
                  title="收起面板"
                  aria-label="收起面板"
                >
                  »
                </button>
              </div>
              <div className="chat">
            {chat.map((c, i) => (
              <div key={i} className={'msg ' + c.role}>
                <div className="bubble">{c.text}</div>
              </div>
            ))}
            {busy && (
              <div className="msg ai">
                <div className="bubble">
                  <span className="spinner" />
                  AI 正在思考…
                </div>
              </div>
            )}
          </div>

          <div style={{ padding: '0 16px' }}>
            <button
              className="btn sm"
              style={{ width: '100%' }}
              onClick={() => {
                if (!activeJdId) {
                  showToast('请先在左侧选择职位 JD')
                  return
                }
                runMatch()
              }}
            >
              匹配 JD 雷达
            </button>
            {match && (
              <div style={{ marginTop: 10, fontSize: 13 }}>
                <div className="radar-row">
                  <span style={{ width: 64 }}>匹配度</span>
                  <span className="radar-bar">
                    <i style={{ width: match.score + '%' }} />
                  </span>
                  <b>{match.score}%</b>
                </div>
                <div style={{ color: 'var(--green)', fontSize: 12 }}>
                  命中：{match.matched.slice(0, 12).join('、') || '无'}
                </div>
                <div style={{ color: 'var(--red)', fontSize: 12, marginTop: 4 }}>
                  缺失：{match.missing.slice(0, 12).join('、') || '无'}
                </div>
              </div>
            )}
            <button className="btn sm" style={{ width: '100%', marginTop: 8 }} onClick={genInterview} disabled={busy}>
              生成面试备战
            </button>
            {interview && (
              <div
                className="bubble"
                style={{ marginTop: 8, whiteSpace: 'pre-wrap', maxWidth: '100%' }}
              >
                {interview}
              </div>
            )}
          </div>

          <div className="dock-h" style={{ marginTop: 14 }}>
            行动栈
          </div>
          <div className="stack">
            {actions.length === 0 && (
              <div style={{ color: 'var(--t3)', fontSize: 12.5 }}>暂无 AI 改动</div>
            )}
            {actions.map((a) => (
              <div key={a.id} className="act">
                {a.mod} · {TYPE_LABEL[a.type] || a.type}
                <span className={'st ' + (a.status === 'ok' ? 'ok' : 'no')}>
                  {a.status === 'ok' ? '已采纳' : '已驳回'}
                </span>
              </div>
            ))}
          </div>

          <div className="dock-h" style={{ marginTop: 14 }}>
            严谨校验
          </div>
          <div className="stack">
            {ats?.issues.map((i, idx) => (
              <div
                key={idx}
                className="act"
                style={{ borderLeft: `3px solid ${i.level === 'error' ? 'var(--red)' : 'var(--accent)'}` }}
              >
                {i.text}
              </div>
            ))}
          </div>

          <div style={{ padding: 16 }}>
            <div className="field" style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12 }}>新建职位 JD</label>
              <input
                className="inp"
                id="jdTitle"
                placeholder="JD 标题"
                style={{ marginBottom: 6 }}
              />
              <textarea className="inp" id="jdContent" placeholder="粘贴 JD 全文…" rows={3} />
              <button
                className="btn sm primary"
                style={{ marginTop: 6 }}
                onClick={async () => {
                  const title = (document.getElementById('jdTitle') as HTMLInputElement).value
                  const content = (document.getElementById('jdContent') as HTMLTextAreaElement).value
                  const res = await fetch('/api/jd', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title: title || '未命名 JD', content })
                  })
                  const d = await res.json()
                  setJds((js) => [d.jd, ...js])
                }}
              >
                保存 JD
              </button>
            </div>
            <div className="field">
              <label style={{ fontSize: 12 }}>记录一次投递</label>
              <input className="inp" id="appCompany" placeholder="公司" style={{ marginBottom: 6 }} />
              <input className="inp" id="appPos" placeholder="职位" style={{ marginBottom: 6 }} />
              <button
                className="btn sm"
                onClick={async () => {
                  const company = (document.getElementById('appCompany') as HTMLInputElement).value
                  const position = (document.getElementById('appPos') as HTMLInputElement).value
                  const res = await fetch('/api/application', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ company, position, jdId: activeJdId })
                  })
                  const d = await res.json()
                  setApps((a) => [d.application, ...a])
                }}
              >
                添加投递
              </button>
            </div>
          </div>
            </>
          )}
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
