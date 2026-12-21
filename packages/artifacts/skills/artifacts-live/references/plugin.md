# 注册可复用的沙箱插件

仅在明确要为多个作品提供同一种实体、属性和选择器，且已有工作区授权与 `plugin:manage` 时注册。先查 `plugin_catalog` 复用已有类型。

1. 准备 `apiVersion:1`、`runtime.kind:"sandbox"` 的清单和自包含实现。为各类型声明契约、默认值、尺寸、投影、选择器和示例。只申请必要能力。插件使用 `window.SeefsPlugin`，与微应用 SDK 分开。
2. 用 `plugin_register({workspaceId,manifest,bundleHtml})` 注册或更新。低权限插件可能立即激活；返回 `pending-approval` 时等待所有者批准。
3. 用 `plugin_catalog({workspaceId,pluginId})` 核对状态、版本和已授能力。仅在 active 且满足所需能力时创建实例。报告注册状态与实际实例验证结果。
