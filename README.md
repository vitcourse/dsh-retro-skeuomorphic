# DSH Retro Skeuomorphic · Mountain Observatory

**English** · [简体中文](./README.zh.md)

A retro skeuomorphic theme for the DeepSeek Harness Web GUI. It turns the workspace into a mountain observatory: a new session opens on an engraved celestial plate in a brass frame, the right panel becomes a workbench with a clock and a real file drawer, and navigation retracts into a slim floating instrument rail. Everyday conversation keeps the graph-paper grid and its pointer glow.

Current release: **1.3.4** · License: [MIT](./LICENSE)

![Dark · Sage green · Mountain Observatory](./docs/screenshots/01-observatory-dark-sage.png)

> Dark · Sage green: the expanded workspace, the observatory cover for a new session, and the workbench clock and file drawer on the right.

## Preview

| | |
| --- | --- |
| ![Light · Velvet violet](./docs/screenshots/02-observatory-light-violet.png) | ![Dark · Collapsed sidebar](./docs/screenshots/03-observatory-folded-dark-violet.png) |
| Light · Velvet violet: pale graph paper, violet celestial plate and floating rail | Dark · Velvet violet: the rail stays available after the left sidebar collapses |

> These previews use the 1.3.3 visual baseline and sample data. Release 1.3.4 refines the clock artwork, typography and wrapped tool keys as described below.

## What is in this edition

- **Graph paper is optional.** A 24px low-contrast grid with a pointer glow is the default in conversations. The canvas button cycles through three states:

  | Current state | After a click |
  | --- | --- |
  | Solid background | Static grid |
  | Static grid | Grid with glow |
  | Grid with glow (default) | Solid background |

  The choice is remembered locally. A legacy "glow off" preference migrates to the static grid instead of hiding the grid as well.
- **A new session becomes a sheet on the drafting desk.** An original observatory star-map plate sits inside a brass frame above layered paper and the composer, with a fine gold rule between them. The stars, ridges and telescope are drawn as inline vectors; no external image service is involved.
- **A live conversation keeps the graph paper, with one restrained brass detail.** A small four-point brass star sits at the centre of the docked composer's upper edge, its fine rules fading toward either end and a warm glint held close to the rim. The star brightens when the composer has focus and settles when it leaves; the composer's dimensions and toolbar layout do not change. No transition is added when the system requests reduced motion.
- **The clock changes with the appearance.** Light shows a sun over clouds, Grey a misty mountain lake, and Dark a star chart with a lunar dial. Hover over the moon for its phase and approximate illumination, calculated locally from a mean lunar cycle, not an ephemeris. Tools wrap above the native file tree and SSH entry.
- **The floating sidebar settles into a slim instrument rail.** A continuous dark enamel surface uses a fine gold line to mark the active pane, instead of giving every button a heavy shell. The rail remains available when the left workspace column is folded.
- **Compass and enamel.** The compass turns on hover beside a simpler wordmark. The New Session button uses a brass rim on enamel.
- **Three appearances, two retro palettes.** Light, Grey and Dark cycle in order. Sage green and Velvet violet work with any of them, and each choice is remembered.
- **Local / Remote SSH zoning remains.** Tool-row icons filter workspaces by each session's own directory; clicking the active icon again shows all.

## Finer details

- Serif typography: Noto Serif SC for Chinese and Georgia for Latin and digits; code and terminal keep their native monospace fonts.
- Small, graduated corner radii distinguish controls, cards and panels.
- SSH groups carry a badge. A brass arrow distinguishes remote sessions from unread diamonds and live spinners.
- Focus rings, selection, and pointer-lit rail and card borders follow the active accent.
- Pointer light uses non-inheriting custom properties. Geometry is measured only on entering, scrolling or resizing, and writes are coalesced per animation frame.
- Solid and static-grid modes run no dynamic canvas glow.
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
