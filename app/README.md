# 求职工作台（Job Workbench）

AI 原生的简历工作台 —— 像 Figma 编辑、像 Cursor 让 AI 改。全栈 SaaS，可直接部署上线。

## 技术栈

- **Next.js 14**（App Router）+ **TypeScript** —— 前端 + API 路由一体
- **Prisma** + **SQLite**（本地）/ **PostgreSQL**（生产）—— 数据持久化
- **NextAuth (Auth.js)** 凭据登录 —— 用户账号与会话
- **OpenAI 兼容 AI 接口** —— 量化 / 匹配 JD / 重写 / 面试备战（DeepSeek / 通义 / OpenAI / 智谱 皆可用）

## 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 准备环境变量
cp .env.example .env
# 编辑 .env：填 NEXTAUTH_SECRET（openssl rand -base64 32）、OPENAI_API_KEY、OPENAI_BASE_URL、OPENAI_MODEL

# 3. 初始化数据库（本地用 SQLite，自动建表）
npx prisma db push

# 4. 启动
npm run dev
# 打开 http://localhost:3000  → 注册账号 → 进入工作台
```

## 环境变量说明

| 变量 | 说明 |
|------|------|
| `DATABASE_URL` | 数据库连接串。本地 `file:./dev.db`；上线可换 Postgres |
| `NEXTAUTH_SECRET` | 会话签名密钥，必须随机长字符串 |
| `NEXTAUTH_URL` | 站点地址，本地 `http://localhost:3000` |
| `OPENAI_API_KEY` | 你的 LLM Key（必填，AI 优化才生效） |
| `OPENAI_BASE_URL` | 兼容接口地址，如 `https://api.deepseek.com` |
| `OPENAI_MODEL` | 模型名，如 `deepseek-chat` |

> 未填 `OPENAI_API_KEY` 时，AI 优化会提示配置，其余功能（编辑 / 拖序 / ATS 校验 / 导出 / JD 匹配 / 投递追踪）均可正常使用。

## 部署（Vercel）

1. 推到 Git 仓库，在 Vercel 导入。
2. 环境变量同上在 Vercel 后台填写。
3. **数据库**：Vercel  Serverless 文件系统不持久，**生产请用 PostgreSQL**（如 Neon）。
   把 `DATABASE_URL` 改为 Postgres 连接串，并在 `prisma/schema.prisma` 把 `provider` 改为 `postgresql`，再 `npx prisma db push`。
4. 构建命令 `npm run build`（已含 `prisma generate`）。

## 功能清单

- 账号体系：注册 / 登录 / 退出，简历云端保存
- 三栏工作台：左资产树（简历版本 / 职位 JD / 投递追踪）· 中画布（主导区）· 右 AI 副驾坞
- 模块系统：8 核心模块全部可选 / 可增删 / 可自定义；手动内联编辑 + 拖拽排序，自动持久化
- AI 内联优化：量化 / 匹配 JD / 重写 → 红绿 Diff → 采纳 / 驳回，记入右侧行动栈可回滚
- ATS 实时校验：禁用项 / 量化提示 / 分段页数（含 1.5 页陷阱 + 学术 / 高管豁免）
- 导出成品简历：PDF（打印视图，版式锁定）+ Word（.doc 可编辑），带严谨校验
- JD 匹配雷达：解析 JD 关键词 vs 简历命中，给出匹配度与缺失项
- 面试备战：基于简历 + JD 生成针对性问题
- 行业模板：互联网 / 金融 / 科研 / B 端产品经理，切换调模块顺序与关键词池

## 目录结构

```
src/
  app/
    api/            # auth / ai / resume / jd / application / match 路由
    login|register|workbench|page
  components/Workbench.tsx   # 三栏客户端主编排
  lib/             # db / auth / ai / ats / templates / types
prisma/schema.prisma        # 数据模型
```
