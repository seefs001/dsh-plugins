import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export type CategoryId = 'models' | 'sessions' | 'conversation' | 'tools'
export type Surface = 'Host' | 'Web' | 'Host + Web'

export const categories: { id: CategoryId, title: string, description: string }[] = [
  { id: 'models', title: '模型与审查', description: '选模型、切换服务档位、带推理强度、管理角色和定制自动审查模型。' },
  { id: 'sessions', title: '会话与工作区', description: '自定义分组、工作区清理、切分支、看 Git 改动、GitHub 面板与防休眠。' },
  { id: 'conversation', title: '对话阅读', description: '图表预览、实时交互界面、作品、侧聊、引用跳转、工具快捷操作、回复解释、消息编辑与 ACP 集成。' },
  { id: 'tools', title: '工具与集成', description: '搜索与画图工具、话术与技能速查、Pi 预设、配置备份及外部服务集成。' },
]

interface Entry {
  slug: string
  category: CategoryId
  surface: Surface
  summary: string
  requires?: string[]
}

const entries: Entry[] = [
  { slug: 'model-favorites', category: 'models', surface: 'Host + Web', summary: '在模型列表中加星收藏常用模型，顶部置顶收藏分组并支持模型菜单一键切换与排序。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'model-reference', category: 'models', surface: 'Host + Web', summary: '输入 # 插入模型标签，携带该模型上次的推理强度和快速模式。' },
  { slug: 'service-tier', category: 'models', surface: 'Host + Web', summary: '为 OpenAI Responses 请求切换快速（priority）或超快（ultrafast）档位。', requires: ['openai-responses provider'] },
  { slug: 'subagent-model', category: 'models', surface: 'Web', summary: '在子代理输入框右下角显示其使用的模型和推理强度。' },
  { slug: 'auto-review-model', category: 'models', surface: 'Host + Web', summary: '为 Auto review 单独指定模型和提示词，并查看当前会话的审查日志。', requires: ['@deepseek-ai/dsh-experimental-auto-review', '@deepseek-ai/dsh-storage-domain'] },
  { slug: 'roles', category: 'models', surface: 'Host + Web', summary: '在侧栏管理带系统提示词与专属技能的角色，按会话切换或通过 # 快捷引用。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'recent-sessions', category: 'sessions', surface: 'Web', summary: '将 @ 菜单中的会话按最近活动时间倒序排列。' },
  { slug: 'session-groups', category: 'sessions', surface: 'Host + Web', summary: '管理会话分组和组内置顶，通过 Host 跨浏览器同步。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'task-board', category: 'sessions', surface: 'Host + Web', summary: '借鉴 Orbit 设计的本地优先看板与列表任务台，支持自定义阶段与标签、子任务、富文本图片附件、对话双向绑定、DSH-FS 文件同步与上下文指针注入。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'chief-of-staff', category: 'sessions', surface: 'Host + Web', summary: '对话优先的全局任务总控（/chief-of-staff），在对话右侧提供实时态势雷达、双轨派发、换班在途交接、宿主机防失控护栏、工作台 Wiki 整理与自动复盘队列。', requires: ['dsh-task-board（可选联动）', 'dsh-artifacts（决策送审）'] },
  { slug: 'compute', category: 'sessions', surface: 'Host + Web', summary: '沿用本机模型在远端开发，管理交互终端和可续聊的后台 DSH。', requires: ['ComputeSDK 或 Agent37 凭据', '远端模型配置（agent 模式）', '执行主机服务（可选）'] },
  { slug: 'workspace-manager', category: 'sessions', surface: 'Host + Web', summary: '检查已保存的工作区目录，并提供一步式闲置清理框（失效工作区、遗留后台任务与干净旧 worktree）。' },
  { slug: 'open-in-default', category: 'sessions', surface: 'Web', summary: '在会话顶栏提供记忆默认编辑器的双半区按钮，点击主按钮直接打开目录，下拉箭头仅切换默认项。', requires: ['@deepseek-ai/dsh-host-open-in-app'] },
  { slug: 'branch-switcher', category: 'sessions', surface: 'Host + Web', summary: '在新会话发送第一条消息前直接切换已有本地 Git 分支。', requires: ['Change requests & worktrees'] },
  { slug: 'git-changes', category: 'sessions', surface: 'Host + Web', summary: '在输入框下方显示当前分支和未提交改动统计，点击打开右侧 diff，并支持一键生成提交信息提交推送。', requires: ['Change requests & worktrees'] },
  { slug: 'github-panel', category: 'sessions', surface: 'Host + Web', summary: '会话关联 GitHub 仓库或提及链接时，在右侧会话面板展示概览、PR、Issue 与发布，点击直接新标签打开 GitHub。', requires: ['已登录的 GitHub CLI (gh)'] },
  { slug: 'keep-awake', category: 'sessions', surface: 'Host', summary: 'DSH Host 运行期间阻止 macOS 闲置休眠。', requires: ['macOS'] },
  { slug: 'diagram-preview', category: 'conversation', surface: 'Web', summary: '在对话中渲染 Mermaid、Graphviz、ECharts 和 SVG 图表，支持放大、导出 PNG/SVG 与切回源码。' },
  { slug: 'live-ui', category: 'conversation', surface: 'Host + Web', summary: '在对话中流式渲染 live-ui 交互代码块（滑块、分步器、计算器、交互 SVG、筛选表格与实时 Diff），由独立 MoeJS（v0.2.0-alpha.5）纯 Go 沙箱执行并附带写作 Skill。' },
  { slug: 'patch-preview', category: 'conversation', surface: 'Web', summary: '在右侧文档预览栏以多文件代码审查视图渲染 .patch 和 .diff 文件，支持行内/并排切换、语法高亮、文件过滤与大补丁渐进渲染，并提供跨插件 PatchViewer 懒加载桥接。' },
  { slug: 'artifacts', category: 'conversation', surface: 'Host + Web', summary: '用叠作 Foldwork 在对话中交付文档、画布和微应用，回看交付版本或连接项目数据。', requires: ['Foldwork 服务'] },
  { slug: 'side-chat', category: 'conversation', surface: 'Host + Web', summary: '复用主会话前缀缓存的临时插问 /btw，自动导出只读 DSH-FS 归档并支持一键引用回主聊草稿。' },
  { slug: 'quote-jump', category: 'conversation', surface: 'Web', summary: '把用户消息中的引用渲染为可点击块，点击跳回原文并高亮。' },
  { slug: 'session-jump', category: 'conversation', surface: 'Web', summary: '点击消息或输入框中的 @会话 标签，选择在右侧栏、浮窗或主窗口打开对应会话，支持记住默认方式。' },
  { slug: 'annotations', category: 'conversation', surface: 'Host + Web', summary: '给 Git 改动、AI 回复和自己的消息做标注，在输入框上方托盘管理并在下一轮通过 agent/pre-step 自动隐式注入上下文。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'tool-lens', category: 'conversation', surface: 'Web', summary: '在工具调用行直接打开技能文件、完整输出、搜索命中文件和子代理会话。' },
  { slug: 'subagent-peek', category: 'conversation', surface: 'Web', summary: '在主会话顶栏显示子代理计数胶囊与实时状态，点击弹出派生树速览并一键跳转或侧栏打开。' },
  { slug: 'message-actions', category: 'conversation', surface: 'Host + Web', summary: '在回复旁点 Wait, what?，用独立模型调用解释回复内容。', requires: ['@deepseek-ai/dsh-storage-domain', '已配置的模型 provider'] },
  { slug: 'message-edit', category: 'conversation', surface: 'Host + Web', summary: '悬停自己的消息即可就地改写或分叉重发。' },
  { slug: 'ai-mascot', category: 'conversation', surface: 'Web', summary: '右下角可拖拽的 GPT / Claude 小伙伴，跟随当前对话状态活动。', requires: ['可访问外部素材站点'] },
  { slug: 'acp-workbench', category: 'conversation', surface: 'Host + Web', summary: '在 DSH 会话中直接运行 Grok Build、Antigravity、Claude Code 等本机 ACP CLI，或委派可续聊子代理。', requires: ['已安装并登录的本机 ACP CLI'] },
  { slug: 'mobile-boost', category: 'conversation', surface: 'Web', summary: '在窄屏与触屏设备上用离屏跳过、模糊降级与抽屉过渡止损，缓解切页和点击输入框卡顿。' },
  { slug: 'prompt-optimizer', category: 'tools', surface: 'Host + Web', summary: '在输入框右侧一键优化草稿或选中片段，支持动态读取 /poteto-help、/sharpen 等本机 Skill，发送前流式审阅与 Diff 对比。', requires: ['已配置的模型 provider'] },
  { slug: 'prompt-shortcut', category: 'tools', surface: 'Host + Web', summary: '在 DSH Host 跨浏览器收藏常用话术，支持导入导出与 /snippets，搜索后插入输入框光标处。' },
  { slug: 'cheat-sheet', category: 'tools', surface: 'Host + Web', summary: '输入框常驻技能芯片条、双语增强 / 菜单、工作流配方与草稿建议、本会话技能实时观测及 SKILL.md 资产管理。', requires: ['@deepseek-ai/dsh-storage-domain'] },
  { slug: 'web-access', category: 'tools', surface: 'Host + Web', summary: '提供 grok_search 和 openai_search，复用已有 Responses provider 的托管搜索。', requires: ['支持托管搜索的 Responses provider'] },
  { slug: 'image-gen', category: 'tools', surface: 'Host + Web', summary: '提供 openai_image 和 grok_image，复用已有 Responses provider 生成并保存图片。', requires: ['支持托管 image_generation 的 Responses provider'] },
  { slug: 'pi-tools', category: 'tools', surface: 'Host + Web', summary: '独立的 pi 预设：Pi 原版工具、MoeJS codemode、DSH-FS 写前校验与沙箱可写根授权、会话工具选择器与 MCP 刷新。', requires: ['rg 与 fd'] },
  { slug: 'pi-mcp', category: 'tools', surface: 'Host + Web', summary: '共享 Pi 的 ~/.pi/agent/mcp.json 到 DSH，修改自动热同步并支持在设置页开关服务器。', requires: ['@deepseek-ai/dsh-mcp-manager'] },
  { slug: 'paseo-hub', category: 'tools', surface: 'Host + Web', summary: '把 DSH Host 注册为 Paseo Hub daemon 运行触发，通过本地 GitOps 副本与审批门控 paseo_sync 管理触发与配置。', requires: ['支持 dsh provider 的 Paseo Hub', '@deepseek-ai/dsh-permission-presets', '@deepseek-ai/dsh-storage-domain'] },
  { slug: 'herdr', category: 'tools', surface: 'Host + Web', summary: '在 DSH Web 里管理 herdr-core 持久化终端、OSC 7501 状态树和跨机 SSH，支持右侧栏停靠与 Peek 浮窗。', requires: ['本机已安装并运行 herdr-core (hc)'] },
  { slug: 'bark-notify', category: 'tools', surface: 'Host + Web', summary: '智能体提问、提交计划或请求工具审批时通过 Bark 推送到手机，并记录脱敏推送审计日志。', requires: ['Bark 服务或 Device Key'] },
  { slug: 'event-router', category: 'tools', surface: 'Host + Web', summary: '统一归并插件事件、四级降噪与三态急停熔断，支持出站 Webhook 投递与面向外部助手的粗粒度总控门面工具。' },
  { slug: 'config-backup', category: 'tools', surface: 'Host + Web', summary: '导出 Host 与插件中对话无关的配置和数据为单文件，并在侧栏页面通过差异预览仅还原已装插件。' },
]

export interface PluginInfo extends Entry {
  name: string
  title: string
  enTitle: string
  description: string
  hasClient: boolean
  href: string
  github: string
  install: string
}

const packagesDir = join(process.cwd(), '..', '..', 'packages')

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

interface Manifest {
  name: string
  dsh?: { client?: unknown }
}

interface LocaleMeta { meta: { title: string, description: string } }

function load(entry: Entry): PluginInfo {
  const dir = join(packagesDir, entry.slug)
  if (!existsSync(join(dir, 'package.json'))) throw new Error(`Unknown plugin package: ${entry.slug}`)
  const manifest = readJson<Manifest>(join(dir, 'package.json'))
  const zh = readJson<LocaleMeta>(join(dir, 'locale', 'zh.json')).meta
  const en = readJson<LocaleMeta>(join(dir, 'locale', 'en.json')).meta
  const github = `github:seefs001/dsh-plugins#main&path:/packages/${entry.slug}`
  return {
    ...entry,
    name: manifest.name,
    title: zh.title,
    enTitle: en.title,
    description: zh.description,
    hasClient: manifest.dsh?.client !== undefined,
    href: `/docs/plugins/${entry.slug}`,
    github,
    install: `dsh plugin --profile web add "${github}"`,
  }
}

export const plugins: PluginInfo[] = entries.map(load)

for (const dir of readdirSync(packagesDir, { withFileTypes: true })) {
  if (dir.isDirectory() && existsSync(join(packagesDir, dir.name, 'package.json'))
    && !entries.some(entry => entry.slug === dir.name)) {
    throw new Error(`packages/${dir.name} is missing from apps/docs/lib/plugins.ts`)
  }
}

export function getPlugin(slug: string): PluginInfo {
  const plugin = plugins.find(item => item.slug === slug)
  if (!plugin) throw new Error(`Unknown plugin: ${slug}`)
  return plugin
}

export function pluginsIn(category: CategoryId): PluginInfo[] {
  return plugins.filter(plugin => plugin.category === category)
}
