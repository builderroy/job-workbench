export interface AtsIssue {
  level: 'error' | 'tip'
  text: string
}
export interface AtsResult {
  issues: AtsIssue[]
  pages: number
  isAcademic: boolean
}

const FORBIDDEN = [/照片|个人照片|免冠|头像|生活照/i, /references\s*available|objective/i]
const QUANT_MODS = ['工作经历', '项目经验', '个人简介', '专业摘要']

export function isAcademic(modules: { name: string; text: string }[]): boolean {
  return modules.some(
    (m) => /论文|出版物|期刊|发表|publication/i.test(m.name) || /论文|期刊|sci|一作/i.test(m.text)
  )
}

export function validateResume(modules: { name: string; text: string }[], candidate = ''): AtsResult {
  const issues: AtsIssue[] = []
  const clean = (s: string) => (s || '').replace(/\s/g, '')
  const totalChars =
    modules.reduce((s, m) => s + clean(m.text).length, 0) + clean(candidate).length
  const pages = Math.max(1, Math.ceil(totalChars / 1300))
  const academic = isAcademic(modules)

  if (pages > 2) {
    if (academic)
      issues.push({ level: 'tip', text: `学术 CV 篇幅 ${pages} 页，属合理范围，可保留多页。` })
    else
      issues.push({
        level: 'error',
        text: `篇幅约 ${pages} 页，超出「2 页」目标，建议精简或移入附件。`
      })
  }
  if (pages >= 1.3 && pages <= 1.7 && !academic) {
    issues.push({
      level: 'error',
      text: `当前约 ${pages} 页，处于「1.5 页陷阱」——请砍到 1 页或撑满 2 页。`
    })
  }

  modules.forEach((m) => {
    FORBIDDEN.forEach((rx) => {
      if (rx.test(m.text))
        issues.push({
          level: 'error',
          text: `「${m.name}」含 ATS 不友好内容（照片 / Objective 等），建议删除。`
        })
    })
    if (QUANT_MODS.includes(m.name) && !/[0-9%]/.test(m.text)) {
      issues.push({
        level: 'tip',
        text: `「${m.name}」暂无量化的成果数据，建议补充数字（如提升 X% / 缩短 Y 周）。`
      })
    }
  })

  issues.push({
    level: 'tip',
    text: 'ATS 不卡页数，只卡排版：提交单文件、第 2 页页眉留姓名、禁用表格 / 多栏 / 文本框 / 图片。'
  })

  return { issues, pages, isAcademic: academic }
}
