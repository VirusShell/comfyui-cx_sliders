# Contributing

Thanks for helping improve **comfyui-cx_sliders**.

## Setup

1. Clone into ComfyUI custom nodes (folder name is flexible; `comfyui_cxslider` is common):

   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/VirusShell/comfyui-cx_sliders.git comfyui_cxslider
   ```

2. Restart ComfyUI. Nodes appear under **Add Node → utils → cxSliders**.

3. For UI debugging, open the browser console and run: `window.CX_SLIDERS_DEBUG = true`.

## Before you open a PR

1. Run local checks (same as CI):

   ```bash
   python -c "import ast, pathlib; [ast.parse(p.read_text(encoding='utf-8')) for p in pathlib.Path('.').glob('*.py')]"
   for f in js/*.js; do node --input-type=module --check < "$f"; done
   ```

2. Complete the manual testing checklist: [specs/custom-widget-rewrite/TESTING_CHECKLIST.md](specs/custom-widget-rewrite/TESTING_CHECKLIST.md).

3. If you change behavior, update [CHANGELOG.md](CHANGELOG.md) under **Unreleased**.

4. Bump version in all four places when releasing: `pyproject.toml`, `js/cx_utils.js` (`CX_VERSION`), `README.md` header, `CHANGELOG.md`.

## Code conventions

- **Python**: Dual V1/V3 schema per node file; backend stays pass-through.
- **JavaScript**: Custom widgets via `addCustomWidget()`; override `_draw` / `_mouse`, not `draw` / `mouse`.
- **Do not** reintroduce hidden widgets, `getExtraMenuOptions`, or manual slot Y math — see [CODEBASE.MD](CODEBASE.MD).
- **Upstream extensions docs**: consult them when changing custom nodes (see below).

## ComfyUI extensions (custom nodes)

When working on custom nodes — Python node modules, `js/` widgets, `app.registerExtension` hooks, menus, serialization, or help docs — use the ComfyUI frontend extensions documentation as the upstream reference:

**[ComfyUI extensions docs](https://github.com/Comfy-Org/ComfyUI_frontend/tree/main/docs/extensions)** (`Comfy-Org/ComfyUI_frontend`, `docs/extensions` on `main`)

| Page | Use when |
|------|----------|
| [README.md](https://github.com/Comfy-Org/ComfyUI_frontend/blob/main/docs/extensions/README.md) | Overview of extensions, custom nodes, and related official JS docs |
| [development.md](https://github.com/Comfy-Org/ComfyUI_frontend/blob/main/docs/extensions/development.md) | How Python nodes and `WEB_DIRECTORY` JavaScript load; seed `control_after_generate` behavior |
| [core.md](https://github.com/Comfy-Org/ComfyUI_frontend/blob/main/docs/extensions/core.md) | Extension registration, hook order, and per-workflow graph behavior |
| [node-menu-compatibility.md](https://github.com/Comfy-Org/ComfyUI_frontend/blob/main/docs/extensions/node-menu-compatibility.md) | `getNodeMenuItems` and Vue node-menu callback rules |
| [widget-value-recipe-book.md](https://github.com/Comfy-Org/ComfyUI_frontend/blob/main/docs/extensions/widget-value-recipe-book.md) | Reactive widget UI patterns (`computed`, `watch`, one source of truth) |

Related official pages linked from that tree: [JavaScript extensions](https://docs.comfy.org/custom-nodes/js/javascript_overview), [extension hooks](https://docs.comfy.org/custom-nodes/js/javascript_hooks), and [Canvas Pointer API](https://docs.comfy.org/custom-nodes/js/canvas-pointer-api).

## Architecture docs

Contributors should start with these:

| Doc | Purpose |
|-----|---------|
| [README.md](README.md) | Install and usage |
| [CODEBASE.MD](CODEBASE.MD) | Repository map |
| [WORKLIST.md](WORKLIST.md) | Live action queue |
| [ComfyUI extensions docs](https://github.com/Comfy-Org/ComfyUI_frontend/tree/main/docs/extensions) | Upstream reference for custom nodes and frontend extensions |

[AGENTS.md](AGENTS.md) is only a short pointer to README, CODEBASE, WORKLIST, and this file. `RELEASE_READINESS.md`, `STANDARDS_AUDIT.md`, and `PROJECT_ISSUES.md` are historical provenance, not the live queue.

## Releases

Optional versioned zips can be placed in `archives/` (gitignored). Tag releases on GitHub to match `CHANGELOG.md` sections.

### Comfy Registry

Repo is on GitHub under `VirusShell`; publisher id `amvir`. Publish workflow:

1. Keep [Registry access token](https://docs.comfy.org/registry/publishing) as repo secret `REGISTRY_ACCESS_TOKEN` (Repository secret, not Environment).
2. Bump `[project].version` in `pyproject.toml` on `main` **only when shipping a real Registry release** — also sync `js/cx_utils.js` (`CX_VERSION`), README header, and CHANGELOG. `.github/workflows/publish.yml` runs `Comfy-Org/publish-node-action` when the version string changes; metadata-only `pyproject.toml` edits skip publish (avoids Registry 400 "already exists").
3. Manual `workflow_dispatch` still publishes the current version if needed.
4. Pack listing icon is already wired: `[tool.comfy] Icon` points at raw `media/icon.png`. Change that URL only if you replace the PNG.

## Patterns from other packs

Large nodes (e.g. **comfyui-lora-manager**) use pytest/Vitest, `web/` layout, and Settings API — useful references, but overkill for this canvas widget pack. Worth borrowing: registry publish workflow, issue templates, path-filtered CI (already added). See comparison notes in commit history if you audited lora-manager locally.

## Remotes

This repo may also exist on a private Gitea instance. After forking or mirroring to GitHub, add a second remote if needed:

```bash
git remote add github https://github.com/VirusShell/comfyui-cx_sliders.git
```

Update `pyproject.toml` `[project.urls]` if your fork uses a different org or repo name.
