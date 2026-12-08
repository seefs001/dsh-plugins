# dsh-config-backup

Export conversation-independent Host, plugin, and allowlisted DSH-FS (`~/.dsh/fs/`) configurations to a single portable JSON file (plain or AES-256-GCM encrypted), and restore with field-level diff preview onto installed plugins in another machine or profile.

## What is included (5 categories)

1. **Profile config overrides (`cordis.patch.yml`)**: reads explicit user overrides via `configEditor.configuration()`. Secret fields declared with `role('secret')` are stripped by default and preserved on the target Host when importing a redacted backup.
2. **Conversation-independent storage domains**: exports live open `storageDomain` entries with domain/table filtering:
   - Included by default: `roles` (library only), `cheat_sheet`, `pi_tools_defaults` (`presets`), `prompt_shortcut`, `acp_workbench` (`global` + `providers`), `paseo_hub` (`global`), `workspace`, and `schedule`.
   - Optional (unchecked by default): `session_groups` and unknown open domains.
   - **Deduplication & v1 compatibility**: when a plugin has migrated to `~/.dsh/fs/` and its DSH-FS files are included in the export, its legacy `storageDomain` is skipped automatically to avoid duplicate sources; legacy v1 archives (storage-domain only) remain restorable onto migrated instances.
   - Always excluded: caches and per-session logs (`session_projcache`, `dsh-context`, `auto_review_log`, `message_actions`, `forge_panel_change_requests`, `canvas`).
3. **Home-level files**: `~/.dsh/AGENTS.md` and non-empty `~/.dsh/cordis.patch.yml`.
4. **Credentials (opt-in)**: `~/.dsh/.credentials.yaml` and `~/.dsh/.env` are excluded by default and unchecked by default on import.
5. **Allowlisted DSH-FS persistent files (`~/.dsh/fs/`)** (Category 5, 6 MiB DSH-FS export budget within the 10 MiB archive request limit):
   - **Allowlisted areas**: `board/` (`schema/{projects,stages,labels,settings}.yaml`, `tasks/*.md`, `tasks/*.notes.jsonl`), `memorials/` (`_index.yaml`, `<memId>/{brief.md,board.json}`), `roles/` (`_order.yaml`, `<roleId>/ROLE.md`, `<roleId>/skills/*/SKILL.md`), `snippets/` (`_meta.yaml`, `<safeId>.md`), and `prefs/{model-favorites,session-groups,cheat-sheet}.yaml`.
   - **Strictly excluded**: `~/.dsh/ro/`, `~/.dsh/run/`, `_SCHEMA.md`, `_created.jsonl`, `board/schema/assets.json`, `board/sessions/*`, `roles/sessions/*`, `memorials/*/{annotations.jsonl,decision.json,revisions/}`, `*.error.json`, `*.conflict.md`, `.migrated*.json`, `paseo/` remote copies, and all symbolic links. Oversized entries beyond the budget are skipped with explicit warnings.

## Portability and restore rules

- **Installed plugins only**: entries, storage domains, or DSH-FS areas whose plugin is not installed/active in the target profile (checked against installed plugins / `mounts.json`) are marked as skipped and never force-written.
- **Safe atomic restore**: DSH-FS targets pass `realpath` boundary and symlink checks, stale-hash verification against the preview snapshot, and atomic `0o644` writes.
- **Home path normalization**: optional `{{$HOME}}` normalization on export (including path fields such as `projects.yaml` `cwd`) and automatic expansion to the target machine's home directory on import.
- **Diff preview and modes**: inspect field-level config/domain diffs and line-level file diffs before applying; choose between **Merge** (keep extra local table records) and **Replace** (mirror backup tables).
- **Optional encryption**: set a passphrase to encrypt the archive with `scrypt` + `AES-256-GCM`.

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/config-backup"
```

After restarting DSH (if prompted) and refreshing the page, open **Config backup** from the left sidebar.
