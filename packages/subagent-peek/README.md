# dsh-subagent-peek

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）会话顶栏展示紧凑的子代理计数胶囊与派生树速览菜单。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Web |
| 前置依赖 | DSH 原生会话与子代理服务 |
| 数据保存 | 仅当前浏览器内存记录本次已查看的子代理圆点 |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/subagent-peek"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/subagent-peek"
```

## 用法

- 当当前会话派生了子代理时，标题右侧显示计数胶囊（无子代理时自动隐藏）。
- 当主会话已停止但仍有后代子代理运行或等待你回应时，在输入框上方展示高辨识度的底部等待交互条（空态隐藏、单项直显、多项折叠并附带直达胶囊），无需转头看右侧面板即可掌握耗时与阻塞状态并一键跳转或侧栏分屏查看；主会话恢复运行后自动隐藏。
- 有子代理运行时前置脉动圆点；有子代理等待审批、提问或最近轮次失败时胶囊自动高亮提醒。
- 点击胶囊打开子代理树，待处理、运行中、失败与未查看完成的分支优先靠前，支持按状态筛选及长列表（8 个及以上）搜索；点击行直接切入子代理。
- 桌面端保持锚定弹出菜单并在行尾提供右侧分栏侧看图标；移动端（窄屏）自动切换为全宽底部抽屉，隐藏无分屏意义的侧栏图标并增大触控热区。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/subagent-peek)。
