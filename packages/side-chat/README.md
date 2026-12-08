# dsh-side-chat

在主聊旁提供两种侧向提问方式：原样复用主会话前缀缓存并自动导出只读归档的临时插问 `/btw`，以及在右栏独立保存的持久侧聊。

## 临时插问 `/btw`

- 输入 `/btw`、点主聊输入框下方的 `/btw`，或选中聊天正文后右键选 **插问 /btw**，会在主聊输入框上方展开临时插问面板。
- 原样复用主会话的 System Prompt、Tools 定义、模型配置与闭合历史前缀，仅在尾部以用户消息追加只读约束，避免触发全量 Prefill。
- Host 侧硬拦截工具调用，支持在主聊运行期间并发提问；线程仅驻留 Host 内存（按 `sessionId` 单线程，上限 64 条），不写入主聊记录，也不污染会话列表。
- **DSH-FS 只读归档**：Host 自动将当前会话的 `/btw` 问答单向导出至 `~/.dsh/run/<sessionId>/view/side-chat/thread.md`（严格只读、永不注册可写根，会话归档时清理），方便主聊 Agent 或子代理在需要时直接读取引用。
- 回复底部展示真实缓存命中统计（命中 / 新增 / 输出 token），支持一键复制、引用到主聊草稿，或 **转为侧聊** 带着上下文继续执行工具。

## 持久侧聊

- 点主聊输入框下方的 **侧聊**、从命令菜单选择 `/side`，或选中正文后右键选 **在侧聊中提问**。
- 优先从主聊 fork 并同步主聊当前模型与思考强度；侧聊范围提示改由尾部 `runtime-context` 注入，避免打穿非 `in-history` 模型的前缀缓存。
- 点 **引用到主聊草稿** 会把侧聊会话引用插入主聊输入框，不自动发送；支持归档与撤销恢复。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/side-chat"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/side-chat"
```

详细文档见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/side-chat)。
