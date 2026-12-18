# dsh-session-groups

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）中按项目或主题整理会话，置顶组内常用会话。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | `@deepseek-ai/dsh-storage-domain` |
| 数据保存 | `~/.dsh/fs/prefs/session-groups.yaml`（可写单文件单属主，首次自动迁移并保留旧 `session_groups` 域作回滚）；折叠态存于浏览器 `localStorage` |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/session-groups"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/session-groups"
```

## 用法

- **会话分组**：点击侧栏 **会话分组**，新建、重命名、排序或删除分组，搜索添加会话。选择分组后，点击会话即可打开。
- **组内置顶**：右键会话可 **加入分组**、**移到分组**、**组内置顶 / 取消置顶**、**移出分组**；置顶会话排在分组最前，其余按最近活动排序。
- **侧栏扩展**：原版 DSH 0.3.0-rc.4 不显示分组文件夹和搜索结果中的组名。右键新建分组后，在管理页输入组名。支持侧栏文件夹的客户端还可在工作区列表上方直接改名、拖入或拖出会话。
- **DSH-FS 文件与软退役工具**：推荐直接读写 `~/.dsh/fs/prefs/session-groups.yaml`（字段 `id`、`name`、`sessionIds`、`pinned`，写前可查阅 `~/.dsh/fs/prefs/_SCHEMA.md`）。原 `session_groups` 工具（`list`、`create`、`rename`、`delete`、`move_group`、`add`、`add_many`、`remove`、`remove_many`、`pin`）在 `dsh-pi-tools` 中已软退役至 `optInTools` + `codemodeTools`（默认关闭，按需勾选回退）。

## 规则

- 每个会话最多属于一个分组，最多 200 个分组（组名上限 80 字符）；删除分组仅解散分组，会话保留。
- Host 通过 `GET /session-groups/events`（SSE）与 `fs.watch` 向已打开的客户端广播变更；经 `pi-tools` 写入受同步校验保护。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/session-groups)。
