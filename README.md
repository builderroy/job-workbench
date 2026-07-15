# 求职工作台（Job-Workbench）

![品牌](https://img.shields.io/badge/Builder_Roy-产品养成中-0055FF?style=flat-square&labelColor=1A1A1A)
![语言](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![框架](https://img.shields.io/badge/Next.js_14-000000?style=flat-square)
![状态](https://img.shields.io/badge/状态-代码完整_·_待部署-F7931E?style=flat-square&labelColor=666666)

AI 原生的一站式简历制作 + 求职工作台。

## 仓库结构

```
job-workbench/
├── docs/           # 产品设计文档（GitHub Pages）
│   ├── 产品包总览.html
│   ├── 求职工作台_产品定义书.md
│   ├── 求职工作台_产品定义书.html
│   ├── 审计_交付完整性_2026-07-14.md
│   ├── 功能结构图.html
│   ├── 行业模板对照图.html
│   ├── 端到端旅程图.html
│   └── 低保真线框.html
├── app/            # Next.js 14 全栈应用（Vercel 部署）
│   ├── src/
│   ├── prisma/
│   └── package.json
├── scripts/        # 工具脚本
│   └── md2html.js
├── README.md
├── .gitignore
└── vercel.json
```

## 两种部署方式

### 🔵 Vercel — 全栈 Web App

```bash
cd job-workbench/app
npm install
npx prisma generate
npx prisma db push
npm run build
```

或直接 `vercel` 一行命令部署。需在 Vercel 后台设环境变量：

| 变量 | 说明 |
|---|---|
| `DATABASE_URL` | 生产数据库（PostgreSQL）|
| `NEXTAUTH_SECRET` | JWT 密钥 |
| `NEXTAUTH_URL` | 部署域名 |
| `OPENAI_API_KEY` | OpenAI 兼容 API Key |
| `OPENAI_BASE_URL` | API 端点（可选）|
| `OPENAI_MODEL` | 模型名（可选）|

### 🔴 GitHub Pages — 产品设计文档

打开 GitHub 仓库 → Settings → Pages → 选 `main` 分支 `/docs` 目录 → 保存。  
即可通过 `https://<你的用户名>.github.io/job-workbench/` 访问所有产品文档。

## 技术栈

- **前端/后端**：Next.js 14 (App Router) + TypeScript
- **数据库**：Prisma + SQLite（开发）/ PostgreSQL（生产）
- **认证**：NextAuth v4 (Credentials, JWT)
- **AI**：OpenAI 兼容 REST（自由切换 DeepSeek / OpenRouter / 通义 / Qwen 等）
- **设计体系**：单主色 #2D6AE8 + 辅色 #0E9D8A（符合 ardot style-guide）
