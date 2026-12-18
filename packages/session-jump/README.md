# dsh-session-jump

让 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）消息与输入框中的 `@会话` 引用标签都可点击；点击弹出轻量目的地选择器，支持在右侧栏、浮窗或主窗口打开，并可按需记住默认方式。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/session-jump"
```

## 用法

- 覆盖 `conversation.user.text.node` 中的 `session` 节点（优先于默认只读渲染），并接管输入框 `@` 引用源的 `session` 打开回调。
- 左键点击 `@会话` 标签弹出 3 个打开方式（右侧栏、浮窗、主窗口）；勾选「记住选择」后下次左键直达。
- 已设置默认方式时，右键点击消息中的标签，或按住 `Alt` / `Shift` 点击任意标签可重新呼出选择器，并支持一键恢复「每次询问」。
- 仅在点击瞬间按 3 级策略解析目标会话（显式 URI -> 相邻 `session-reference` 上下文节点 -> 会话列表回退）。
- 原版 DSH 0.3.0-rc.4 中，助手回复里的 `session-…` 是普通文本。要跳转，请点击输入框或已发送消息中的 `@会话` 标签。支持 Markdown 行内扩展的客户端还可直接点击能匹配到会话的 ID。

纯前端运行，默认打开方式保存在浏览器 `localStorage`（`dsh:session-jump:default`）。详细文档见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/session-jump)。
