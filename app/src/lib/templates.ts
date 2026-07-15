export interface IndustryTemplate {
  key: string
  name: string
  pageTarget: string
  orders: { type: string; name: string }[]
  keywords: string[]
  note: string
}

export const TEMPLATES: IndustryTemplate[] = [
  {
    key: 'internet',
    name: '互联网',
    pageTarget: '1（早期）｜2（资深）',
    orders: [
      { type: 'self', name: '专业摘要' },
      { type: 'exp', name: '工作经历' },
      { type: 'proj', name: '项目经验' },
      { type: 'skill', name: '技能特长' },
      { type: 'edu', name: '教育背景' },
      { type: 'cert', name: '资质证书' },
      { type: 'award', name: '荣誉奖项' }
    ],
    keywords: ['从 0 到 1', '增长', '闭环', '复盘', 'Owner', '落地'],
    note: '一页优先，突出解决问题与快速落地。'
  },
  {
    key: 'finance',
    name: '金融',
    pageTarget: '1–2',
    orders: [
      { type: 'self', name: '专业摘要' },
      { type: 'edu', name: '教育背景' },
      { type: 'exp', name: '工作经历' },
      { type: 'cert', name: '资质证书' },
      { type: 'proj', name: '项目经验' },
      { type: 'skill', name: '技能特长' },
      { type: 'award', name: '荣誉奖项' }
    ],
    keywords: ['CFA', 'CPA', '风控', '合规', '净值', '回撤'],
    note: '证书（CFA / CPA / FRM）权重高，前置。'
  },
  {
    key: 'academic',
    name: '科研',
    pageTarget: 'CV 不限页数',
    orders: [
      { type: 'self', name: '专业摘要' },
      { type: 'edu', name: '教育背景' },
      { type: 'proj', name: '论文 / 出版物' },
      { type: 'proj', name: '项目经验' },
      { type: 'skill', name: '技能特长' },
      { type: 'award', name: '荣誉奖项' },
      { type: 'cert', name: '资质证书' }
    ],
    keywords: ['SCI', '一作', '影响因子', '基金', '审稿'],
    note: '论文 / 出版物为条件模块，可多页。'
  },
  {
    key: 'bend',
    name: 'B 端产品经理',
    pageTarget: '1（早期）｜2（资深 / 管理）',
    orders: [
      { type: 'self', name: '专业摘要' },
      { type: 'exp', name: '工作经历' },
      { type: 'proj', name: '项目经验' },
      { type: 'cert', name: '资质证书' },
      { type: 'skill', name: '技能特长' },
      { type: 'edu', name: '教育背景' },
      { type: 'award', name: '荣誉奖项' }
    ],
    keywords: ['价值链定位', '业务建模', '多利益方', '核心流程', '需求优先级', '中台'],
    note: '慎用「中台 / 赋能」空词，价值必转可量化业务收益。'
  }
]

export const PRESET_MODULES = ['论文发表', '语言', '活动与志愿', '开源贡献']

function defaultText(type: string, template: string): string {
  switch (type) {
    case 'self':
      return template === 'bend'
        ? 'B 端产品经理 · 5 年经验 · 数据平台方向。擅长以价值链定位锁定高价值环节、用业务建模把复杂业务转化为可复用产品能力。'
        : '资深产品经理，擅长从 0 到 1 搭建产品、以数据驱动增长。'
    case 'exp':
      return '公司 · 职位（2021-至今）\n负责核心业务方向，带团队对接多业务方，主导关键需求落地。'
    case 'proj':
      return '项目名称（2022）\n主导产品从 0 到 1 建设，交付周期缩短 40%、跨团队协同效率提升 25%。'
    case 'edu':
      return '某大学 · 专业 · 本科（2015-2019）'
    case 'skill':
      return template === 'bend'
        ? '业务理解：价值链定位 / 业务调研 / 多利益方管理\n建模设计：业务数据建模 / 核心流程梳理\n需求管理：十三要素五步法 / 需求优先级'
        : '产品：需求分析 / 原型设计 / 数据驱动\n工具：Axure / Figma / SQL / Jira'
    case 'award':
      return '2023 年度优秀产品经理；最佳跨团队协作奖。'
    case 'cert':
      return 'PMP 项目管理专业人士（PMI，2023）；NPDP 产品经理国际资格（2022）。'
    case 'about':
      return '5 年产品经验，深耕数据平台方向，服务 10+ 业务方。'
    default:
      return ''
  }
}

export function buildDefaultModules(templateKey: string): {
  type: string
  name: string
  text: string
  order: number
  ats: number
}[] {
  const tpl = TEMPLATES.find((t) => t.key === templateKey) || TEMPLATES[0]
  return tpl.orders.map((o, i) => ({
    type: o.type,
    name: o.name,
    text: defaultText(o.type, templateKey),
    order: i,
    ats: 80 + (i % 3) * 5
  }))
}
