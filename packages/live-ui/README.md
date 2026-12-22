# dsh-live-ui

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）Web 对话中，将 ```` ```live-ui ```` 代码块流式渲染为内联交互界面。插件在 Host 侧独立的纯 Go **MoeJS（`v0.2.0-alpha.5`）** 虚拟机中执行代码块中的顶层 JS 与 JSX，仅将可序列化虚拟 UI 树传回浏览器并通过 DSH 原生原语呈现滑块、分步器、计算器、交互 SVG、筛选排序表格与实时 Diff，同时提供 **预览 / 源码** 切换、**重置** 状态与 **复制源码** 顶栏操作。包内已附带 macOS、Linux、Windows 的 arm64 与 x64 `moejs-live-ui` 二进制，安装时无需 Go 环境。

Host 端会在 `skills` 服务可用时自动注册内置的 `live-ui` 写作 Skill，引导模型仅在交互能明显提升解释效果时使用 `live-ui`，并在需要持久、多文件或完整 HTML/Canvas 应用时升级到叠作（`dsh-artifacts`）。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/live-ui"
```

## 内置组件与宿主桥接

| 类别 | 组件 |
| --- | --- |
| 布局 | `Stack`、`Row`、`Grid`、`Card`、`Section`、`Divider` |
| 内容与状态 | `Heading`、`Text`、`Md`、`Badge`、`Metric`、`Callout`、`Progress`、`KV` |
| 数据与代码 | `Table`、`Code`、`Diff` |
| 交互控件 | `Slider`、`Button`、`Toggle`、`Checkbox`、`Segmented`、`Tabs`、`Select`、`Input` |
| 流程与图表 | `Stepper`、`Checklist`、`BarChart`、`LineChart`、`Svg` |
| 宿主桥接 | `FileRef`、`PromptButton`、`CopyButton` |

事件回调中可调用三个受控宿主动作：`actions.copy(text)` 复制文本、`actions.openFile(path, line)` 打开工作区文件、`actions.fillPrompt(text)` 填入输入框草稿。

## 安全模型

- **MoeJS 纯 Go 虚拟机隔离**：每个 `live-ui` 实例拥有独立的 `MoeJS v0.2.0-alpha.5` 运行时，虚拟机内不存在 `window`、`document`、`fetch`、`XMLHttpRequest`、`WebSocket`、`localStorage`、`process` 或 `require`，天然零 DOM 与零网络/文件能力。
- **冻结内建与禁动态求值**：运行时启用 `MutableIntrinsics: false`（深度冻结共享内建，阻止原型链污染）与 `DisableDynamicCode: true`（`eval` 与 `Function` 构造器在引擎层直接抛出 `EvalError`）。
- **内存与时间硬熔断**：单实例限定 16 MiB `MemoryLimit`，每次编译/事件执行限定 250ms `RunContext` 强制中断，并叠加 50,000 步循环计数器与 64 实例 LRU 上限；单块异常或超时不会波及同页其他 `live-ui` 块。
- **宿主鉴权与无静默发送**：`POST /live-ui/op` 仅接受 DSH owner 凭证请求；`actions.*` 在渲染期强制拦截，`actions.fillPrompt` 仅写入输入框草稿，绝不自动提交消息。

## 原版 DSH 兼容

插件在官方原版 DSH 上完整可用，无额外前置依赖：

- **文件跳转降级**：支持右侧文件预览栏时，`actions.openFile` 与 `FileRef` 直接在右栏定位打开；缺少该入口时自动复制文件路径并弹出提示。
- **Skill 可选注册**：Host 端通过 `ctx.inject(['skills'], ...)` 可选注册内置 `live-ui` Skill，宿主未提供 `skills` 服务时静默跳过，不影响 Web 端渲染。

详细文档见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/live-ui)。
