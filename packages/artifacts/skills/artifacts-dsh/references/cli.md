# 用官方 CLI 操作工作副本

调用 `foldwork`（旧命令 `seefs-artifacts`），或在用户指定的可信仓库用 `bun <仓库>/packages/cli/src/index.ts`。先用 `help` 核实本机命令，认证交给 CLI。保留用户的服务地址和登录状态，不读取、传递或打印凭据。CLI 不可用或服务无法核实时，在写入前改用受信官方 MCP。

1. **定位。** 用 `list --workspace <工作区ID> --json` 查看目标。续改用已有工作副本，或 `pull <id> --dir <空目录>`。核对目标服务、ID、当前版本、待审状态和冻结状态；涉及待审稿时通过 `foldwork skills artifacts-memorial review.md` 或 MCP `skill_guide({skill:"artifacts-memorial",reference:"review.md"})` 读取评审流程。冻结即停。
2. **新建。** 对 Markdown、TSX、HTML、SVG 或画板 JSON 执行 `check <文件>`。通过后 `create <文件> --workspace <工作区ID> --tx-id <UUID> --dir <空目录>`，记录 id、rev 和副本位置，直接去第 4 步。
3. **续改。** 保留元数据，同一属性只改一处。文稿的 `document.md` 表示标题及有序正文与图片子块，`document.body.md` 对应根 markdown；布局、其他元素和连线看 `board.json`。执行 `check <目录>`、`diff <目录>`，仅有预期差异才 `push <目录> --summary <说明> --tx-id <UUID>`，记录 committedRev。
4. **核实。** 用 `pull <id> --dir <另一空目录>` 回读，核对提交版本和实际内容；若最新版已变化，用 MCP 的 `entity_query({spaceId:id,revision:rev})` 核实指定版本。通过专项验收后回到 DSH 交付。

超时先查结果。创建没拿到 ID 时不能凭同名判断，保持工作区、文件、参数和事务号不变，重试原命令并核实返回 ID。其他写入也按原请求重试。冲突保留本地修改，另拉空目录，合并自己的差异后重新检查、用新号提交。出现冻结、覆盖风险或结果不明时停下说明，保留工作副本。
