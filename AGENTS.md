# dsh-plugins 协作约定

- 改插件先读 [packages/AGENTS.md](packages/AGENTS.md)。改 ACP Workbench 还要读[桥接约定](packages/acp-workbench/AGENTS.md)。
- 构建命令与包级例外见 [CONTRIBUTING.md](CONTRIBUTING.md)。从仓库根目录运行 `pnpm run check`；改 `apps/docs` 时另跑 `pnpm run docs:typecheck`。
- 本机 `web` profile 通过 `link:` 加载本仓且关闭 HMR。改清单、补丁、服务端文件或重建客户端后，只刷新页面仍会读到旧代码。联调前经授权重启插件条目或 `dsh --profile web`，再刷新页面。
