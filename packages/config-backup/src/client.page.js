window.__ModuleLoader__.load({
  id: 'dsh-config-backup',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, Modal, SegmentedTabs, StateDot, Switch, Tag,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconDownloadOutlineRegular, IconInfoOutlineRegular, IconRefreshOutlineRegular,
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
      optNormalizeHome: 'Normalize home paths ({{$HOME}})',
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
      exportDone: 'Exported {filename} ({size}) — {configs} configs, {domains} domains, {files} home files, {dshFs} DSH-FS files.',
      exportFailed: 'Export failed',
      keysCount: '{n} keys',
      secretBadge: '{n} secret',
      globalScope: '全局',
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
      note_sessionIds: 'Contains session IDs; usually unneeded across machines',
      note_taskBoardData: 'Task Board projects, stages, tasks, routines, and settings',
      note_memorialSettings: 'Memorial generator model, prompt, and review settings',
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
      driftedBadge: 'Changed on disk',
      confirmItemsTitle: 'Items to write ({n})',
      confirmItemsMore: '…and {n} more items',
      confirmSnapshotExcludesCreds: 'Automatic safety backup excludes credential files (.credentials.yaml / .env) and plugin secrets. Back them up separately before replacing.',
      applyBtn: 'Apply selected ({n})',
      applying: 'Applying…',
      confirmTitle: 'Apply backup to profile “{profile}”?',
      confirmBody: 'This will update {configs} config overrides, {domains} storage domains, {files} home files, {dshFs} DSH-FS files, and {creds} credential files on this Host.',
      confirmReplaceWarn: 'Replace mode is active: local table records not present in the backup will be deleted.',
      confirmCredWarn: 'Replace mode: credential files (.credentials.yaml / .env) will be overwritten entirely, and local-only keys will be removed.',
      confirmCredMergeWarn: 'Credential files (.credentials.yaml / .env) will be merged by key: backup keys override matching local keys, and local-only keys are kept.',
      confirmApply: 'Apply restore',
      confirmReplaceApply: 'Replace & overwrite {n} items',
      confirmSnapshotNote: 'A safety backup of the affected local items will download before anything is replaced.',
      snapshotSaved: 'Safety backup saved before replace: {filename}',
      snapshotFailed: 'Safety backup failed, nothing was replaced',
      cancel: 'Cancel',
      applyDone: 'Restore finished: {applied} applied, {skipped} skipped, {failed} failed.',
      applyFailed: 'Restore failed',
      applyStale: '{n} item(s) changed on disk after the preview and were skipped. The preview has been refreshed; review it and apply again.',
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
      optNormalizeHome: '主目录路径归一化（{{$HOME}}）',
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
      exportDone: '已导出 {filename}（{size}）：{configs} 项配置、{domains} 个数据域、{files} 个全局文件、{dshFs} 个 DSH-FS 文件。',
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
      note_sessionIds: '包含会话 ID 映射，跨机器迁移通常不需要',
      note_taskBoardData: '任务看板项目、阶段、任务、常用任务与设置',
      note_memorialSettings: '奏折生成模型、自定义提示词与审阅设置',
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
      driftedBadge: '磁盘已变更',
      confirmItemsTitle: '待写入项目（{n}）',
      confirmItemsMore: '…其余 {n} 项未列出',
      confirmSnapshotExcludesCreds: '注意：替换前自动下载的安全备份不包含凭据文件（.credentials.yaml / .env）与插件密钥，如需保留请另行备份。',
      applyBtn: '应用所选恢复 ({n})',
      applying: '正在恢复…',
      confirmTitle: '确认将备份恢复到 “{profile}”？',
      confirmBody: '本次将写入 {configs} 项插件配置、{domains} 个数据域、{files} 个全局文件、{dshFs} 个 DSH-FS 文件和 {creds} 个凭据文件。',
      confirmReplaceWarn: '当前为“完全替换”模式：数据表中未出现在备份里的本机记录将被删除。',
      confirmCredWarn: '完全替换模式：将整体覆盖本机凭据文件（.credentials.yaml / .env），本机独有的键会被删除。',
      confirmCredMergeWarn: '将按键合并凭据文件（.credentials.yaml / .env）：备份中的键覆盖本机同名键，本机独有的键会保留。',
      confirmApply: '确认恢复',
      confirmReplaceApply: '覆盖并替换 {n} 项',
      confirmSnapshotNote: '替换前会先自动下载受影响本机项目的安全备份。',
      snapshotSaved: '替换前已保存安全备份：{filename}',
      snapshotFailed: '安全备份失败，未替换任何内容',
      cancel: '取消',
      applyDone: '恢复完成：成功 {applied} 项，跳过 {skipped} 项，失败 {failed} 项。',
      applyFailed: '恢复失败',
      applyStale: '{n} 项在预览后已被修改，已跳过写入。预览已刷新，请核对后重新恢复。',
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
        const [preview, setPreview] = React.useState(null)
        const [previewLoading, setPreviewLoading] = React.useState(false)
        const [importError, setImportError] = React.useState('')
        const [importFilter, setImportFilter] = React.useState('all')
        const [expanded, setExpanded] = React.useState(() => new Set())
        const [impConfigs, setImpConfigs] = React.useState(() => new Set())
        const [impDomains, setImpDomains] = React.useState(() => new Set())
        const [impHomeFiles, setImpHomeFiles] = React.useState(() => new Set())
        const [impDshFs, setImpDshFs] = React.useState(() => new Set())
        const [impCredentials, setImpCredentials] = React.useState(() => new Set())
        const [confirmOpen, setConfirmOpen] = React.useState(false)
        const [applying, setApplying] = React.useState(false)
        const [applyResult, setApplyResult] = React.useState(null)
        const [driftedKeys, setDriftedKeys] = React.useState(() => new Set())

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

        const fetchPreview = React.useCallback(async (bundleObj, pass, mode, opts = {}) => {
          setPreviewLoading(true)
          setImportError('')
          if (!opts.keepApplyResult) setApplyResult(null)
          try {
            const data = await apiJson('config-backup/preview', {
              method: 'POST',
              body: JSON.stringify({ bundle: bundleObj, passphrase: pass, tableMode: mode }),
            })
            setPreview(data)
            setNeedsUnlock(false)
            setImpConfigs(new Set(data.configs.filter(i => i.defaultSelected).map(i => i.id)))
            setImpDomains(new Set(data.domains.filter(i => i.defaultSelected).map(i => i.name)))
            setImpHomeFiles(new Set(data.homeFiles.filter(i => i.defaultSelected).map(i => i.id)))
            setImpDshFs(new Set((data.dshFs ?? []).filter(i => i.defaultSelected).map(i => i.relPath)))
            setImpCredentials(new Set())
            if (opts.expandKeys && opts.expandKeys.size > 0) setExpanded(new Set(opts.expandKeys))
            else setExpanded(new Set())
            if (!opts.keepApplyResult) setDriftedKeys(new Set())
          } catch (error) {
            if (error.code === 'PASSPHRASE_REQUIRED' || error.code === 'WRONG_PASSPHRASE') {
              setNeedsUnlock(true)
            }
            setImportError(`${t('previewFailed')}: ${error.message}`)
          } finally {
            setPreviewLoading(false)
          }
        }, [])

        const handleBackupFile = async file => {
          if (!file) return
          setImportError('')
          setApplyResult(null)
          setDriftedKeys(new Set())
          setPreview(null)
          setUnlockPass('')
          setImportFilename(file.name)
          let parsed
          try {
            parsed = JSON.parse(await file.text())
          } catch {
            setImportError(t('invalidFile'))
            setRawBundle(null)
            setNeedsUnlock(false)
            return
          }
          setRawBundle(parsed)
          if (parsed?.encrypted === true) {
            setNeedsUnlock(true)
            return
          }
          setNeedsUnlock(false)
          await fetchPreview(parsed, '', tableMode)
        }

        const handleTableModeChange = async nextMode => {
          setTableMode(nextMode)
          if (rawBundle && preview) {
            await fetchPreview(rawBundle, unlockPass, nextMode)
          }
        }

        const selectedImportCount = impConfigs.size + impDomains.size + impHomeFiles.size + impDshFs.size + impCredentials.size
        const isReplace = tableMode === 'replace'
        const replaceCount = !preview ? 0
          : preview.configs.filter(i => impConfigs.has(i.id) && i.status === 'modified').length
            + preview.homeFiles.filter(i => impHomeFiles.has(i.id) && i.status === 'modified').length
            + (preview.dshFs ?? []).filter(i => impDshFs.has(i.relPath) && i.status === 'modified').length
            + (preview.credentials ?? []).filter(i => impCredentials.has(i.id) && i.status === 'modified').length
            + preview.domains.filter(i => impDomains.has(i.name)).reduce((n, i) => n + (i.tableSummary
              ? i.tableSummary.modified + i.tableSummary.removed
              : i.status === 'modified' ? 1 : 0), 0)

        const runApply = async () => {
          if (!rawBundle) return
          setConfirmOpen(false)
          setApplying(true)
          setImportError('')
          let safetyFile = null
          if (isReplace) {
            try {
              const snapshot = await apiJson('config-backup/export', {
                method: 'POST',
                body: JSON.stringify({
                  configIds: [...impConfigs],
                  domainNames: [...impDomains],
                  homeFileIds: [...impHomeFiles],
                  dshFsPaths: [...impDshFs],
                  credentialIds: [],
                  includeSecrets: false,
                  includeCredentials: false,
                  normalizeHome: true,
                  passphrase: '',
                }),
              })
              downloadBundle(snapshot)
              safetyFile = snapshot.filename
            } catch (error) {
              setImportError(`${t('snapshotFailed')}: ${error.message}`)
              setApplying(false)
              return
            }
          }
          try {
            const result = await apiJson('config-backup/apply', {
              method: 'POST',
              body: JSON.stringify({
                bundle: rawBundle,
                passphrase: unlockPass,
                tableMode,
                configIds: [...impConfigs],
                domainNames: [...impDomains],
                homeFileIds: [...impHomeFiles],
                dshFsPaths: [...impDshFs],
                credentialIds: [...impCredentials],
                expectedHashes: {
                  homeFiles: Object.fromEntries((preview?.homeFiles ?? [])
                    .filter(i => impHomeFiles.has(i.id) && Object.hasOwn(i, 'baseSha256'))
                    .map(i => [i.id, i.baseSha256])),
                  dshFs: Object.fromEntries((preview?.dshFs ?? [])
                    .filter(i => impDshFs.has(i.relPath) && Object.hasOwn(i, 'baseSha256'))
                    .map(i => [i.relPath, i.baseSha256])),
                  credentials: Object.fromEntries((preview?.credentials ?? [])
                    .filter(i => impCredentials.has(i.id) && Object.hasOwn(i, 'baseSha256'))
                    .map(i => [i.id, i.baseSha256])),
                },
              }),
            })
            setApplyResult({ ...result, safetyFile })
            const staleRows = (result.results ?? []).filter(r => r.status === 'stale')
            const nextDrifted = new Set(staleRows.map(r => `${r.kind}:${r.id}`))
            const expandDrifted = new Set(staleRows.map(r => (
              r.kind === 'homeFile'
                ? `file:${r.id}`
                : r.kind === 'dshFs'
                  ? `dshfs:${r.id}`
                  : r.kind === 'credential'
                    ? `cred:${r.id}`
                    : ''
            )).filter(Boolean))
            setDriftedKeys(nextDrifted)
            await Promise.all([
              loadInventory(),
              fetchPreview(rawBundle, unlockPass, tableMode, { keepApplyResult: true, expandKeys: expandDrifted }),
            ])
          } catch (error) {
            setImportError(`${t('applyFailed')}: ${error.message}`)
          } finally {
            setApplying(false)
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
                  h(Switch, { checked: normalizeHome, label: t('optNormalizeHome'), onChange: setNormalizeHome })),
                h('div', { className: 'cb-opt' },
                  h('div', { className: 'cb-opt-copy' },
                    h('span', { className: 'cb-opt-label' }, t('optSecrets')),
                    h('span', { className: 'cb-opt-hint' }, t('optSecretsHint'))),
                  h(Switch, { checked: includeSecrets, label: t('optSecrets'), onChange: setIncludeSecrets })),
                h('div', { className: 'cb-opt' },
                  h('div', { className: 'cb-opt-copy' },
                    h('span', { className: 'cb-opt-label' }, t('optCredentials')),
                    h('span', { className: 'cb-opt-hint' }, t('optCredentialsHint'))),
                  h(Switch, {
                    checked: includeCredentials,
                    label: t('optCredentials'),
                    onChange: next => {
                      setIncludeCredentials(next)
                      if (next) setSelCredentials(new Set(inventory.credentials.map(i => i.id)))
                      else setSelCredentials(new Set())
                    },
                  }))),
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
                      h(Checkbox, { checked, label: h('span', { className: 'cb-sr-only' }, item.id), onChange: next => toggleSet(setSelConfigs, item.id, next) }),
                      h('div', { className: 'cb-row-copy' },
                        h('div', { className: 'cb-row-top' },
                          h('span', { className: 'cb-row-name' }, item.id),
                          h(Tag, { tone: 'quiet' }, tf('keysCount', { n: item.keys.length })),
                          item.secretCount > 0 ? h(Tag, { tone: 'warning' }, tf('secretBadge', { n: item.secretCount })) : null),
                        h('div', { className: 'cb-row-sub cb-mono' }, `${item.name} · ${item.keys.join(', ')}`)),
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
                  const expKey = `area:${group.area}`
                  const isOpen = expanded.has(expKey)
                  const oversizedCount = group.items.length - selectable.length
                  return h('li', { key: group.area, className: 'cb-row', 'data-selected': selectedInGroup > 0 || undefined, 'data-disabled': selectable.length === 0 || undefined },
                    h('div', { className: 'cb-row-main' },
                      h(Checkbox, {
                        checked: groupChecked,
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
              : null,

            h('div', { className: 'cb-footer-bar' },
              h('span', { className: 'cb-note', role: 'status' },
                tf(passphrase.length ? 'exportEncrypted' : 'exportPlain', { n: selectedExportCount })),
              h(Button, {
                variant: 'primary',
                disabled: exporting || selectedExportCount === 0,
                icon: IconDownloadOutlineRegular ? h(IconDownloadOutlineRegular, { size: 14 }) : null,
                onClick: () => void runExport(),
              }, exporting ? t('exporting') : t('exportBtn'))))
        }

        const renderImportTab = () => {
          const filteredConfigs = (preview?.configs ?? []).filter(matchesFilter)
          const filteredDomains = (preview?.domains ?? []).filter(matchesFilter)
          const filteredHomeFiles = (preview?.homeFiles ?? []).filter(matchesFilter)
          const filteredDshFs = (preview?.dshFs ?? []).filter(matchesFilter)
          const filteredCredentials = (preview?.credentials ?? []).filter(matchesFilter)
          const totalFiltered = filteredConfigs.length + filteredDomains.length + filteredHomeFiles.length + filteredDshFs.length + filteredCredentials.length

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
                    h(Button, { size: 'sm', variant: 'outline', onClick: () => fileInputRef.current?.click() }, t('changeFile')))),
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
                    placeholder: t('unlockPlaceholder'),
                    'aria-label': t('unlockPlaceholder'),
                    onChange: event => setUnlockPass(event.target.value),
                    onKeyDown: event => {
                      if (!event.nativeEvent?.isComposing && event.keyCode !== 229 && event.key === 'Enter' && unlockPass) {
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
                h('span', { className: 'cb-banner-text' }, importError))
              : null,

            applyResult
              ? h('div', { className: 'cb-banner', 'data-tone': applyResult.failed > 0 || applyResult.stale > 0 ? 'warn' : 'success', role: 'status' },
                applyResult.failed > 0 || applyResult.stale > 0
                  ? h(IconWarningTriangleOutlineRegular, { size: 15 })
                  : h(IconCheckOutlineRegular, { size: 15 }),
                h('div', { className: 'cb-banner-text' },
                  h('div', null, tf('applyDone', {
                    applied: applyResult.applied,
                    skipped: applyResult.skipped,
                    failed: applyResult.failed,
                  })),
                  applyResult.stale > 0
                    ? h('div', { style: { marginTop: 4 } }, tf('applyStale', { n: applyResult.stale }))
                    : null,
                  applyResult.safetyFile
                    ? h('div', { style: { marginTop: 4 } }, tf('snapshotSaved', { filename: applyResult.safetyFile }))
                    : null,
                  applyResult.restartRecommended
                    ? h('div', { style: { marginTop: 4 } }, tf('restartNotice', { items: applyResult.restartItems.join(', ') }))
                    : null,
                  applyResult.results.some(r => r.status === 'failed' || r.status === 'stale')
                    ? h('div', { className: 'cb-results' },
                      applyResult.results.filter(r => r.status === 'failed' || r.status === 'stale').map(r =>
                        h('div', { key: `${r.kind}:${r.id}`, className: 'cb-result-line' },
                          h(Tag, { tone: r.status === 'stale' ? 'warning' : 'danger' }, r.id),
                          h('span', null, r.message))))
                    : null))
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
                          if (nextMode !== tableMode) void handleTableModeChange(nextMode)
                        },
                        onClose: () => setModeMenuOpen(false),
                      })
                      : null,
                    h(Button, {
                      size: 'sm',
                      variant: 'ghost',
                      onClick: () => {
                        setImpConfigs(new Set(preview.configs.filter(i => i.defaultSelected).map(i => i.id)))
                        setImpDomains(new Set(preview.domains.filter(i => i.defaultSelected).map(i => i.name)))
                        setImpHomeFiles(new Set(preview.homeFiles.filter(i => i.defaultSelected).map(i => i.id)))
                        setImpDshFs(new Set((preview.dshFs ?? []).filter(i => i.defaultSelected).map(i => i.relPath)))
                      },
                    }, t('selectChanged')),
                    h(Button, {
                      size: 'sm',
                      variant: 'ghost',
                      onClick: () => {
                        setImpConfigs(new Set())
                        setImpDomains(new Set())
                        setImpHomeFiles(new Set())
                        setImpDshFs(new Set())
                        setImpCredentials(new Set())
                      },
                    }, t('clearAll')))),

                totalFiltered === 0
                  ? h('div', { className: 'cb-empty' }, h('p', null, t('noDiffMatches')))
                  : null,

                filteredConfigs.length > 0
                  ? h('section', { className: 'cb-card' },
                    h('h2', { className: 'cb-card-title' }, t('sectionConfigs')),
                    h('ul', { className: 'cb-list' }, filteredConfigs.map(item => {
                      const disabled = item.status === 'uninstalled' || item.status === 'incompatible'
                      const checked = !disabled && impConfigs.has(item.id)
                      const expKey = `cfg:${item.id}`
                      const isOpen = expanded.has(expKey)
                      return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': disabled || undefined },
                        h('div', { className: 'cb-row-main' },
                          h(Checkbox, { checked, disabled, label: h('span', { className: 'cb-sr-only' }, item.id), onChange: next => toggleSet(setImpConfigs, item.id, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name' }, item.id),
                              h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                              item.preservedSecrets > 0 ? h(Tag, { tone: 'quiet' }, tf('preservedSecrets', { n: item.preservedSecrets })) : null),
                            h('div', { className: 'cb-row-sub cb-mono' }, item.reason ? `${item.name} · ${item.reason}` : item.name)),
                          item.changes.length > 0
                            ? h('div', { className: 'cb-row-right' },
                              h(Button, {
                                size: 'sm',
                                variant: 'ghost',
                                icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                                onClick: () => toggleExpand(expKey),
                              }, isOpen ? t('hideDiff') : `${t('showDiff')} (${item.changes.length + item.truncated})`))
                            : null),
                        isOpen && item.changes.length > 0 ? renderDiffLines(item.changes, item.truncated) : null)
                    })))
                  : null,

                filteredDomains.length > 0
                  ? h('section', { className: 'cb-card' },
                    h('h2', { className: 'cb-card-title' }, t('sectionDomains')),
                    h('ul', { className: 'cb-list' }, filteredDomains.map(item => {
                      const disabled = item.status === 'uninstalled' || item.status === 'incompatible'
                      const checked = !disabled && impDomains.has(item.name)
                      const expKey = `dom:${item.name}`
                      const isOpen = expanded.has(expKey)
                      const ts = item.tableSummary
                      const tableDelta = ts && (ts.added || ts.modified || ts.removed)
                        ? `+${ts.added} ~${ts.modified}${ts.removed ? ` -${ts.removed}` : ''}`
                        : null
                      return h('li', { key: item.name, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': disabled || undefined },
                        h('div', { className: 'cb-row-main' },
                          h(Checkbox, { checked, disabled, label: h('span', { className: 'cb-sr-only' }, item.name), onChange: next => toggleSet(setImpDomains, item.name, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name' }, item.name),
                              h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                              tableDelta ? h(Tag, { tone: 'quiet' }, tableDelta) : null,
                              item.restartRecommended && !disabled ? h(Tag, { tone: 'outline' }, t('restartBadge')) : null),
                            item.reason ? h('div', { className: 'cb-row-sub' }, item.reason) : null),
                          item.changes.length > 0
                            ? h('div', { className: 'cb-row-right' },
                              h(Button, {
                                size: 'sm',
                                variant: 'ghost',
                                icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                                onClick: () => toggleExpand(expKey),
                              }, isOpen ? t('hideDiff') : `${t('showDiff')} (${item.changes.length + item.truncated})`))
                            : null),
                        isOpen && item.changes.length > 0 ? renderDiffLines(item.changes, item.truncated) : null)
                    })))
                  : null,

                filteredHomeFiles.length > 0
                  ? h('section', { className: 'cb-card' },
                    h('h2', { className: 'cb-card-title' }, t('sectionHomeFiles')),
                    h('ul', { className: 'cb-list' }, filteredHomeFiles.map(item => {
                      const checked = impHomeFiles.has(item.id)
                      const expKey = `file:${item.id}`
                      const isOpen = expanded.has(expKey)
                      const isDrifted = driftedKeys.has(`homeFile:${item.id}`)
                      return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined, 'data-drifted': isDrifted || undefined },
                        h('div', { className: 'cb-row-main' },
                          h(Checkbox, { checked, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/${item.relPath}`), onChange: next => toggleSet(setImpHomeFiles, item.id, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/${item.relPath}`),
                              h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                              isDrifted ? h(Tag, { tone: 'warning' }, t('driftedBadge')) : null,
                              item.added || item.removed ? h(Tag, { tone: 'quiet' }, `+${item.added} -${item.removed}`) : null)),
                          item.lines.length > 0
                            ? h('div', { className: 'cb-row-right' },
                              h(Button, {
                                size: 'sm',
                                variant: 'ghost',
                                icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                                onClick: () => toggleExpand(expKey),
                              }, isOpen ? t('hideDiff') : t('showDiff')))
                            : null),
                        isOpen && item.lines.length > 0 ? renderTextDiff(item.lines, item.truncated) : null)
                    })))
                  : null,

                filteredDshFs.length > 0
                  ? h('section', { className: 'cb-card' },
                    h('h2', { className: 'cb-card-title' }, t('sectionDshFs')),
                    h('ul', { className: 'cb-list' }, filteredDshFs.map(item => {
                      const disabled = item.status === 'uninstalled' || item.status === 'incompatible'
                      const checked = !disabled && impDshFs.has(item.relPath)
                      const expKey = `dshfs:${item.relPath}`
                      const isOpen = expanded.has(expKey)
                      const isDrifted = driftedKeys.has(`dshFs:${item.relPath}`)
                      return h('li', { key: item.relPath, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': disabled || undefined, 'data-drifted': isDrifted || undefined },
                        h('div', { className: 'cb-row-main' },
                          h(Checkbox, { checked, disabled, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/fs/${item.relPath}`), onChange: next => toggleSet(setImpDshFs, item.relPath, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/fs/${item.relPath}`),
                              h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                              isDrifted ? h(Tag, { tone: 'warning' }, t('driftedBadge')) : null,
                              item.plugin && item.plugin !== 'unknown' ? h(Tag, { tone: 'quiet' }, item.plugin) : null,
                              item.added || item.removed ? h(Tag, { tone: 'quiet' }, `+${item.added} -${item.removed}`) : null),
                            item.reason ? h('div', { className: 'cb-row-sub' }, item.reason) : null),
                          item.lines.length > 0
                            ? h('div', { className: 'cb-row-right' },
                              h(Button, {
                                size: 'sm',
                                variant: 'ghost',
                                icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                                onClick: () => toggleExpand(expKey),
                              }, isOpen ? t('hideDiff') : t('showDiff')))
                            : null),
                        isOpen && item.lines.length > 0 ? renderTextDiff(item.lines, item.truncated) : null)
                    })))
                  : null,

                filteredCredentials.length > 0
                  ? h('section', { className: 'cb-card' },
                    h('h2', { className: 'cb-card-title' }, t('sectionCredentials')),
                    h('ul', { className: 'cb-list' }, filteredCredentials.map(item => {
                      const disabled = item.status === 'incompatible'
                      const checked = !disabled && impCredentials.has(item.id)
                      const expKey = `cred:${item.id}`
                      const isOpen = expanded.has(expKey)
                      const isDrifted = driftedKeys.has(`credential:${item.id}`)
                      const kd = item.keyDiff
                      const keyChangesCount = kd
                        ? (kd.addedKeys?.length ?? 0) + (kd.updatedKeys?.length ?? 0) + (kd.removedKeys?.length ?? 0)
                        : 0
                      const hasKeyDiff = Boolean(kd && (keyChangesCount > 0 || (kd.preservedKeys?.length ?? 0) > 0))
                      const credSub = item.reason
                        ? item.reason
                        : item.mode === 'replace' && kd
                          ? tf('credReplaceMeta', {
                            added: kd.addedKeys?.length ?? 0,
                            updated: kd.updatedKeys?.length ?? 0,
                            removed: kd.removedKeys?.length ?? 0,
                          })
                          : item.mergeSummary
                            ? tf('credMergeMeta', item.mergeSummary)
                            : tf('credMeta', { local: item.currentLines, backup: item.backupLines })
                      return h('li', { key: item.id, className: 'cb-row', 'data-selected': checked || undefined, 'data-disabled': disabled || undefined, 'data-drifted': isDrifted || undefined },
                        h('div', { className: 'cb-row-main' },
                          h(Checkbox, { checked, disabled, label: h('span', { className: 'cb-sr-only' }, `~/.dsh/${item.relPath}`), onChange: next => toggleSet(setImpCredentials, item.id, next) }),
                          h('div', { className: 'cb-row-copy' },
                            h('div', { className: 'cb-row-top' },
                              h('span', { className: 'cb-row-name cb-mono' }, `~/.dsh/${item.relPath}`),
                              h(Tag, { tone: statusTagTone(item.status) }, statusLabel(item.status)),
                              isDrifted ? h(Tag, { tone: 'warning' }, t('driftedBadge')) : null,
                              kd && keyChangesCount > 0
                                ? h(Tag, { tone: 'quiet' }, `+${kd.addedKeys?.length ?? 0} ~${kd.updatedKeys?.length ?? 0}${kd.removedKeys?.length ? ` -${kd.removedKeys.length}` : ''}`)
                                : null),
                            h('div', { className: 'cb-row-sub' }, credSub)),
                          hasKeyDiff
                            ? h('div', { className: 'cb-row-right' },
                              h(Button, {
                                size: 'sm',
                                variant: 'ghost',
                                icon: h(isOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 13 }),
                                onClick: () => toggleExpand(expKey),
                              }, isOpen ? t('hideDiff') : `${t('showDiff')}${keyChangesCount > 0 ? ` (${keyChangesCount})` : ''}`))
                            : null),
                        isOpen && hasKeyDiff ? renderCredKeyDiff(kd) : null)
                    })))
                  : null,

                h('div', { className: 'cb-footer-bar' },
                  h('span', { className: 'cb-note' },
                    h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                      h(IconInfoOutlineRegular, { size: 14 }),
                      t('dropHint'))),
                  h(Button, {
                    variant: 'primary',
                    disabled: applying || previewLoading || selectedImportCount === 0,
                    onClick: () => setConfirmOpen(true),
                  }, applying ? t('applying') : tf('applyBtn', { n: selectedImportCount }))))
              : null)
        }

        return h('div', { className: 'cb-page' },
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
            }, tab === 'export' ? renderExportTab() : renderImportTab())),

          confirmOpen
            ? (() => {
              const confirmItems = []
              for (const item of preview?.configs ?? []) {
                if (!impConfigs.has(item.id)) continue
                const totalChanges = (item.changes?.length ?? 0) + (item.truncated ?? 0)
                confirmItems.push({ key: `cfg:${item.id}`, label: item.id, status: item.status, delta: totalChanges > 0 ? `~${totalChanges}` : '' })
              }
              for (const item of preview?.domains ?? []) {
                if (!impDomains.has(item.name)) continue
                const ts = item.tableSummary
                const delta = ts && (ts.added || ts.modified || ts.removed)
                  ? `+${ts.added} ~${ts.modified}${ts.removed ? ` -${ts.removed}` : ''}`
                  : ''
                confirmItems.push({ key: `dom:${item.name}`, label: item.name, status: item.status, delta })
              }
              for (const item of preview?.homeFiles ?? []) {
                if (!impHomeFiles.has(item.id)) continue
                confirmItems.push({ key: `file:${item.id}`, label: `~/.dsh/${item.relPath}`, status: item.status, delta: item.added || item.removed ? `+${item.added} -${item.removed}` : '' })
              }
              for (const item of preview?.dshFs ?? []) {
                if (!impDshFs.has(item.relPath)) continue
                confirmItems.push({ key: `dshfs:${item.relPath}`, label: `~/.dsh/fs/${item.relPath}`, status: item.status, delta: item.added || item.removed ? `+${item.added} -${item.removed}` : '' })
              }
              for (const item of preview?.credentials ?? []) {
                if (!impCredentials.has(item.id)) continue
                const kd = item.keyDiff
                const delta = kd
                  ? `+${kd.addedKeys?.length ?? 0} ~${kd.updatedKeys?.length ?? 0}${kd.removedKeys?.length ? ` -${kd.removedKeys.length}` : ''}`
                  : ''
                confirmItems.push({ key: `cred:${item.id}`, label: `~/.dsh/${item.relPath}`, status: item.status, delta })
              }
              const visibleConfirm = confirmItems.slice(0, 12)
              const extraConfirm = Math.max(0, confirmItems.length - visibleConfirm.length)
              return h(Modal, {
                open: true,
                tone: 'warning',
                className: 'cb-confirm-modal',
                contentClassName: 'cb-confirm-body',
                onClose: () => setConfirmOpen(false),
                title: tf('confirmTitle', { profile: inventory?.profile ?? 'current' }),
                closeLabel: t('cancel'),
                footer: h(React.Fragment, null,
                  h(Button, { variant: 'outline', className: 'cb-modal-cancel', 'data-modal-autofocus': true, onClick: () => setConfirmOpen(false) }, t('cancel')),
                  h(Button, { variant: 'primary', className: isReplace ? 'cb-confirm cb-danger-btn' : 'cb-confirm', onClick: () => void runApply() }, isReplace ? tf('confirmReplaceApply', { n: replaceCount }) : t('confirmApply'))),
              },
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                h('p', { style: { margin: 0 } }, tf('confirmBody', {
                  configs: impConfigs.size,
                  domains: impDomains.size,
                  files: impHomeFiles.size,
                  dshFs: impDshFs.size,
                  creds: impCredentials.size,
                })),
                confirmItems.length > 0
                  ? h('div', { className: 'cb-confirm-items' },
                    h('div', { className: 'cb-confirm-items-head' }, tf('confirmItemsTitle', { n: confirmItems.length })),
                    h('ul', { className: 'cb-confirm-list' },
                      visibleConfirm.map(entry => h('li', { key: entry.key, className: 'cb-confirm-item' },
                        h('span', { className: 'cb-confirm-name cb-mono' }, entry.label),
                        h('span', { className: 'cb-confirm-tags' },
                          entry.delta ? h('span', { className: 'cb-confirm-delta cb-mono' }, entry.delta) : null,
                          h(Tag, { tone: statusTagTone(entry.status) }, statusLabel(entry.status)))))),
                    extraConfirm > 0 ? h('div', { className: 'cb-note' }, tf('confirmItemsMore', { n: extraConfirm })) : null)
                  : null,
                tableMode === 'replace' && impDomains.size > 0
                  ? h('div', { className: 'cb-banner', 'data-tone': 'warn' },
                    h(IconWarningTriangleOutlineRegular, { size: 15 }),
                    h('span', { className: 'cb-banner-text' }, t('confirmReplaceWarn')))
                  : null,
                isReplace
                  ? h('div', { className: 'cb-banner' },
                    h(IconInfoOutlineRegular, { size: 15 }),
                    h('span', { className: 'cb-banner-text' }, t('confirmSnapshotNote')))
                  : null,
                impCredentials.size > 0 && isReplace
                  ? h('div', { className: 'cb-banner', 'data-tone': 'warn' },
                    h(IconWarningTriangleOutlineRegular, { size: 15 }),
                    h('span', { className: 'cb-banner-text' }, t('confirmSnapshotExcludesCreds')))
                  : null,
                impCredentials.size > 0 && isReplace
                  ? h('div', { className: 'cb-banner', 'data-tone': 'warn' },
                    h(IconWarningTriangleOutlineRegular, { size: 15 }),
                    h('span', { className: 'cb-banner-text' }, t('confirmCredWarn')))
                  : null,
                impCredentials.size > 0 && !isReplace
                  ? h('div', { className: 'cb-banner' },
                    h(IconInfoOutlineRegular, { size: 15 }),
                    h('span', { className: 'cb-banner-text' }, t('confirmCredMergeWarn')))
                  : null))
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
.cb-page{container-type:inline-size;height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.cb-page *,.cb-page *::before,.cb-page *::after{box-sizing:border-box}
.cb-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.cb-inner{--cb-gutter:max(clamp(24px,4vw,48px),calc((100cqi - 960px)/2));display:flex;flex-direction:column;gap:18px;width:100%;padding:28px var(--cb-gutter) 0}
[data-platform=darwin] .cb-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
@media (max-width:768px){.cb-inner,[data-platform=darwin] .cb-inner{--cb-gutter:16px;padding-top:8px}.cb-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px}.cb-head-copy{display:contents}.cb-title-row{grid-column:1;grid-row:1}.cb-head-actions{grid-column:2;grid-row:1}.cb-head-copy>.cb-note{grid-column:1/-1;grid-row:2}.cb-tabs,.cb-tabs [role=tablist]{width:100%}.cb-tabs [role=tab]{flex:1 1 auto;justify-content:center}}
@container (max-width:768px){.cb-inner,[data-platform=darwin] .cb-inner{--cb-gutter:16px;padding-top:8px}}
.cb-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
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
.cb-opt [role=switch]{position:relative;flex:none}
.cb-pass-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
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
.cb-row-main>.cb-note{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
@media (max-width:600px){.cb-row-main{flex-wrap:wrap}.cb-row-copy{flex:1 1 180px}.cb-row-right,.cb-row-main>.cb-note{margin-left:auto}}
.cb-row-copy{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.cb-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cb-row-name{font-weight:500;word-break:break-word}
.cb-row-sub{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.cb-row-right{display:flex;align-items:center;gap:8px;flex:none}
.cb-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px}
.cb-footer-bar{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;margin-inline:calc(-1 * var(--cb-gutter));padding:12px var(--cb-gutter) calc(12px + env(safe-area-inset-bottom,0px));border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);position:sticky;bottom:0;z-index:2}
.cb-footer-bar>.cb-note{flex:1 1 180px;min-width:0}
.cb-footer-bar>button{margin-inline-start:auto;flex-shrink:0;white-space:nowrap}
.cb-tabpanel>:last-child:not(.cb-footer-bar){margin-bottom:24px}
.cb-dropzone{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:34px 20px;border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);text-align:center;cursor:pointer;transition:border-color .15s,background-color .15s}
.cb-dropzone[data-over=true]{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}
.cb-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cb-pills{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cb-pill{padding:4px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;transition:background-color .15s,color .15s}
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
.cb-diff-line[data-kind=change]{color:var(--dsw-alias-state-warn-primary)}
.cb-diff-line[data-kind=context]{color:var(--dsw-alias-label-secondary)}
.cb-diff-line[data-kind=gap]{color:var(--dsw-alias-label-tertiary);padding-block:2px;border-block:.5px dashed var(--dsw-alias-border-l1)}
.cb-diff-num{flex:none;min-width:28px;text-align:right;color:var(--dsw-alias-label-tertiary);user-select:none;font-variant-numeric:tabular-nums}
.cb-diff-path{font-weight:500;color:var(--dsw-alias-label-primary)}
.cb-confirm-modal{width:min(580px,100%);max-height:100%}
.cb-confirm-body{min-height:0;overflow-y:auto}
.cb-confirm-items{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.cb-confirm-items-head{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.cb-confirm-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:180px;overflow-y:auto;overscroll-behavior:contain}
.cb-confirm-item{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.cb-confirm-name{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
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
.cb-result-line{display:flex;align-items:center;gap:8px;font-size:12px}
` },
    },
  }),
})
