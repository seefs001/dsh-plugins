# dsh-plugins 协作约定

- 改插件先读 [packages/AGENTS.md](packages/AGENTS.md)（含全部自动化规则-强制手段映射表）。改 ACP Workbench 还要读[桥接约定](packages/acp-workbench/AGENTS.md)。
- 局部修复先看插件 `package.json` 的 `main` 或 `exports["."]`、目标代码及直接调用方。服务端通常在 `lib/index.js`，浏览器源码在 `src/client*.js`。宿主行为先核对运行时契约和对应源码；查历史会话不能替代当前实现。
- 隔离验证用 `verify-dsh-plugins` 的 `collectChecks` 汇总同一状态的独立检查。先确认夹具能加载，再跑完整场景。
- 共享契约常量（预算、自定义客户端构建、Cordis 内建属性、客户端烟雾测试器）统一维护在 [scripts/dsh-contract.mjs](scripts/dsh-contract.mjs)，不在各脚本中复制清单。
- 构建命令与包级例外见 [CONTRIBUTING.md](CONTRIBUTING.md)。从仓库根目录运行 `pnpm run check`（与 CI 同命令）；改 `apps/docs` 时另跑 `pnpm run docs:typecheck`。
- 本机 `web` profile 通过 `link:` 加载本仓且关闭 HMR。改清单、补丁、服务端文件或重建客户端后，只刷新页面仍会读到旧代码。联调前经授权重启插件条目或 `dsh --profile web`，再刷新页面。

## 原版与 fork 兼容

- 新建、修改或升级任何插件，都以官方原版 DSH 为基线，保留 fork 的增强功能。对照两端的服务、事件、插槽和权限，按实际能力启用功能，不靠版本号或发行版名称判断。
- fork 专有能力只作为可选依赖。可选插槽用 `ctx.slots.inject`，可选服务用 `ctx.inject`。缺少扩展时优先复用原版入口完成同一操作，其次简化展示或隐藏受影响的入口。其余功能仍须正常加载，不能留下无效按钮或绕过权限。
- 两端体验有差异时，在插件 README 和对应文档写清原版操作路径与 fork 增强项，并更新[兼容性总览](apps/docs/content/docs/compatibility.mdx)。核心功能确实依赖 fork 时，在安装说明前标明必需能力和原版限制。
- 涉及宿主差异时，用同一份插件产物分别验证原版的降级路径和 fork 的增强路径。交付时区分加载、实际操作和未验证项；仅在 fork 跑通或插件加载成功，不能视为双端功能已验证。
