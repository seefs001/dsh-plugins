# 送审、撤回与查批复

对任意作品使用官方 MCP 的 `review_dispatch`。送审或撤回前按[共用读写协议](../../artifacts-canvas/references/authoring.md)检查授权、实时版本、冻结和重试条件。

- 查待审：`{action:"list_pending",workspaceId}`。查历史：`{action:"list",spaceId}`。看某次快照、理由和批复：`{action:"get",spaceId,submissionId}`。
- 送审只提交当前作品。先用 `entity_query({spaceId})` 核对实际内容、待决项和 `latestSubmission`。若用户指定的是旧版，说明差异并确认处理方式，不把最新版当旧版送出。
- 作品当前 `rev` 用作写入基线。送审记录的 `submission.id` 标识该次送审，`submission.version` 是稿次，`submission.rev` 是快照版本。

| 当前状态 | 允许的下一步 |
| --- | --- |
| 未送审、已退回、已撤回或已解冻 | 获得授权后 `{action:"submit",spaceId,baseRev:rev,txId,note}`，核对返回状态为 submitted。只表示待审 |
| submitted | 查阅或按授权 `{action:"withdraw",spaceId,submissionId,baseRev:rev,txId,reason}` 撤回最新待审稿。待审仍可改内容，改后该稿过时 |
| submitted 且 stale | 仍占待审稿次，不能批准或重复送审。换稿先经授权撤回或等本人退回 |
| approved 且冻结 | 只读。批准、退回和解冻由本人在工作台操作 |

换稿或退回后先看 `entity_query({spaceId,view:"feedback"})` 和批复理由，按[反馈](../../artifacts-feedback/SKILL.md)定位。更新同一作品，重新核实内容、差异和当前版本，再按授权送审。状态冲突时重查最新稿次，不对另一稿沿用旧授权。返回链接、稿次、状态、过时标记和仍需决定的问题。
