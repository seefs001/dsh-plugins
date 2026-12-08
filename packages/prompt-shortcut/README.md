# dsh-prompt-shortcut

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）输入框左侧工具栏增加 **常用片段** 按钮（并支持 `/snippets` 命令），将常用话术或提示词模板以 Markdown 文件保存在 `~/.dsh/fs/snippets/` 上跨浏览器同步，搜索后直接插入光标处或替换选中文字。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/prompt-shortcut"
```

## 用法

- **插入片段**：点击输入框左侧书签按钮或输入 `/snippets`，搜索名称或正文，点击或回车即可插入光标处（或替换选中文字），支持编辑器一次撤销，不自动发送。
- **管理片段**：支持新建、**从当前草稿保存**、编辑、置顶和删除（带撤销条），列表按置顶、最近使用、我的片段分组，最多保存 200 条（单条正文上限 16,000 字符 / 256 KiB）。
- **导入导出**：支持导出或导入 JSON 文件，方便备份与迁移。

## DSH-FS v2 存储

- 主存位于可写目录 `~/.dsh/fs/snippets/`：包含只读受护的 `_SCHEMA.md`、排序与示例配置 `_meta.yaml`（`sampleHidden`、`order`）以及单条片段 `<safeId>.md`（frontmatter 含 `rev`、`id`、`title`、`pinnedAt`、`usedAt`，历史特殊 ID 自动映射为安全文件名防路径穿越）。
- 外部或 Agent 修改文件通过同步写前校验（`pi-tools`）、`fs.watch` 与共享 `GET /dsh-fs/events` 实时同步到 Web UI。
- 首次启动自动从旧 `prompt_shortcut` storage domain 与旧版浏览器 `localStorage` 无损迁移并写入 `.migrated.json`，旧 `prompt_shortcut` 域完整保留作回滚；当 Host 不可用时自动回退到当前浏览器 `localStorage`（`dsh-prompt-shortcut:library:v1`）。

详细文档见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/prompt-shortcut)。
