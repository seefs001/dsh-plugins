# dsh-model-favorites

Star models in the DSH model picker to pin a **Favorites** group at the top of the model list, switch favorites directly from the root model menu, and persist favorites in DSH-FS v2 (`~/.dsh/fs/prefs/model-favorites.yaml`) synced across browsers on the same Host.

## Features

- **Star directly in the Model list**: Click the star next to any model row in the composer's Model list to favorite or unfavorite it without switching models or closing the menu.
- **Pinned Favorites group**: Starred models appear in a dedicated **Favorites** section at the top of the Model list (filtered in sync with search) and at the top of the `/model` popup.
- **One-click root menu switching**: All available favorite models appear directly in the composer's root model menu (scrollable when long) for faster switching.
- **Manage & reorder**: Open **Favorites** from the model menu to star/unstar the current model, reorder favorites with up/down controls, or clean up unavailable entries.
- **DSH-FS v2 persistence**: Stored as `{ favorites: [{ provider, model }] }` (up to 200 entries) in `~/.dsh/fs/prefs/model-favorites.yaml` (single-owner writable file) and synchronized across tabs via `BroadcastChannel`.

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/model-favorites"
```

## Storage, HTTP API & Tools

- **DSH-FS writable file**: `~/.dsh/fs/prefs/model-favorites.yaml` (see read-only `~/.dsh/fs/prefs/_SCHEMA.md`), validated synchronously via `dsh-pi-tools` and watched via `fs.watch`. Legacy `model_favorites` storage domain (`@deepseek-ai/dsh-storage-domain`) migrates automatically on first boot and remains intact for rollback safety.
- `GET /model-favorites/state`: Read the ordered list of `{ provider, model }` favorites (owner auth required).
- `POST /model-favorites/op`: Mutate favorites (`list`, `add`, `remove`, `toggle`, `move`, `reorder`, `clear`).
- **Soft-retired agent tool**: `model_favorites` remains registered for fallback, but in `dsh-pi-tools` (Phase 4) it is moved to `optInTools` + `codemodeTools` (off by default; opt-in via the session **Tools** picker). Prefer editing `~/.dsh/fs/prefs/model-favorites.yaml` directly.
