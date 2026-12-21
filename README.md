# DSH Retro Skeuomorphic · Mountain Observatory

**English** · [简体中文](./README.zh.md)

A retro skeuomorphic theme for the DeepSeek Harness Web GUI. It turns the workspace into a mountain observatory: a new session opens on an engraved celestial plate in a brass frame, the right panel becomes a workbench with a clock and a real file drawer, and navigation retracts into a slim floating instrument rail. Everyday conversation keeps the graph-paper grid and its pointer glow.

Current release: **1.3.3** · License: [MIT](./LICENSE)

![Dark · Sage green · Mountain Observatory](./docs/screenshots/01-observatory-dark-sage.png)

> Dark · Sage green: the expanded workspace, the observatory cover for a new session, and the workbench clock and file drawer on the right.

## Preview

| | |
| --- | --- |
| ![Light · Velvet violet](./docs/screenshots/02-observatory-light-violet.png) | ![Dark · Collapsed sidebar](./docs/screenshots/03-observatory-folded-dark-violet.png) |
| Light · Velvet violet: pale graph paper, violet celestial plate and floating rail | Dark · Velvet violet: the rail stays available after the left sidebar collapses |

> These are standalone rendered theme previews, not screenshots of a live DSH window. Session names, filenames and times shown in them are demonstration data.

## What is in this edition

- **The graph paper stays, and you choose how it behaves.** The conversation and file surfaces use a lattice with a pointer-local glow by default. A single button in the tool row cycles three states:

  | Current state | After a click |
  | --- | --- |
  | Solid background | Static grid |
  | Static grid | Grid with glow |
  | Grid with glow (default) | Solid background |

  The choice is remembered locally. A legacy "glow off" preference migrates to the static grid instead of hiding the grid as well.
- **A new session becomes a sheet on the drafting desk.** An original observatory star-map plate sits inside a brass frame above layered paper and the composer, with a fine gold rule between them. The stars, ridges and telescope are drawn as inline vectors; no external image service is involved.
- **A live conversation keeps the graph paper, with one restrained brass detail.** A small four-point brass star sits at the centre of the docked composer's upper edge, its fine rules fading toward either end and a warm glint held close to the rim. The star brightens when the composer has focus and settles when it leaves; the composer's dimensions and toolbar layout do not change. No transition is added when the system requests reduced motion.
- **The right panel is a working desk.** A brass dial at the top shows local time and date. Below it are four doors — files, terminal, browser and more tools — followed by a file drawer built on the host's native file tree, with SSH access kept intact. It is a usable pane, not just a decorative card.
- **The floating sidebar settles into a slim instrument rail.** A continuous dark enamel surface uses a fine gold line to mark the active pane, instead of giving every button a heavy shell. The rail remains available when the left workspace column is folded.
- **Compass plaque and workbench clock answer each other.** The compass rose at the upper left turns gently on hover, and the plus on New Session is a lacquered brass keycap.
- **Three appearances, two retro palettes.** Light, Grey and Dark cycle in order. Sage green and Velvet violet work with any of them, and each choice is remembered.
- **Local / Remote SSH zoning remains.** Tool-row icons filter workspaces by each session's own directory; clicking the active icon again shows all.

## Finer details

- A serif-first type stack: Noto Serif SC for Chinese, Times New Roman for Latin and digits; code and terminal keep monospace.
- One R6 radius for rectangular surfaces; circular avatars and clock dials stay round.
- Session state dots are slim vertical bars; live-activity spinners keep their ring in the accent colour.
- Focus rings, selection, and pointer-lit rail and card borders follow the active accent.
- Pointer light uses non-inheriting custom properties. Geometry is measured only on entering, scrolling or resizing, and writes are coalesced per animation frame.
- Solid and static-grid modes run no dynamic canvas glow. The terminal receives the lattice but no pointer glow.
- Disabling the bundle restores the host appearance without a restart.

## Install

From GitHub:

```sh
dsh plugin --profile desktop add github:vitcourse/dsh-retro-skeuomorphic
```

Or clone and install the local directory:

```sh
git clone https://github.com/vitcourse/dsh-retro-skeuomorphic.git
dsh plugin --profile desktop add file:./dsh-retro-skeuomorphic
```

If your build accepts local directories from the Plugins page, you can also select the checkout there. The bundle is listed as **DSH Retro Skeuomorphic**; keep it enabled.

## Scope and privacy

- Client-side theme only: palette tokens, inline styles, vector ornament and view enhancements for the sidebar and workbench.
- No Host service, network request, telemetry or credential is added. Theme preferences live in browser `localStorage`.
- Host conversation data and file contents are not modified; sample names in the previews are not user data.

## Repository layout

- `client.js` — palette tokens, stylesheet, vector ornament and client view components.
- `index.js` — empty Host half.
- `cordis.patch.yml` — inserts the `retro-skeuomorphic` row.
- `locale/*.json` — Plugin Manager name and description in Chinese and English.
- `docs/screenshots/` — the three preview images used above.

An original community-style theme, for anyone who likes paper, brass and a little starlight.
