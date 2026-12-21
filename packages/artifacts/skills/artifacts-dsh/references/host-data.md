# 在 DSH 连接数据

编写前说明要读什么、用途和范围。按[运行约定](../../artifacts-live/references/runtime.md)在应用声明 `dataSources`，让订阅、声明和最终 `artifact_present` 的 `sources` 使用相同的完整键。只列需要的键。没有订阅可省略；移除旧请求时显式传 `sources:[]`。

| 应用读取方式 | sources 中的键 | 范围 |
| --- | --- | --- |
| `useHostData("project.tasks")` | `project.tasks` | 当前会话计划，用户也可选项目任务板 |
| `useHostData(key)` | `project.sessions`、`project.git`、`project.schedules` | 会话、Git、日程，按宿主能力取用 |
| `useCanvasFile("workspace://report.json")` | `file:workspace://report.json` | 用户选择的根目录文件名 |
| `useCanvasGlob("workspace://*.csv")` | `glob:workspace://*.csv` | 用户选取的匹配文件，不扫描目录 |

文件支持 json、csv、txt、md。另有 DSH 只读 JSON，例如 `useCanvasFile("workspace://dsh/board.json")` 对应 `file:workspace://dsh/board.json`：

- `board.json`：项目任务板 `{project,tasks}`。
- `agents.json`：当前会话子代理 `[{id,status}]`。
- `github.json`：GitHub 面板提供的 `{repo,issues,pullRequests}`。
- `pulse.json`：事件路由的全局摘要 `{routerMode,counts,desks,alertCount}`，仅在用户明确需要时申请。

交付只发起请求。提示用户在实时最新版点击「连接数据」，预览后选择一次共享或持续同步，并在「连接与收集 → 应用权限」授权当前应用版本。已交付固定版时先切到实时版。回看只读版、切换作品或断开后，不能把旧值当实时数据。只报告实际验证过的连接和权限。
