window.__ModuleLoader__.load({
  id: 'dsh-config-backup',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, Modal, SegmentedTabs, StateDot, Switch, Tag,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconDownloadOutlineRegular, IconRefreshOutlineRegular,
      IconUploadOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'config-backup-page'

    const EN = {
      panel: 'Config backup',
      description: 'Export conversation-independent Host and plugin configs into a single portable file, and restore with diff preview onto installed plugins.',
      profileBadge: 'Profile: {name}',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      tabExport: 'Export backup',
      tabImport: 'Import & restore',
      loading: 'Scanning Host configs and storage domains…',
      loadFailed: 'Could not load backup inventory',
      statConfigs: 'Plugin configs',
      statDomains: 'Storage domains',
      statHomeFiles: 'Home files',
      statDshFs: 'DSH-FS files',
      statCredentials: 'Credentials',
      optionsTitle: 'Export options',
      optSecrets: 'Include plugin secret fields',
      optSecretsHint: 'When off, backups omit plugin secrets. Restoring keeps the destination’s existing secrets.',
      optCredentials: 'Include .credentials.yaml & .env',
      optCredentialsHint: 'Sensitive files are excluded unless explicitly enabled.',
      optNormalizeHome: 'Make home directory paths portable',
      optNormalizeHomeHint: 'Replaces your home directory prefix so paths adapt across machines.',
      optPassphrase: 'Encryption passphrase (optional)',
      optPassphrasePlaceholder: 'Passphrase (optional, 4+ chars)',
      optPassphraseConfirm: 'Confirm passphrase',
      passphraseMismatch: 'Passphrases do not match.',
      passphraseTooShort: 'Passphrase must be at least 4 characters.',
      unencryptedSecretWarn: 'Secrets or credential files are included without a passphrase. Set a passphrase before transferring this file.',
      sectionConfigs: 'Plugin & Host config overrides',
      sectionDomains: 'Host & plugin storage domains',
      sectionHomeFiles: 'Home-level files (~/.dsh)',
      sectionDshFs: 'DSH-FS files (~/.dsh/fs)',
      sectionCredentials: 'Credential files (sensitive)',
      selectAll: 'Select all',
      selectDefault: 'Defaults',
      clearAll: 'Clear',
      emptySection: 'No items detected in this profile.',
      exportBtn: 'Export backup',
      exportPlain: '{n} selected · Plaintext',
      exportEncrypted: '{n} selected · Encrypted',
      exporting: 'Exporting…',
      exportDone: 'Download started: {filename} ({size}) — {configs} configs, {domains} domains, {files} home files, {dshFs} DSH-FS files.',
      exportFailed: 'Export failed',
      keysCount: '{n} keys',
      secretBadge: '{n} secret',
      globalScope: 'Global',
      recordsCount: '{n} records',
      excludedTables: 'excludes: {list}',
      oversized: '> 2 MB limit',
      catPlugin: 'Plugin',
      catHost: 'Host',
      catOptional: 'Optional',
      catOther: 'Other',
      note_rolesLibrary: 'Role library only (session selections excluded)',
      note_cheatSheetPins: 'Pinned skills and usage counts',
      note_piToolsPresets: 'Default tool presets',
      note_promptShortcuts: 'Saved prompt snippets',
      note_acpProviders: 'ACP CLI providers (sessions and chunks excluded)',
      note_paseoPairing: 'Paseo Hub pairing config (runs and events excluded)',
      note_workspacePaths: 'Saved workspace entries (local directory paths)',
      note_scheduleJobs: 'Scheduled jobs',
    note_clientPreferences: 'Host-synced UI preferences (pinned plugins, workspace grouping, widths, keybindings)',
      note_sessionIds: 'Contains session IDs; usually unneeded across machines',
      note_taskBoardData: 'Task Board projects, stages, tasks, routines, and settings',
      note_modelFavorites: 'Starred favorite models',
      note_unknownDomain: 'Third-party open storage domain',
      note_migratedToDshFs: 'Migrated to ~/.dsh/fs (backed up under DSH-FS files)',
      dshFsFilesCount: '{selected}/{total} files',
      dshFsOversized: '> 6 MB budget',
      dshFsShowFiles: 'Files',
      dshFsHideFiles: 'Hide files',
      dropTitle: 'Select or drop a backup JSON file',
      dropHint: 'Only installed plugins and active storage domains in this profile will be restored.',
      chooseFile: 'Choose file',
      changeFile: 'Change file',
      invalidFile: 'Selected file is not valid JSON.',
      encryptedTitle: 'Encrypted backup file',
      encryptedHint: 'Enter the passphrase used during export to inspect differences.',
      unlockPlaceholder: 'Enter passphrase…',
      unlockBtn: 'Unlock & preview',
      unlocking: 'Decrypting…',
      previewFailed: 'Could not preview backup',
      sourceMeta: 'Source profile: {profile} · Exported: {time}',
      encryptedTag: 'Encrypted',
      redactedTag: 'Secrets redacted',
      tableModeLabel: 'Table records:',
      tableModeMerge: 'Merge (keep local extras)',
      tableModeReplace: 'Replace (match backup)',
      filterAll: 'All ({n})',
      filterActionable: 'Changed ({n})',
      filterUninstalled: 'Uninstalled ({n})',
      filterUnchanged: 'Unchanged ({n})',
      selectChanged: 'Select changed',
      statusNew: 'New',
      statusModified: 'Modified',
      statusUnchanged: 'Unchanged',
      statusUninstalled: 'Not installed · skipped',
      statusIncompatible: 'Incompatible · skipped',
      preservedSecrets: 'Keeps {n} local secret(s)',
      restartBadge: 'Restart advised',
      showDiff: 'Diff',
      hideDiff: 'Hide diff',
      diffTruncated: '…and {n} more changes',
      credMeta: 'Local {local} lines → Backup {backup} lines (contents hidden)',
      credMergeMeta: 'Key merge: +{added} new · ~{updated} updated · keeps {preserved} local-only (values masked)',
      credReplaceMeta: 'Key replace: +{added} new · ~{updated} updated · -{removed} removed (values masked)',
      credPreservedKeys: 'Local-only keys kept ({n}): {keys}',
      driftedBadge: 'Preview expired',
      confirmItemsTitle: 'Items to write ({n})',
      pendingDeletes: 'Deletes local-only records or credential keys · select individually',
      retry: 'Preview again',
      back: 'Return to',
      uncovered: 'Not backed up · excluded',
      excluded: 'No credentials or secrets',
      recoverable: 'Restorable from copy',
      noPrior: 'New · no prior value',
      missing: '{n} items not backed up and deselected. They may exceed limits, have changed or be unavailable. Cancel to select fewer items or preview again.',
      confirmSnapshotExcludesCreds: 'I separately backed up any credentials and plugin secrets I need.',
      applyBtn: 'Apply selected ({n})',
      applying: 'Applying…',
      confirmTitle: 'Apply backup to profile “{profile}”?',
      confirmBody: 'This will update {configs} config overrides, {domains} storage domains, {files} home files, {dshFs} DSH-FS files, and {creds} credential files on this Host.',
      confirmReplaceWarn: 'Replace mode is active: local table records not present in the backup will be deleted.',
      confirmCredWarn: 'Replace mode: credential files (.credentials.yaml / .env) will be overwritten entirely, and local-only keys will be removed.',
      confirmCredMergeWarn: 'Credential files (.credentials.yaml / .env) will be merged by key: backup keys override matching local keys, and local-only keys are kept.',
      confirmApply: 'Apply restore',
      confirmReplaceApply: 'Replace & overwrite {n} items',
      confirmSnapshotNote: 'Download of prior values starts before replacement. Credentials and plugin secrets are excluded. Check your downloads.',
      snapshotStarted: 'Copy download started: {filename}',
      snapshotFailed: 'Could not prepare or download the copy. Nothing replaced. Try fewer items.',
      cancel: 'Cancel',
      applyDone: 'Restore finished: {applied} applied, {skipped} skipped, {failed} failed.',
      applyFailed: 'Could not confirm restore. Preview again and verify local values.',
      applyStale: 'Out of date. Review the latest changes and reselect.',
      skippedHint: 'Skipped. Check installation and version.',
      failedHint: 'Write failed. Check permissions and format, then preview again.',
      restartNotice: 'Restart DSH Host to reload in-memory caches for: {items}',
      noDiffMatches: 'No items match the current filter.',
      linesCount: '{n} lines',
    }

    const ZH = {
      panel: '配置备份',
      description: '将 Host 与插件中对话无关的配置和数据导出为单个可迁移文件，支持差异预览并仅还原当前已装插件。',
      profileBadge: '当前 Profile：{name}',
      refresh: '刷新',
      refreshing: '刷新中…',
      tabExport: '导出备份',
      tabImport: '导入恢复',
      loading: '正在扫描 Host 配置与数据域…',
      loadFailed: '读取备份清单失败',
      statConfigs: '插件配置',
      statDomains: '数据域',
      statHomeFiles: '全局文件',
      statDshFs: 'DSH-FS 文件',
      statCredentials: '凭据文件',
      optionsTitle: '导出选项',
      optSecrets: '包含插件密钥字段',
      optSecretsHint: '关闭时不备份插件密钥，恢复时保留目标设备已有的密钥。',
      optCredentials: '包含 .credentials.yaml 与 .env',
      optCredentialsHint: '高敏感凭据默认不导出，需手动开启。',
      optNormalizeHome: '自动适配跨设备主目录路径',
      optNormalizeHomeHint: '替换本机主目录前缀，跨机器导入时自动展开为目标机路径。',
      optPassphrase: '加密口令（可选）',
      optPassphrasePlaceholder: '可选口令（留空为明文，≥4 位）',
      optPassphraseConfirm: '确认口令',
      passphraseMismatch: '两次输入的口令不一致。',
      passphraseTooShort: '口令至少需要 4 个字符。',
      unencryptedSecretWarn: '当前已勾选密钥或凭据文件但未设置加密口令，跨机传输前建议加密。',
      sectionConfigs: '插件与宿主配置覆写',
      sectionDomains: '宿主与插件数据域',
      sectionHomeFiles: '全局文件（~/.dsh）',
      sectionDshFs: 'DSH-FS 文件（~/.dsh/fs）',
      sectionCredentials: '凭据文件（敏感）',
      selectAll: '全选',
      selectDefault: '推荐项',
      clearAll: '清空',
      emptySection: '当前 profile 下没有可导出项。',
      exportBtn: '导出备份文件',
      exportPlain: '已选 {n} 项 · 明文',
      exportEncrypted: '已选 {n} 项 · 加密',
      exporting: '正在导出…',
      exportDone: '已发起下载： {filename}（{size}）：{configs} 项配置、{domains} 个数据域、{files} 个全局文件、{dshFs} 个 DSH-FS 文件。',
      exportFailed: '导出失败',
      keysCount: '{n} 个配置键',
      secretBadge: '含 {n} 项密钥',
      globalScope: '全局',
      recordsCount: '{n} 条记录',
      excludedTables: '已排除：{list}',
      oversized: '超过 2 MB 上限',
      catPlugin: '插件',
      catHost: '宿主',
      catOptional: '可选',
      catOther: '其他',
      note_rolesLibrary: '仅角色库（已排除按会话绑定表）',
      note_cheatSheetPins: '置顶技能与使用频次',
      note_piToolsPresets: '预设默认工具集',
      note_promptShortcuts: '快捷提示词库',
      note_acpProviders: 'ACP CLI 提供方配置（已排除会话与分片）',
      note_paseoPairing: 'Paseo Hub 配对配置（已排除运行日志）',
      note_workspacePaths: '已保存的工作区列表（含本地路径）',
      note_scheduleJobs: '定时任务配置',
    note_clientPreferences: 'Host 持久化的界面偏好（插件置顶、工作区分组、宽度、快捷键等）',
      note_sessionIds: '包含会话 ID 映射，跨机器迁移通常不需要',
      note_taskBoardData: '任务看板项目、阶段、任务、常用任务与设置',
      note_modelFavorites: '收藏的常用模型',
      note_unknownDomain: '第三方已打开的数据域',
      note_migratedToDshFs: '已迁移至 ~/.dsh/fs（在 DSH-FS 文件中备份）',
      dshFsFilesCount: '已选 {selected}/{total} 个文件',
      dshFsOversized: '超出 6 MB 预算',
      dshFsShowFiles: '展开文件',
      dshFsHideFiles: '收起文件',
      dropTitle: '选择或拖入备份 JSON 文件',
      dropHint: '仅还原当前 profile 中已安装的插件配置和已启用的数据域，未安装项自动跳过。',
      chooseFile: '选择文件',
      changeFile: '更换文件',
      invalidFile: '所选文件不是有效的 JSON。',
      encryptedTitle: '已加密的备份文件',
      encryptedHint: '输入导出时设置的口令以解密并预览差异。',
      unlockPlaceholder: '输入口令…',
      unlockBtn: '解密并预览',
      unlocking: '解密中…',
      previewFailed: '解析或预览备份失败',
      sourceMeta: '来源 Profile：{profile} · 导出时间：{time}',
      encryptedTag: '已加密',
      redactedTag: '密钥已脱敏',
      tableModeLabel: '表记录恢复方式：',
      tableModeMerge: '合并写入（保留本机额外记录）',
      tableModeReplace: '完全替换（与备份一致）',
      filterAll: '全部 ({n})',
      filterActionable: '有变更 ({n})',
      filterUninstalled: '未安装 ({n})',
      filterUnchanged: '无变化 ({n})',
      selectChanged: '选中变更项',
      statusNew: '新增',
      statusModified: '已修改',
      statusUnchanged: '无变化',
      statusUninstalled: '未安装 · 跳过',
      statusIncompatible: '版本不兼容 · 跳过',
      preservedSecrets: '将保留本机 {n} 项密钥',
      restartBadge: '建议重启',
      showDiff: '查看差异',
      hideDiff: '收起差异',
      diffTruncated: '…其余 {n} 项变更已折叠',
      credMeta: '本机 {local} 行 → 备份 {backup} 行（敏感内容不回显）',
      credMergeMeta: '按键合并：新增 {added} · 更新 {updated} · 保留本机独有 {preserved}（密钥值已脱敏）',
      credReplaceMeta: '按键替换：新增 {added} · 更新 {updated} · 删除 {removed}（密钥值已脱敏）',
      credPreservedKeys: '保留的本机独有键（{n}）：{keys}',
      driftedBadge: '预览已过期',
      confirmItemsTitle: '待写入项目（{n}）',
      pendingDeletes: '将删除本机独有记录或凭据键，需单独勾选',
      retry: '重新预览',
      back: '退回',
      uncovered: '未备份，已剔除',
      excluded: '凭据或密钥不含',
      recoverable: '可从副本恢复',
      noPrior: '新增，无旧值',
      missing: '{n} 项未纳入副本，已取消勾选。可能超出容量、内容已变化或无法完整导出。请取消后分批选择或重新预览。',
      confirmSnapshotExcludesCreds: '我已另行备份需要保留的凭据和插件密钥。',
      applyBtn: '应用所选恢复 ({n})',
      applying: '正在恢复…',
      confirmTitle: '确认将备份恢复到 “{profile}”？',
      confirmBody: '本次将写入 {configs} 项插件配置、{domains} 个数据域、{files} 个全局文件、{dshFs} 个 DSH-FS 文件和 {creds} 个凭据文件。',
      confirmReplaceWarn: '当前为“完全替换”模式：数据表中未出现在备份里的本机记录将被删除。',
      confirmCredWarn: '完全替换模式：将整体覆盖本机凭据文件（.credentials.yaml / .env），本机独有的键会被删除。',
      confirmCredMergeWarn: '将按键合并凭据文件（.credentials.yaml / .env）：备份中的键覆盖本机同名键，本机独有的键会保留。',
      confirmApply: '确认恢复',
      confirmReplaceApply: '覆盖并替换 {n} 项',
      confirmSnapshotNote: '替换前将发起本机旧值副本下载，不含凭据文件和插件密钥。请核实下载结果。',
      snapshotStarted: '已发起副本下载：{filename}',
      snapshotFailed: '无法生成或下载副本，未执行替换。请减少所选项目后重试。',
      cancel: '取消',
      applyDone: '恢复完成：成功 {applied} 项，跳过 {skipped} 项，失败 {failed} 项。',
      applyFailed: '无法确认恢复结果，请重新预览并核对本机内容。',
      applyStale: '预览已过期，请核对最新差异后重新勾选。',
      skippedHint: '已跳过，请核对插件安装状态和版本。',
      failedHint: '写入失败，请检查权限和格式后重新预览。',
      restartNotice: '以下项目存在内存缓存，建议重启 DSH Host 使全部状态同步：{items}',
      noDiffMatches: '当前筛选条件下没有匹配项。',
      linesCount: '{n} 行',
    }

    const useSource = source => React.useSyncExternalStore(
      fn => source.subscribe(fn), () => source.getSnapshot())


    function IconLock({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('rect', { x: 5, y: 11, width: 14, height: 10, rx: 2 }),
        h('path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }))
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes ?? 0} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    }

    function formatTime(iso) {
      if (!iso) return '—'
      try {
        return new Date(iso).toLocaleString()
      } catch {
        return iso
      }
    }


    async function apiJson(path, options) {
      const response = await fetch(path, {
        cache: 'no-store',
        headers: { accept: 'application/json', ...(options?.body ? { 'content-type': 'application/json' } : {}) },
        ...options,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        const err = new Error(data?.message || `HTTP ${response.status}`)
        err.code = data?.code || `HTTP_${response.status}`
        throw err
      }
      return data
    }


    function createConfigBackupPage(ctx, nav = null) {
      const disposeLocale = ctx.locale.register(NS, { en: EN, zh: ZH })
      const t = ctx.locale.bind(NS)
      const tf = (key, vars) => t(key, vars)

      function statusTagTone(status) {
        if (status === 'new') return 'success'
        if (status === 'modified') return 'warning'
        if (status === 'incompatible') return 'danger'
        return 'outline'
      }

      function statusLabel(status) {
        if (status === 'new') return t('statusNew')
        if (status === 'modified') return t('statusModified')
        if (status === 'unchanged') return t('statusUnchanged')
        if (status === 'uninstalled') return t('statusUninstalled')
        return t('statusIncompatible')
      }

      function ConfigBackupPage() {
        useSource(ctx.locale)
        const [tab, setTab] = React.useState(() => (nav?.tab === 'import' ? 'import' : 'export'))
        React.useEffect(() => {
          if (!nav?.listeners) return undefined
          const onNav = () => {
            if (nav.tab === 'import' || nav.tab === 'export') setTab(nav.tab)
          }
          nav.listeners.add(onNav)
          onNav()
          return () => { nav.listeners.delete(onNav) }
        }, [])

        const [inventory, setInventory] = React.useState(null)
        const [loadingInv, setLoadingInv] = React.useState(false)
        const [invError, setInvError] = React.useState('')

        const [selConfigs, setSelConfigs] = React.useState(() => new Set())
        const [selDomains, setSelDomains] = React.useState(() => new Set())
        const [selHomeFiles, setSelHomeFiles] = React.useState(() => new Set())
        const [selDshFs, setSelDshFs] = React.useState(() => new Set())
        const [selCredentials, setSelCredentials] = React.useState(() => new Set())
        const [includeSecrets, setIncludeSecrets] = React.useState(false)
        const [includeCredentials, setIncludeCredentials] = React.useState(false)
        const [normalizeHome, setNormalizeHome] = React.useState(true)
        const [passphrase, setPassphrase] = React.useState('')
        const [passphraseConfirm, setPassphraseConfirm] = React.useState('')
        const [exporting, setExporting] = React.useState(false)
        const [exportNotice, setExportNotice] = React.useState(null)

        const fileInputRef = React.useRef(null)
        const [dragOver, setDragOver] = React.useState(false)
        const [importFilename, setImportFilename] = React.useState('')
        const [rawBundle, setRawBundle] = React.useState(null)
        const [needsUnlock, setNeedsUnlock] = React.useState(false)
        const [unlockPass, setUnlockPass] = React.useState('')
        const [tableMode, setTableMode] = React.useState('merge')
        const [modeMenuOpen, setModeMenuOpen] = React.useState(false)
        const modeBtnRef = React.useRef(null)
        const [lastPreview, setLastPreview] = React.useState(null)
        const [previewLoading, setPreviewLoading] = React.useState(false)
        const [importError, setImportError] = React.useState('')
        const [importFilter, setImportFilter] = React.useState('all')
        const [expanded, setExpanded] = React.useState(() => new Set())
        const generation = React.useRef(0)
        const locked = React.useRef(false)
        const [selection, setSelection] = React.useState(() => new Set())
        const [confirmation, setConfirmation] = React.useState(null)
        const [acknowledged, setAcknowledged] = React.useState(false)
        const [applying, setApplying] = React.useState(false)
        const [applyResult, setApplyResult] = React.useState(null)
        const [driftedKeys, setDriftedKeys] = React.useState(() => new Set())
        const preview = lastPreview?.generation === generation.current && lastPreview.meta.tableMode === tableMode
          ? lastPreview : null
        const isReplace = tableMode === 'replace'
        const modeLabel = mode => t(mode === 'replace' ? 'tableModeReplace' : 'tableModeMerge')

        const loadInventory = React.useCallback(async () => {
          setLoadingInv(true)
          setInvError('')
          try {
            const data = await apiJson('config-backup/inventory')
            setInventory(data)
            setSelConfigs(new Set(data.configs.filter(i => i.defaultSelected).map(i => i.id)))
            setSelDomains(new Set(data.domains.filter(i => i.defaultSelected).map(i => i.name)))
            setSelHomeFiles(new Set(data.homeFiles.filter(i => i.defaultSelected).map(i => i.id)))
            setSelDshFs(new Set((data.dshFs ?? []).filter(i => i.defaultSelected).map(i => i.relPath)))
            setSelCredentials(new Set())
          } catch (error) {
            setInvError(`${t('loadFailed')}: ${error.message}`)
          } finally {
            setLoadingInv(false)
          }
        }, [])

        React.useEffect(() => {
          void loadInventory()
        }, [loadInventory])

        const toggleSet = (setter, key, checked) => {
          setter(prev => {
            const next = new Set(prev)
            if (checked) next.add(key)
            else next.delete(key)
            return next
          })
        }

        const selectedExportCount = selConfigs.size + selDomains.size + selHomeFiles.size + selDshFs.size + (includeCredentials ? selCredentials.size : 0)

        const downloadBundle = data => {
          const blob = new Blob([`${JSON.stringify(data.bundle, null, 2)}\n`], { type: 'application/json;charset=utf-8' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = data.filename
          document.body.appendChild(link)
          link.click()
          link.remove()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
        }

        const runExport = async () => {
          setExportNotice(null)
          if (passphrase.length > 0 && passphrase.length < 4) {
            setExportNotice({ tone: 'error', text: t('passphraseTooShort') })
            return
          }
          if (passphrase.length > 0 && passphrase !== passphraseConfirm) {
            setExportNotice({ tone: 'error', text: t('passphraseMismatch') })
            return
          }
          setExporting(true)
          try {
            const data = await apiJson('config-backup/export', {
              method: 'POST',
              body: JSON.stringify({
                configIds: [...selConfigs],
                domainNames: [...selDomains],
                homeFileIds: [...selHomeFiles],
                dshFsPaths: [...selDshFs],
                credentialIds: includeCredentials ? [...selCredentials] : [],
                includeSecrets,
                includeCredentials,
                normalizeHome,
                passphrase,
              }),
            })
            downloadBundle(data)
            const warnings = Array.isArray(data.warnings) ? data.warnings : []
            setExportNotice({
              tone: warnings.length > 0 ? 'warn' : 'success',
              text: tf('exportDone', {
                filename: data.filename,
                size: formatBytes(data.bytes),
                configs: data.stats.configs,
                domains: data.stats.domains,
                files: data.stats.homeFiles,
                dshFs: data.stats.dshFs ?? 0,
              }),
              warnings,
            })
          } catch (error) {
            setExportNotice({ tone: 'error', text: `${t('exportFailed')}: ${error.message}` })
          } finally {
            setExporting(false)
          }
        }

        const post = (path, data) => apiJson('config-backup/' + path, { method: 'POST', body: JSON.stringify(data) })
        const groups = [
          ['config', 'configs', 'Configs'],
          ['domain', 'domains', 'Domains'],
          ['homeFile', 'homeFiles', 'HomeFiles'],
          ['dshFs', 'dshFs', 'DshFs'],
          ['credential', 'credentials', 'Credentials'],
        ]
        const configName = item => item.name && item.name !== item.id ? `${item.name} · ${item.id}` : item.id
        const rowKey = row => `${row.kind}:${row.id}`
        const describe = (kind, group, item) => {
          const id = kind === 'domain' ? item.name : kind === 'dshFs' ? item.relPath : item.id
          const key = rowKey({ kind, id })
          const path = item.relPath && `~/.dsh/${kind === 'dshFs' ? 'fs/' : ''}${item.relPath}`
          const name = kind === 'config' ? configName(item) : [item.plugin, path || id].filter(Boolean).join(' · ')
          const kd = item.keyDiff
          const ts = item.tableSummary
          const removed = ts?.removed || kd?.removedKeys?.length || 0
          const delta = kd || ts
            ? `+${ts?.added ?? kd.addedKeys.length} ~${ts?.modified ?? kd.updatedKeys.length}${removed ? ' -' + removed : ''}`
            : item.lines ? `+${item.added} -${item.removed}` : item.changes?.length ? '~' + (item.changes.length + item.truncated) : ''
          const actionable = item.status === 'modified' || item.status === 'new'
          return { kind, id, key, item, group, name, delta, removed, actionable, label: t('stat' + group) + ' · ' + name }
        }

        const fetchPreview = async (bundle, pass, mode, drifted, fileGeneration) => {
          const version = fileGeneration ?? ++generation.current
          setConfirmation(null)
          setTableMode(mode)
          setPreviewLoading(true)
          setImportError('')
          if (!drifted) setApplyResult(null)
          try {
            const data = await post('preview', { bundle, passphrase: pass, tableMode: mode })
            if (version !== generation.current) return
            if (!data.meta?.reviewId || data.meta.tableMode !== mode || data.meta.credentialMode !== mode) throw new Error()
            const rows = groups.flatMap(([kind, list, group]) => data[list].map(item => describe(kind, group, item)))
            const previous = fileGeneration ? null : lastPreview
            const priorDeletes = new Map(previous?.rows.filter(row => row.removed).map(row => [row.key, row.item.baseSha256]))
            const next = rows.filter(({ key, item, actionable, removed }) => {
              if (!actionable || drifted?.has(key)) return false
              if (!previous) return item.defaultSelected && !removed
              return selection.has(key) && (!removed || priorDeletes.get(key) === item.baseSha256)
            })
            setSelection(new Set(next.map(row => row.key)))
            setLastPreview({ ...data, rows, generation: version, bundle, pass })
            setNeedsUnlock(false)
            setExpanded(new Set(drifted))
            setDriftedKeys(new Set(drifted))
            if (drifted?.size || mode === 'replace') setImportFilter('all')
          } catch (error) {
            if (version !== generation.current) return
            if (error.code === 'PASSPHRASE_REQUIRED' || error.code === 'WRONG_PASSPHRASE') setNeedsUnlock(true)
            setImportError(t('previewFailed'))
          } finally {
            if (version === generation.current) setPreviewLoading(false)
          }
        }

        const handleBackupFile = async file => {
          if (!file || locked.current) return
          const version = ++generation.current
          setImportError('')
          setApplyResult(null)
          setConfirmation(null)
          setLastPreview(null)
          setSelection(new Set())
          setImportFilter('all')
          setRawBundle(null)
          setNeedsUnlock(false)
          setPreviewLoading(true)
          setUnlockPass('')
          setImportFilename(file.name)
          try {
            const parsed = JSON.parse(await file.text())
            if (version !== generation.current) return
            if (!parsed || typeof parsed !== 'object') throw new Error()
            setRawBundle(parsed)
            if (parsed.encrypted === true) setNeedsUnlock(true)
            else await fetchPreview(parsed, '', tableMode, null, version)
          } catch {
            if (version === generation.current) setImportError(t('invalidFile'))
          } finally {
            if (version === generation.current) setPreviewLoading(false)
          }
        }

        const setBusy = busy => {
          locked.current = busy
          setApplying(busy)
        }

        const prepare = async () => {
          if (locked.current || !preview || preview.generation !== generation.current || !selection.size) return
          setBusy(true)
          setImportError('')
          setApplyResult(null)
          setAcknowledged(false)
          try {
            const rows = preview.rows.filter(row => selection.has(row.key))
            const request = {
              bundle: preview.bundle, passphrase: preview.pass, tableMode, reviewId: preview.meta.reviewId,
              selection: rows.map(({ kind, id, item }) => ({ kind, id, baseSha256: item.baseSha256 })),
            }
            const snapshot = isReplace ? await post('export', { ...request, prepareReplacement: true }) : null
            if (preview.generation !== generation.current) return
            if (isReplace && !snapshot?.snapshotToken) throw new Error()
            const missing = new Set(snapshot?.missing)
            const next = new Set(rows.filter(row => !missing.has(row.key)).map(row => row.key))
            request.selection = request.selection.filter(row => next.has(rowKey(row)))
            request.snapshotToken = snapshot?.snapshotToken
            setSelection(next)
            setConfirmation({ preview, rows, request, selection: next, snapshot })
          } catch {
            setImportError(t('snapshotFailed'))
          } finally {
            setBusy(false)
          }
        }

        const runApply = async () => {
          if (locked.current || !preview || preview.generation !== generation.current || confirmation?.preview !== preview
            || confirmation.selection !== selection || !selection.size || (confirmation.snapshot?.separate.length && !acknowledged)) return
          const { request, rows, snapshot } = confirmation
          setConfirmation(null)
          setBusy(true)
          let safetyFile
          try {
            if (snapshot && Object.values(snapshot.stats).some(Boolean)) {
              downloadBundle(snapshot)
              safetyFile = snapshot.filename
            }
          } catch {
            setImportError(t('snapshotFailed'))
            setBusy(false)
            return
          }
          try {
            const result = await post('apply', request)
            const labels = new Map(rows.map(row => [row.key, row.label]))
            const issues = result.results.filter(r => r.status !== 'applied').map(r => ({ ...r, label: labels.get(rowKey(r)) }))
            setApplyResult({ ...result, issues, safetyFile })
            const stale = new Set(issues.filter(r => r.status === 'stale').map(rowKey))
            await Promise.all([loadInventory(), fetchPreview(preview.bundle, preview.pass, tableMode, stale)])
          } catch {
            generation.current++
            setImportError(t('applyFailed'))
          } finally {
            setBusy(false)
          }
        }
        const matchesFilter = item => {
          if (importFilter === 'all') return true
          if (importFilter === 'actionable') return item.status === 'new' || item.status === 'modified'
          if (importFilter === 'uninstalled') return item.status === 'uninstalled' || item.status === 'incompatible'
          return item.status === 'unchanged'
        }

        const toggleExpand = key => {
          setExpanded(prev => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
          })
        }

        const renderDiffLines = (changes, truncated) => h('div', { className: 'cb-diff-box' },
          changes.map((entry, idx) => h('div', { key: `${entry.path}-${idx}`, className: 'cb-diff-line', 'data-kind': entry.kind },
            h('span', null, entry.kind === 'add' ? '+' : entry.kind === 'remove' ? '-' : '~'),
            h('span', { className: 'cb-diff-path' }, entry.path),
            entry.kind === 'change'
              ? h('span', null, `${entry.before} → ${entry.after}`)
              : h('span', null, entry.kind === 'add' ? entry.after : entry.before))),
          truncated > 0 ? h('div', { className: 'cb-note' }, tf('diffTruncated', { n: truncated })) : null)

        const renderTextDiff = (lines, truncated) => h('div', { className: 'cb-diff-box' },
          lines.map((entry, idx) => {
            if (entry.kind === 'gap') {
              return h('div', { key: idx, className: 'cb-diff-line cb-diff-gap', 'data-kind': 'gap' },
                h('span', { className: 'cb-diff-num' }, ''),
                h('span', { className: 'cb-diff-num' }, ''),
                h('span', null, '⋯'),
                h('span', null, entry.line))
            }
            const sign = entry.kind === 'add' ? '+' : entry.kind === 'remove' ? '-' : ' '
            return h('div', { key: idx, className: 'cb-diff-line', 'data-kind': entry.kind },
              h('span', { className: 'cb-diff-num' }, entry.oldLine ?? ''),
              h('span', { className: 'cb-diff-num' }, entry.newLine ?? ''),
              h('span', null, sign),
              h('span', null, entry.line))
          }),
          truncated > 0 ? h('div', { className: 'cb-note' }, tf('diffTruncated', { n: truncated })) : null)

        const renderCredKeyDiff = keyDiff => {
          if (!keyDiff) return null
          const addedKeys = keyDiff.addedKeys ?? []
          const updatedKeys = keyDiff.updatedKeys ?? []
          const removedKeys = keyDiff.removedKeys ?? []
          const preservedKeys = keyDiff.preservedKeys ?? []
          const rows = [
            ...addedKeys.map(key => ({ kind: 'add', sign: '+', key, value: '••••••' })),
            ...updatedKeys.map(key => ({ kind: 'change', sign: '~', key, value: '•••••• → ••••••' })),
            ...removedKeys.map(key => ({ kind: 'remove', sign: '-', key, value: '••••••' })),
          ]
          return h('div', { className: 'cb-diff-box' },
            rows.map(row => h('div', { key: `${row.kind}:${row.key}`, className: 'cb-diff-line', 'data-kind': row.kind },
              h('span', null, row.sign),
              h('span', { className: 'cb-diff-path' }, row.key),
              h('span', null, row.value))),
            preservedKeys.length > 0
              ? h('div', { className: 'cb-note cb-mono' }, tf('credPreservedKeys', {
                n: preservedKeys.length,
                keys: preservedKeys.slice(0, 12).join(', ') + (preservedKeys.length > 12 ? ` …(+${preservedKeys.length - 12})` : ''),
              }))
              : null)
        }

        const renderExportTab = () => {
          if (loadingInv && !inventory) {
            return h('div', { className: 'cb-empty', role: 'status' },
              h(StateDot, { state: 'ongoing', size: 16 }),
              h('p', null, t('loading')))
          }
          if (!inventory) return null
          const showUnencryptedWarn = (includeSecrets || (includeCredentials && selCredentials.size > 0)) && passphrase.length === 0
          const dshFsItems = inventory.dshFs ?? []
          const dshFsGroups = []
          const dshFsGroupMap = new Map()
          for (const item of dshFsItems) {
            let group = dshFsGroupMap.get(item.area)
            if (!group) {
              group = { area: item.area, plugin: item.plugin, items: [], bytes: 0 }
              dshFsGroupMap.set(item.area, group)
              dshFsGroups.push(group)
            }
            group.items.push(item)
            group.bytes += item.bytes
          }

          return h(React.Fragment, null,
            h('div', { className: 'cb-stats' },
              h('div', { className: 'cb-stat' },
                h('span', { className: 'cb-stat-label' }, t('statConfigs')),
                h('span', { className: 'cb-stat-val' }, `${selConfigs.size} / ${inventory.configs.length}`)),
              h('div', { className: 'cb-stat' },
                h('span', { className: 'cb-stat-label' }, t('statDomains')),
                h('span', { className: 'cb-stat-val' }, `${selDomains.size} / ${inventory.domains.length}`)),
              h('div', { className: 'cb-stat' },
                h('span', { className: 'cb-stat-label' }, t('statHomeFiles')),
                h('span', { className: 'cb-stat-val' }, `${selHomeFiles.size} / ${inventory.homeFiles.length}`)),
              h('div', { className: 'cb-stat' },
                h('span', { className: 'cb-stat-label' }, t('statDshFs')),
                h('span', { className: 'cb-stat-val' }, `${selDshFs.size} / ${dshFsItems.length}`)),
              h('div', { className: 'cb-stat' },
                h('span', { className: 'cb-stat-label' }, t('statCredentials')),
                h('span', { className: 'cb-stat-val' }, `${includeCredentials ? selCredentials.size : 0} / ${inventory.credentials.length}`))),

            h('section', { className: 'cb-card' },
              h('div', { className: 'cb-card-head' },
                h('h2', { className: 'cb-card-title' }, t('optionsTitle'))),
              h('div', { className: 'cb-settings' },
                h('div', { className: 'cb-opt' },
                  h('div', { className: 'cb-opt-copy' },
                    h('span', { className: 'cb-opt-label' }, t('optNormalizeHome')),
                    h('span', { className: 'cb-opt-hint' }, t('optNormalizeHomeHint'))),
                  h('label', { className: 'cb-switch-hit' },
                    h(Switch, { checked: normalizeHome, label: t('optNormalizeHome'), onChange: setNormalizeHome }))),
                h('div', { className: 'cb-opt' },
                  h('div', { className: 'cb-opt-copy' },
                    h('span', { className: 'cb-opt-label' }, t('optSecrets')),
                    h('span', { className: 'cb-opt-hint' }, t('optSecretsHint'))),
                  h('label', { className: 'cb-switch-hit' },
                    h(Switch, { checked: includeSecrets, label: t('optSecrets'), onChange: setIncludeSecrets }))),
                h('div', { className: 'cb-opt' },
                  h('div', { className: 'cb-opt-copy' },
                    h('span', { className: 'cb-opt-label' }, t('optCredentials')),
                    h('span', { className: 'cb-opt-hint' }, t('optCredentialsHint'))),
                  h('label', { className: 'cb-switch-hit' },
                    h(Switch, {
                      checked: includeCredentials,
                      label: t('optCredentials'),
                      onChange: next => {
                        setIncludeCredentials(next)
                        if (next) setSelCredentials(new Set(inventory.credentials.map(i => i.id)))
                        else setSelCredentials(new Set())
                      },
                    })))),
              h('div', { className: 'cb-pass-row' },
                h(Input, {
                  type: 'password',
                  value: passphrase,
                  placeholder: t('optPassphrasePlaceholder'),
                  'aria-label': t('optPassphrase'),
                  onChange: event => setPassphrase(event.target.value),
                }),
                passphrase.length > 0
                  ? h(Input, {
                    type: 'password',
                    value: passphraseConfirm,
                    placeholder: t('optPassphraseConfirm'),
                    'aria-label': t('optPassphraseConfirm'),
                    onChange: event => setPassphraseConfirm(event.target.value),
                  })
                  : null),
              showUnencryptedWarn
                ? h('div', { className: 'cb-banner', 'data-tone': 'warn' },
                  h(IconWarningTriangleOutlineRegular, { size: 15 }),
                  h('span', { className: 'cb-banner-text' }, t('unencryptedSecretWarn')))
                : null),

            h('section', { className: 'cb-card' },
              h('div', { className: 'cb-card-head' },
                h('h2', { className: 'cb-card-title' }, t('sectionConfigs')),
                h('div', { className: 'cb-card-actions' },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelConfigs(new Set(inventory.configs.map(i => i.id))) }, t('selectAll')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelConfigs(new Set()) }, t('clearAll')))),
              inventory.configs.length === 0
                ? h('p', { className: 'cb-note' }, t('emptySection'))
                : h('ul', { className: 'cb-list' }, inventory.configs.map(item => {
                  const checked = selConfigs.has(item.id)
                  return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined },
                    h('div', { className: 'cb-row-main' },
                      h(Checkbox, { checked, label: h('span', { className: 'cb-sr-only' }, configName(item)), onChange: next => toggleSet(setSelConfigs, item.id, next) }),
                      h('div', { className: 'cb-row-copy' },
                        h('div', { className: 'cb-row-top' },
                          h('span', { className: 'cb-row-name' }, configName(item)),
                          h(Tag, { tone: 'quiet' }, tf('keysCount', { n: item.keys.length })),
                          item.secretCount > 0 ? h(Tag, { tone: 'warning' }, tf('secretBadge', { n: item.secretCount })) : null),
                        h('div', { className: 'cb-row-sub cb-mono' }, item.keys.join(', '))),
                      h('span', { className: 'cb-note' }, formatBytes(item.bytes))))
                }))),

            h('section', { className: 'cb-card' },
              h('div', { className: 'cb-card-head' },
                h('h2', { className: 'cb-card-title' }, t('sectionDomains')),
                h('div', { className: 'cb-card-actions' },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDomains(new Set(inventory.domains.filter(i => i.defaultSelected).map(i => i.name))) }, t('selectDefault')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDomains(new Set(inventory.domains.filter(i => !i.oversized).map(i => i.name))) }, t('selectAll')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDomains(new Set()) }, t('clearAll')))),
              inventory.domains.length === 0
                ? h('p', { className: 'cb-note' }, t('emptySection'))
                : h('ul', { className: 'cb-list' }, inventory.domains.map(item => {
                  const checked = selDomains.has(item.name)
                  const scopes = [
                    ...(item.hasGlobal ? [t('globalScope')] : []),
                    ...item.includedTables,
                  ]
                  const catKey = item.category === 'plugin' ? 'catPlugin' : item.category === 'host' ? 'catHost' : item.category === 'optional' ? 'catOptional' : 'catOther'
                  return h('li', { key: item.name, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': item.oversized || undefined },
                    h('div', { className: 'cb-row-main' },
                      h(Checkbox, { checked, disabled: item.oversized, label: h('span', { className: 'cb-sr-only' }, item.name), onChange: next => toggleSet(setSelDomains, item.name, next) }),
                      h('div', { className: 'cb-row-copy' },
                        h('div', { className: 'cb-row-top' },
                          h('span', { className: 'cb-row-name' }, item.name),
                          h(Tag, { tone: item.category === 'optional' ? 'outline' : 'quiet' }, t(catKey)),
                          scopes.length > 0 ? h(Tag, { tone: 'quiet' }, scopes.join(' + ')) : null,
                          item.recordCount > 0 ? h(Tag, { tone: 'quiet' }, tf('recordsCount', { n: item.recordCount })) : null,
                          item.oversized ? h(Tag, { tone: 'danger' }, t('oversized')) : null),
                        h('div', { className: 'cb-row-sub' },
                          [
                            item.noteKey ? t(`note_${item.noteKey}`) : null,
                            item.excludedTables.length > 0 ? tf('excludedTables', { list: item.excludedTables.join(', ') }) : null,
                          ].filter(Boolean).join(' · '))),
                      h('span', { className: 'cb-note' }, formatBytes(item.bytes))))
                }))),

            h('section', { className: 'cb-card' },
              h('div', { className: 'cb-card-head' },
                h('h2', { className: 'cb-card-title' }, t('sectionHomeFiles')),
                h('div', { className: 'cb-card-actions' },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelHomeFiles(new Set(inventory.homeFiles.map(i => i.id))) }, t('selectAll')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelHomeFiles(new Set()) }, t('clearAll')))),
              inventory.homeFiles.length === 0
                ? h('p', { className: 'cb-note' }, t('emptySection'))
                : h('ul', { className: 'cb-list' }, inventory.homeFiles.map(item => {
                  const checked = selHomeFiles.has(item.id)
                  return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined },
                    h('div', { className: 'cb-row-main' },
                      h(Checkbox, { checked, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/${item.relPath}`), onChange: next => toggleSet(setSelHomeFiles, item.id, next) }),
                      h('div', { className: 'cb-row-copy' },
                        h('div', { className: 'cb-row-top' },
                          h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/${item.relPath}`),
                          h(Tag, { tone: 'quiet' }, tf('linesCount', { n: item.lines })))),
                      h('span', { className: 'cb-note' }, formatBytes(item.bytes))))
                }))),

            h('section', { className: 'cb-card' },
              h('div', { className: 'cb-card-head' },
                h('h2', { className: 'cb-card-title' }, t('sectionDshFs')),
                h('div', { className: 'cb-card-actions' },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDshFs(new Set(dshFsItems.filter(i => i.defaultSelected).map(i => i.relPath))) }, t('selectDefault')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDshFs(new Set(dshFsItems.filter(i => !i.oversized).map(i => i.relPath))) }, t('selectAll')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setSelDshFs(new Set()) }, t('clearAll')))),
              (inventory.dshFsWarnings ?? []).length > 0
                ? h('div', { className: 'cb-banner', 'data-tone': 'warn' },
                  h(IconWarningTriangleOutlineRegular, { size: 15 }),
                  h('div', { className: 'cb-banner-text' },
                    inventory.dshFsWarnings.map((msg, idx) => h('div', { key: idx }, msg))))
                : null,
              dshFsGroups.length === 0
                ? h('p', { className: 'cb-note' }, t('emptySection'))
                : h('ul', { className: 'cb-list' }, dshFsGroups.map(group => {
                  if (group.items.length === 1) {
                    const item = group.items[0]
                    const checked = selDshFs.has(item.relPath)
                    return h('li', { key: item.relPath, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': item.oversized || undefined },
                      h('div', { className: 'cb-row-main' },
                        h(Checkbox, { checked, disabled: item.oversized, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/fs/${item.relPath}`), onChange: next => toggleSet(setSelDshFs, item.relPath, next) }),
                        h('div', { className: 'cb-row-copy' },
                          h('div', { className: 'cb-row-top' },
                            h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/fs/${item.relPath}`),
                            h(Tag, { tone: 'quiet' }, item.plugin),
                            h(Tag, { tone: 'quiet' }, tf('linesCount', { n: item.lines })),
                            item.oversized ? h(Tag, { tone: 'danger' }, t('dshFsOversized')) : null)),
                        h('span', { className: 'cb-note' }, formatBytes(item.bytes))))
                  }
                  const selectable = group.items.filter(i => !i.oversized)
                  const selectedInGroup = selectable.filter(i => selDshFs.has(i.relPath)).length
                  const groupChecked = selectable.length > 0 && selectedInGroup === selectable.length
                  const groupIndeterminate = selectedInGroup > 0 && selectedInGroup < selectable.length
                  const expKey = `area:${group.area}`
                  const isOpen = expanded.has(expKey)
                  const oversizedCount = group.items.length - selectable.length
                  return h('li', { key: group.area, className: 'cb-row', 'data-selected': selectedInGroup > 0 || undefined, 'data-disabled': selectable.length === 0 || undefined },
                    h('div', { className: 'cb-row-main' },
                      h(Checkbox, {
                        checked: groupChecked,
                        indeterminate: groupIndeterminate,
                        disabled: selectable.length === 0,
                        label: h('span', { className: 'cb-sr-only' }, `~/.dsh/fs/${group.area}/`),
                        onChange: next => {
                          setSelDshFs(prev => {
                            const updated = new Set(prev)
                            for (const entry of selectable) {
                              if (next) updated.add(entry.relPath)
                              else updated.delete(entry.relPath)
                            }
                            return updated
                          })
                        },
                      }),
                      h('div', { className: 'cb-row-copy' },
                        h('div', { className: 'cb-row-top' },
                          h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/fs/${group.area}/`),
                          h(Tag, { tone: 'quiet' }, group.plugin),
                          h(Tag, { tone: 'quiet' }, tf('dshFsFilesCount', { selected: selectedInGroup, total: group.items.length })),
                          oversizedCount > 0 ? h(Tag, { tone: 'danger' }, t('dshFsOversized')) : null)),
                      h('div', { className: 'cb-row-right' },
                        h('span', { className: 'cb-note' }, formatBytes(group.bytes)),
                        h(Button, {
                          size: 'sm',
                          variant: 'ghost',
                          icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                          onClick: () => toggleExpand(expKey),
                        }, isOpen ? t('dshFsHideFiles') : t('dshFsShowFiles')))),
                    isOpen
                      ? h('ul', { className: 'cb-sublist' }, group.items.map(item => {
                        const checked = selDshFs.has(item.relPath)
                        return h('li', { key: item.relPath, className: 'cb-row-main', 'data-disabled': item.oversized || undefined },
                          h(Checkbox, { checked, disabled: item.oversized, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/fs/${item.relPath}`), onChange: next => toggleSet(setSelDshFs, item.relPath, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name cb-mono' }, item.relPath),
                              h(Tag, { tone: 'quiet' }, tf('linesCount', { n: item.lines })),
                              item.oversized ? h(Tag, { tone: 'danger' }, t('dshFsOversized')) : null)),
                          h('span', { className: 'cb-note' }, formatBytes(item.bytes)))
                      }))
                      : null)
                }))),

            includeCredentials
              ? h('section', { className: 'cb-card' },
                h('div', { className: 'cb-card-head' },
                  h('h2', { className: 'cb-card-title' }, t('sectionCredentials'))),
                inventory.credentials.length === 0
                  ? h('p', { className: 'cb-note' }, t('emptySection'))
                  : h('ul', { className: 'cb-list' }, inventory.credentials.map(item => {
                    const checked = selCredentials.has(item.id)
                    return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined },
                      h('div', { className: 'cb-row-main' },
                        h(Checkbox, { checked, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/${item.relPath}`), onChange: next => toggleSet(setSelCredentials, item.id, next) }),
                        h('div', { className: 'cb-row-copy' },
                          h('div', { className: 'cb-row-top' },
                            h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/${item.relPath}`),
                            h(Tag, { tone: 'warning' }, tf('linesCount', { n: item.lines })))),
                        h('span', { className: 'cb-note' }, formatBytes(item.bytes))))
                  })))
              : null,

            exportNotice
              ? h('div', { className: 'cb-banner', 'data-tone': exportNotice.tone, role: exportNotice.tone === 'error' ? 'alert' : 'status' },
                exportNotice.tone === 'error' || exportNotice.tone === 'warn'
                  ? h(IconWarningTriangleOutlineRegular, { size: 15 })
                  : h(IconCheckOutlineRegular, { size: 15 }),
                h('div', { className: 'cb-banner-text' },
                  h('div', null, exportNotice.text),
                  (exportNotice.warnings ?? []).length > 0
                    ? h('div', { className: 'cb-results' },
                      exportNotice.warnings.map((msg, idx) => h('div', { key: idx, className: 'cb-result-line' }, msg)))
                    : null))
              : null)
        }

        const renderRow = ({ key, name, label, item, delta, actionable, removed, kind }) => {
          const checked = selection.has(key)
          const open = expanded.has(key)
          const stale = driftedKeys.has(key)
          const kd = item.keyDiff
          const changes = kd ? kd.addedKeys.length + kd.updatedKeys.length + kd.removedKeys.length
            : item.changes?.length ?? item.lines?.length
          let sub = item.reason
          if (!sub && kind === 'credential') {
            sub = isReplace && kd
              ? tf('credReplaceMeta', { added: kd.addedKeys.length, updated: kd.updatedKeys.length, removed })
              : item.mergeSummary ? tf('credMergeMeta', item.mergeSummary)
                : tf('credMeta', { local: item.currentLines, backup: item.backupLines })
          }
          return h('li', { key, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': !actionable || undefined, 'data-drifted': stale || undefined },
            h('div', { className: 'cb-row-main' },
              h(Checkbox, {
                checked, disabled: applying || !actionable,
                label: h('span', { className: 'cb-sr-only' }, name),
                onChange: next => toggleSet(setSelection, key, next),
              }),
              h('div', { className: 'cb-row-copy' },
                h('div', { className: 'cb-row-top' },
                  h('span', { className: 'cb-row-name' }, removed ? label : name),
                  h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                  stale ? h(Tag, { tone: 'warning' }, t('driftedBadge')) : null,
                  delta ? h(Tag, { tone: 'quiet' }, delta) : null,
                  item.preservedSecrets > 0 ? h(Tag, { tone: 'quiet' }, tf('preservedSecrets', { n: item.preservedSecrets })) : null,
                  item.restartRecommended && actionable ? h(Tag, { tone: 'outline' }, t('restartBadge')) : null),
                sub ? h('div', { className: 'cb-row-sub' }, sub) : null),
              changes || kd?.preservedKeys.length
                ? h('div', { className: 'cb-row-right' },
                  h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(open ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                    onClick: () => toggleExpand(key),
                  }, open ? t('hideDiff') : t('showDiff') + (changes ? ' (' + (changes + (item.truncated || 0)) + ')' : '')))
                : null),
            !open ? null : kd ? renderCredKeyDiff(kd)
              : item.lines ? renderTextDiff(item.lines, item.truncated)
                : item.changes ? renderDiffLines(item.changes, item.truncated) : null)
        }

        const renderImportTab = () => {
          const filtered = (preview?.rows ?? []).filter(row => matchesFilter(row.item))
          const section = (key, rows) => rows.length ? h('section', { key, className: 'cb-card' },
            h('h2', { className: 'cb-card-title' }, t(key)),
            h('ul', { className: 'cb-list' }, rows.map(renderRow))) : null
          return h(React.Fragment, null,
            h('input', {
              ref: fileInputRef,
              type: 'file',
              accept: '.json,application/json',
              style: { display: 'none' },
              onChange: event => {
                const file = event.target.files?.[0]
                event.target.value = ''
                void handleBackupFile(file)
              },
            }),

            !rawBundle
              ? h('div', {
                className: 'cb-dropzone',
                'data-over': dragOver || undefined,
                onClick: () => fileInputRef.current?.click(),
                onDragOver: event => { event.preventDefault(); setDragOver(true) },
                onDragLeave: event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false) },
                onDrop: event => {
                  event.preventDefault()
                  setDragOver(false)
                  const file = event.dataTransfer?.files?.[0]
                  void handleBackupFile(file)
                },
              },
              IconUploadOutlineRegular ? h(IconUploadOutlineRegular, { size: 24 }) : null,
              h('div', { style: { fontWeight: 600 } }, t('dropTitle')),
              h('p', { className: 'cb-note', style: { maxWidth: 460 } }, t('dropHint')),
              h(Button, { variant: 'outline', size: 'sm', onClick: event => { event.stopPropagation(); fileInputRef.current?.click() } }, t('chooseFile')))
              : h('div', { className: 'cb-card' },
                h('div', { className: 'cb-card-head' },
                  h('div', { className: 'cb-row-top' },
                    h('span', { className: 'cb-row-name cb-mono' }, importFilename),
                    preview?.meta?.encrypted || rawBundle?.encrypted ? h(Tag, { tone: 'warning' }, t('encryptedTag')) : null,
                    preview?.meta?.options?.includeSecrets === false ? h(Tag, { tone: 'quiet' }, t('redactedTag')) : null),
                  h('div', { className: 'cb-card-actions' },
                    h(Button, { size: 'sm', variant: 'outline', disabled: applying, onClick: () => fileInputRef.current?.click() }, t('changeFile')))),
                preview?.meta
                  ? h('p', { className: 'cb-note' }, tf('sourceMeta', {
                    profile: preview.meta.source?.profile ?? '?',
                    time: formatTime(preview.meta.exportedAt),
                  }))
                  : null),

            needsUnlock && rawBundle
              ? h('section', { className: 'cb-card' },
                h('div', { className: 'cb-row-top' },
                  h(IconLock, { size: 15 }),
                  h('h2', { className: 'cb-card-title' }, t('encryptedTitle'))),
                h('p', { className: 'cb-note' }, t('encryptedHint')),
                h('div', { className: 'cb-unlock' },
                  h(Input, {
                    type: 'password',
                    className: 'cb-unlock-input',
                    value: unlockPass,
                    disabled: previewLoading,
                    placeholder: t('unlockPlaceholder'),
                    'aria-label': t('unlockPlaceholder'),
                    onChange: event => setUnlockPass(event.target.value),
                    onKeyDown: event => {
                      if (!event.nativeEvent?.isComposing && event.keyCode !== 229 && event.key === 'Enter' && unlockPass && !previewLoading) {
                        void fetchPreview(rawBundle, unlockPass, tableMode)
                      }
                    },
                  }),
                  h(Button, {
                    variant: 'primary',
                    disabled: previewLoading || !unlockPass,
                    onClick: () => void fetchPreview(rawBundle, unlockPass, tableMode),
                  }, previewLoading ? t('unlocking') : t('unlockBtn'))))
              : null,

            importError
              ? h('div', { className: 'cb-banner', 'data-tone': 'error', role: 'alert' },
                h(IconWarningTriangleOutlineRegular, { size: 15 }),
                h('div', { className: 'cb-banner-text' },
                  h('div', null, importError),
                  rawBundle && !needsUnlock ? h(Button, {
                    variant: 'outline', size: 'sm', disabled: applying || previewLoading,
                    onClick: () => void fetchPreview(rawBundle, unlockPass, tableMode),
                  }, t('retry') + ' · ' + modeLabel(tableMode)) : null,
                  lastPreview && lastPreview.meta.tableMode !== tableMode ? h(Button, {
                    variant: 'ghost', size: 'sm', disabled: applying || previewLoading,
                    onClick: () => void fetchPreview(lastPreview.bundle, lastPreview.pass, lastPreview.meta.tableMode),
                  }, t('back') + ' · ' + modeLabel(lastPreview.meta.tableMode)) : null))
              : null,

            applyResult
              ? h('div', { className: 'cb-banner', 'data-tone': applyResult.issues.length ? 'warn' : 'success', role: 'status' },
                h(applyResult.issues.length ? IconWarningTriangleOutlineRegular : IconCheckOutlineRegular, { size: 15 }),
                h('div', { className: 'cb-banner-text' },
                  h('div', null, tf('applyDone', {
                    applied: applyResult.applied,
                    skipped: applyResult.skipped + applyResult.stale,
                    failed: applyResult.failed,
                  })),
                  applyResult.safetyFile ? h('div', null, tf('snapshotStarted', { filename: applyResult.safetyFile })) : null,
                  applyResult.restartRecommended ? h('div', null, tf('restartNotice', { items: applyResult.restartItems.join(', ') })) : null,
                  h('div', { className: 'cb-results' }, applyResult.issues.map(r =>
                    h('div', { key: rowKey(r), className: 'cb-result-line' },
                      h('span', null, r.label),
                      h('span', null, t(r.status === 'stale' ? 'applyStale' : r.status === 'skipped' ? 'skippedHint' : 'failedHint')))))))
              : null,
            previewLoading && !preview
              ? h('div', { className: 'cb-empty', role: 'status' },
                h(StateDot, { state: 'ongoing', size: 16 }),
                h('p', null, t('loading')))
              : null,

            preview
              ? h(React.Fragment, null,
                h('div', { className: 'cb-toolbar' },
                  h('div', { className: 'cb-pills' },
                    [
                      ['all', tf('filterAll', { n: preview.summary.total })],
                      ['actionable', tf('filterActionable', { n: preview.summary.actionable })],
                      ['uninstalled', tf('filterUninstalled', { n: preview.summary.uninstalled + preview.summary.incompatible })],
                      ['unchanged', tf('filterUnchanged', { n: preview.summary.unchanged })],
                    ].map(([id, label]) => h('button', {
                      key: id,
                      type: 'button',
                      className: 'cb-pill',
                      'aria-pressed': importFilter === id,
                      onClick: () => setImportFilter(id),
                    }, label))),
                  h('div', { className: 'cb-mode' },
                    h('span', null, t('tableModeLabel')),
                    h(Button, {
                      ref: modeBtnRef,
                      size: 'sm',
                      variant: 'outline',
                      disabled: previewLoading || applying,
                      'aria-label': t('tableModeLabel'),
                      'aria-haspopup': 'menu',
                      'aria-expanded': modeMenuOpen,
                      onClick: () => setModeMenuOpen(v => !v),
                    },
                    h('span', null, tableMode === 'replace' ? t('tableModeReplace') : t('tableModeMerge')),
                    h(IconChevronDownOutlineRegular, { size: 12 })),
                    Menu
                      ? h(Menu, {
                        open: modeMenuOpen,
                        anchorRef: modeBtnRef,
                        selectedId: tableMode,
                        portal: true,
                        minWidthFromAnchor: true,
                        items: [
                          { id: 'merge', label: t('tableModeMerge') },
                          { id: 'replace', label: t('tableModeReplace') },
                        ],
                        onSelect: nextMode => {
                          setModeMenuOpen(false)
                          if (!locked.current && nextMode !== tableMode) void fetchPreview(rawBundle, unlockPass, nextMode)
                        },
                        onClose: () => setModeMenuOpen(false),
                      })
                      : null,
                    h(Button, {
                      size: 'sm', variant: 'ghost', disabled: applying,
                      onClick: () => void fetchPreview(preview.bundle, preview.pass, tableMode),
                    }, t('retry')),
                    h(Button, {
                      size: 'sm', variant: 'ghost', disabled: applying,
                      onClick: () => setSelection(new Set(preview.rows.filter(r => r.item.defaultSelected && !r.removed).map(r => r.key))),
                    }, t('selectChanged')),
                    h(Button, { size: 'sm', variant: 'ghost', disabled: applying, onClick: () => setSelection(new Set()) }, t('clearAll')))),

                !filtered.length ? h('div', { className: 'cb-empty' }, h('p', null, t('noDiffMatches'))) : null,
                section('pendingDeletes', filtered.filter(row => row.removed)),
                groups.map(([, , group]) => section('section' + group, filtered.filter(row => !row.removed && row.group === group))))
              : null)
        }

        const footerBar = tab === 'export' && inventory
          ? h('div', { className: 'cb-footer-bar' },
            h('span', { className: 'cb-note', role: 'status' },
              tf(passphrase.length ? 'exportEncrypted' : 'exportPlain', { n: selectedExportCount })),
            h(Button, {
              variant: 'primary',
              disabled: exporting || selectedExportCount === 0,
              icon: IconDownloadOutlineRegular ? h(IconDownloadOutlineRegular, { size: 14 }) : null,
              onClick: () => void runExport(),
            }, exporting ? t('exporting') : t('exportBtn')))
          : tab === 'import' && preview
            ? h('div', { className: 'cb-footer-bar' },
              h('span', { className: 'cb-note' }, t('dropHint')),
              h(Button, {
                variant: 'primary', disabled: applying || previewLoading || !selection.size,
                onClick: () => void prepare(),
              }, applying ? t('applying') : tf('applyBtn', { n: selection.size })))
            : null

        return h('div', { className: 'cb-page' },
          h('div', { className: 'cb-scroll' },
            h('div', { className: 'cb-inner' },
            h('header', { className: 'cb-head' },
              h('div', { className: 'cb-head-copy' },
                h('div', { className: 'cb-title-row' },
                  h('h1', { className: 'cb-title' }, t('panel')),
                  inventory?.profile ? h(Tag, { tone: 'quiet' }, tf('profileBadge', { name: inventory.profile })) : null),
                h('p', { className: 'cb-note' }, t('description'))),
              h('div', { className: 'cb-head-actions' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  disabled: loadingInv,
                  icon: h(IconRefreshOutlineRegular, { size: 14 }),
                  onClick: () => void loadInventory(),
                }, loadingInv ? t('refreshing') : t('refresh')))),

            invError
              ? h('div', { className: 'cb-banner', 'data-tone': 'error', role: 'alert' },
                h(IconWarningTriangleOutlineRegular, { size: 15 }),
                h('span', { className: 'cb-banner-text' }, invError))
              : null,

            SegmentedTabs
              ? h(SegmentedTabs, {
                size: 'sm',
                className: 'cb-tabs',
                label: t('panel'),
                value: tab,
                onChange: setTab,
                items: [
                  {
                    id: 'cb-tab-export',
                    panelId: 'cb-panel-export',
                    value: 'export',
                    label: h('span', { className: 'cb-tab-label' }, IconDownloadOutlineRegular ? h(IconDownloadOutlineRegular, { size: 14 }) : null, t('tabExport')),
                  },
                  {
                    id: 'cb-tab-import',
                    panelId: 'cb-panel-import',
                    value: 'import',
                    label: h('span', { className: 'cb-tab-label' }, IconUploadOutlineRegular ? h(IconUploadOutlineRegular, { size: 14 }) : null, t('tabImport')),
                  },
                ],
              })
              : h('div', { className: 'cb-tabs', role: 'tablist', 'aria-label': t('panel') },
                h('button', {
                  id: 'cb-tab-export',
                  type: 'button',
                  role: 'tab',
                  'aria-selected': tab === 'export',
                  'aria-controls': 'cb-panel-export',
                  onClick: () => setTab('export'),
                }, t('tabExport')),
                h('button', {
                  id: 'cb-tab-import',
                  type: 'button',
                  role: 'tab',
                  'aria-selected': tab === 'import',
                  'aria-controls': 'cb-panel-import',
                  onClick: () => setTab('import'),
                }, t('tabImport'))),

            h('div', {
              id: tab === 'export' ? 'cb-panel-export' : 'cb-panel-import',
              role: 'tabpanel',
              'aria-labelledby': tab === 'export' ? 'cb-tab-export' : 'cb-tab-import',
              className: 'cb-tabpanel',
            }, tab === 'export' ? renderExportTab() : renderImportTab()))),
          footerBar,

          confirmation && confirmation.preview === preview && confirmation.selection === selection
            ? (() => {
              const { rows, snapshot } = confirmation
              const separate = new Set(snapshot?.separate)
              const missing = new Set(snapshot?.missing)
              const chosen = rows.filter(row => selection.has(row.key))
              const count = kind => chosen.filter(row => row.kind === kind).length
              const coverage = row => missing.has(row.key) ? 'uncovered'
                : separate.has(row.key) ? 'excluded'
                  : row.item.status === 'new' ? 'noPrior' : 'recoverable'
              return h(Modal, {
                open: true,
                tone: 'warning',
                className: 'cb-confirm-modal',
                contentClassName: 'cb-confirm-body',
                onClose: () => setConfirmation(null),
                title: tf('confirmTitle', { profile: inventory?.profile ?? 'current' }),
                closeLabel: t('cancel'),
                footer: h(React.Fragment, null,
                  h(Button, { variant: 'outline', className: 'cb-modal-cancel', 'data-modal-autofocus': true, onClick: () => setConfirmation(null) }, t('cancel')),
                  h(Button, {
                    variant: 'primary', className: isReplace ? 'cb-confirm cb-danger-btn' : 'cb-confirm',
                    disabled: !selection.size || (separate.size > 0 && !acknowledged), onClick: () => void runApply(),
                  }, isReplace ? tf('confirmReplaceApply', { n: selection.size }) : t('confirmApply'))),
              },
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                h('strong', null, importFilename, ' · ', modeLabel(tableMode)),
                h('p', { style: { margin: 0 } }, tf('confirmBody', {
                  configs: count('config'), domains: count('domain'), files: count('homeFile'),
                  dshFs: count('dshFs'), creds: count('credential'),
                })),
                missing.size ? h('div', { className: 'cb-banner', 'data-tone': 'warn', role: 'alert' },
                  tf('missing', { n: missing.size })) : null,
                snapshot?.warnings.map((msg, index) => h('div', { key: index, className: 'cb-note' }, msg)),
                h('div', { className: 'cb-confirm-items' },
                  h('div', { className: 'cb-confirm-items-head' }, tf('confirmItemsTitle', { n: selection.size })),
                  h('ul', { className: 'cb-confirm-list' },
                    rows.toSorted((a, b) => Number(missing.has(b.key)) - Number(missing.has(a.key)))
                      .map(row => h('li', { key: row.key, className: 'cb-confirm-item' },
                      h('span', { className: 'cb-confirm-name' }, row.label),
                      h('span', { className: 'cb-confirm-tags' },
                        row.delta ? h('span', { className: 'cb-confirm-delta cb-mono' }, row.delta) : null,
                        h(Tag, { tone: missing.has(row.key) ? 'danger' : separate.has(row.key) ? 'warning' : 'quiet' },
                          isReplace ? t(coverage(row)) : statusLabel(row.item.status))))))),
                isReplace && count('domain') ? h('div', { className: 'cb-banner', 'data-tone': 'warn' }, t('confirmReplaceWarn')) : null,
                isReplace ? h('div', { className: 'cb-note' }, t('confirmSnapshotNote')) : null,
                count('credential') ? h('div', { className: 'cb-banner', 'data-tone': 'warn' }, t(isReplace ? 'confirmCredWarn' : 'confirmCredMergeWarn')) : null,
                separate.size ? h(Checkbox, { checked: acknowledged, onChange: setAcknowledged, label: t('confirmSnapshotExcludesCreds') }) : null))
            })()
            : null)
      }

      return { ConfigBackupPage, dispose: disposeLocale }
    }

    return { createConfigBackupPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.cb-page{container-type:inline-size;display:flex;flex-direction:column;height:100%;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.cb-page *,.cb-page *::before,.cb-page *::after{box-sizing:border-box}
.cb-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.cb-scroll{flex:1 1 0;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
.cb-inner,.cb-footer-bar{--cb-gutter:max(clamp(24px,4vw,48px),calc((100cqi - 960px)/2))}
.cb-inner{display:flex;flex-direction:column;gap:18px;width:100%;padding:28px var(--cb-gutter) 24px}
[data-platform=darwin] .cb-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
@media (max-width:768px){.cb-inner,[data-platform=darwin] .cb-inner{--cb-gutter:16px;padding-top:8px}.cb-footer-bar{--cb-gutter:16px}.cb-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px}.cb-head-copy{display:contents}.cb-title-row{grid-column:1;grid-row:1}.cb-head-actions{grid-column:2;grid-row:1}.cb-head-copy>.cb-note{grid-column:1/-1;grid-row:2}.cb-tabs,.cb-tabs [role=tablist]{width:100%}.cb-tabs [role=tab]{flex:1 1 auto;justify-content:center}}
@container (max-width:768px){.cb-inner,.cb-footer-bar{--cb-gutter:16px}}
.cb-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.cb-head-copy{display:flex;flex-direction:column;gap:4px;flex:1;min-width:0}
.cb-title-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.cb-title{margin:0;font-size:20px;line-height:28px;font-weight:600}
.cb-note{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.cb-head-actions,.cb-head-actions button{flex-shrink:0;white-space:nowrap}
.cb-tabs{align-self:flex-start;max-width:100%}
.cb-tab-label{display:inline-flex;align-items:center;gap:6px}
.cb-tabpanel{display:flex;flex-direction:column;gap:18px}
.cb-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
@container (max-width:760px){.cb-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.cb-stat:last-child:nth-child(odd){grid-column:1 / -1}}
.cb-stat{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);min-width:0}
.cb-stat-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.cb-stat-val{font-size:20px;line-height:28px;font-weight:600;font-variant-numeric:tabular-nums}
.cb-banner{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.cb-banner>svg{flex:none;margin-top:2px}
.cb-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
.cb-banner[data-tone=error]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,transparent);background:var(--dsw-alias-interactive-bg-hover-danger)}
.cb-banner[data-tone=warn]{border-color:var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.cb-banner[data-tone=warn]>svg{color:var(--dsw-alias-state-warn-primary)}
.cb-banner[data-tone=success]{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,transparent);background:var(--dsw-alias-state-success-tertiary)}
.cb-banner[data-tone=success]>svg{color:var(--dsw-alias-state-success-primary)}
.cb-card{display:flex;flex-direction:column;gap:12px;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill)}
.cb-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cb-card-title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.cb-card-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cb-settings{display:flex;flex-direction:column}
.cb-opt{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-block:10px}
.cb-opt+.cb-opt{border-top:.5px solid var(--dsw-alias-border-l1)}
.cb-opt-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.cb-opt-label{font-size:13px;font-weight:500}
.cb-opt-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.cb-switch-hit{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:28px;margin:-4px;padding:4px;cursor:pointer;flex:none}
.cb-opt [role=switch]{position:relative;flex:none}
.cb-opt [role=switch]::after{content:"";position:absolute;inset:-6px -4px}
.cb-pass-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:10px}
.cb-pass-row>*,.cb-pass-row input{min-width:0;width:100%}
@container (max-width:640px){.cb-pass-row{grid-template-columns:minmax(0,1fr)}}
.cb-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.cb-sublist{list-style:none;margin:0 0 0 26px;padding:8px 0 0;border-top:.5px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:6px}
@container (max-width:560px){.cb-sublist{margin-left:0}}
.cb-row{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);transition:border-color .15s}
.cb-row[data-selected=true]{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 42%,var(--dsw-alias-border-l2))}
.cb-row[data-disabled=true]{opacity:.68}
.cb-row[data-drifted=true]{border-color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-tertiary) 45%,var(--dsw-alias-bg-base))}
.cb-row-main{display:flex;align-items:flex-start;gap:10px}
.cb-row-main>label{display:inline-flex;align-items:center;justify-content:center;min-width:28px;min-height:28px;margin:-4px 0 -4px -4px;padding:4px;border-radius:var(--dsw-radius-xs,6px);flex:none}
.cb-row-main>label input:not(:checked):not(:indeterminate){border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,var(--dsw-alias-border-l4));background:var(--dsw-alias-bg-base)}
.cb-row-main>.cb-note{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
@media (max-width:600px){.cb-row-main{flex-wrap:wrap}.cb-row-copy{flex:1 1 180px;min-width:0}.cb-row-right,.cb-row-main>.cb-note{margin-left:auto}}
.cb-row-copy{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.cb-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cb-row-name{font-weight:500;word-break:break-word}
.cb-row-sub{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.cb-row-right{display:flex;align-items:center;gap:8px;flex:none}
.cb-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px}
.cb-footer-bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;padding:12px var(--cb-gutter) calc(12px + env(safe-area-inset-bottom,0px));border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.cb-footer-bar>.cb-note{flex:1 1 180px;min-width:0}
.cb-footer-bar>button{margin-inline-start:auto;flex-shrink:0;white-space:nowrap}
.cb-dropzone{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:34px 20px;border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);text-align:center;cursor:pointer;transition:border-color .15s,background-color .15s}
.cb-dropzone[data-over=true]{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}
.cb-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cb-pills{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cb-pill{padding:4px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;transition:background-color .15s,color .15s}
@media (hover:hover){.cb-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.cb-pill[aria-pressed=true]{background:var(--dsw-specific-sidebar-nav-item-active);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));font-weight:500}
.cb-mode{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.cb-danger-btn.cb-danger-btn{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
@media (hover:hover){.cb-danger-btn.cb-danger-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary))}}
.cb-diff-box{margin-left:26px;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block);border:.5px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:4px;max-height:260px;overflow:auto;overscroll-behavior:contain}
@container (max-width:560px){.cb-diff-box{margin-left:0}}
.cb-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.cb-diff-line{display:flex;align-items:baseline;gap:8px;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:16px;white-space:pre-wrap;word-break:break-all}
.cb-diff-line[data-kind=add]{color:var(--dsw-alias-state-success-primary)}
.cb-diff-line[data-kind=remove]{color:var(--dsw-alias-state-error-primary)}
.cb-diff-line[data-kind=change]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.cb-diff-line[data-kind=context]{color:var(--dsw-alias-label-secondary)}
.cb-diff-line[data-kind=gap]{color:var(--dsw-alias-label-tertiary);padding-block:2px;border-block:.5px dashed var(--dsw-alias-border-l1)}
.cb-diff-num{flex:none;min-width:28px;text-align:right;color:var(--dsw-alias-label-tertiary);user-select:none;font-variant-numeric:tabular-nums}
.cb-diff-path{font-weight:500;color:var(--dsw-alias-label-primary)}
.cb-confirm-modal{width:min(580px,100%);max-height:100%}
.cb-confirm-body{min-height:0;overflow-y:auto}
.cb-confirm-items{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.cb-confirm-items-head{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.cb-confirm-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:180px;overflow-y:auto;overscroll-behavior:contain}
.cb-confirm-item{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.cb-confirm-name{flex:1 1 0;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.cb-confirm-tags{display:inline-flex;align-items:center;gap:6px;flex:none}
.cb-confirm-delta{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.cb-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:40px 20px;text-align:center;color:var(--dsw-alias-label-tertiary)}
.cb-unlock{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cb-unlock-input{flex:1 1 240px;min-width:0}
@media (pointer:coarse){
.cb-page button:not([role=switch]),.cb-page [role=tab],.cb-modal-cancel.cb-modal-cancel{min-height:36px}
.cb-page .cb-footer-bar button,.cb-page .cb-unlock button,.cb-confirm.cb-confirm{min-height:40px}
.cb-opt [role=switch]::after{content:"";position:absolute;inset:-8px 0}
.cb-page input,.cb-page textarea,.cb-page select{font-size:16px}
}
@media (prefers-reduced-motion:reduce){.cb-page *,.cb-page *::before,.cb-page *::after{transition:none!important;animation:none!important}}
.cb-results{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.cb-result-line{display:flex;flex-wrap:wrap;overflow-wrap:anywhere;align-items:center;gap:8px;font-size:12px}
` },
    },
  }),
})
