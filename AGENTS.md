# dsh-plugins 协作约定

- 改插件先读 [packages/AGENTS.md](packages/AGENTS.md)（含全部自动化规则-强制手段映射表）。改 ACP Workbench 还要读[桥接约定](packages/acp-workbench/AGENTS.md)。
- 共享契约常量（预算、自定义客户端构建、Cordis 内建属性、客户端烟雾测试器）统一维护在 [scripts/dsh-contract.mjs](scripts/dsh-contract.mjs)，不在各脚本中复制清单。
- 构建命令与包级例外见 [CONTRIBUTING.md](CONTRIBUTING.md)。从仓库根目录运行 `pnpm run check`（与 CI 同命令）；改 `apps/docs` 时另跑 `pnpm run docs:typecheck`。
- 本机 `web` profile 通过 `link:` 加载本仓且关闭 HMR。改清单、补丁、服务端文件或重建客户端后，只刷新页面仍会读到旧代码。联调前经授权重启插件条目或 `dsh --profile web`，再刷新页面。
