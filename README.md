# DSH Retro Skeuomorphic

**English** · [简体中文](./README.zh.md)

A **retro skeuomorphic theme** for the DeepSeek Harness Web GUI: a floating
navigation rail that stays mounted when the sidebar collapses, a green radial
Start page on the right, and a graph-paper lattice across the conversation and
file panes.

![Dark · conversation](./docs/screenshots/01-dark-conversation.png)

> Dark · Sage green: a live conversation with the lattice, the floating rail and
> squared-off corners

## Screenshots

| | |
| --- | --- |
| ![Dark · Start panel](./docs/screenshots/02-dark-start-panel.png) | ![Light · Home](./docs/screenshots/03-light-home.png) |
| Dark · right Start page: green radial wash, dot grid, four cards | Light · home screen: pale violet wash and dot grid |

The three captures show a **dark conversation**, the **dark right Start panel**
and the **light home screen**. The Windows taskbar has been cropped out.

1. **Floating sidebar** — navigation becomes a 44px-wide, vertically centred glass
   capsule that stays mounted when the workspace column collapses.
2. **Local / SSH zoning** — two tool-row buttons filter by each session's **own
   directory**, so local and remote never mix.
3. **Pointer light** — the rail border, the four Start-card borders, the
   conversation lattice and the Start-page dots all brighten near the cursor and
   settle when it leaves.
4. **Retro accents** — Sage green and Velvet violet, one click to switch, choice
   remembered.
5. **White / Grey / Black** — a sun, cloud and moon cycle the three appearance
   modes; Grey is the light layout on a dimmer grey ramp.

**Sage green is the default accent**; **Velvet violet** keeps the same charcoal
canvas, grey surfaces and text hierarchy, replacing only green accents with muted
grey-violet. It draws on the supplied `#09040c`, `#221327`, `#3a273f`, `#715173`
and `#cbb8d9` references. The accent button and the three-stop appearance button
share the expanded sidebar's original tool group, and both choices are
remembered. Both palettes use a 12px dot grid on the home screen and
right-panel Start page, where dots stay visible through the middle and fade at
both ends. Rectangular UI surfaces share one **6px (R6) radius**; intentionally
circular artwork such as avatars stays circular.

Typography uses a serif stack: Chinese text falls through **Noto Serif SC**
(the installed cut of the Source Han Serif / 思源宋体 family; Source Han Serif SC,
Songti SC, STSong and SimSun follow), while Latin letters and digits use
**Times New Roman** ahead of the CJK faces. The left workspace tree's session
("task") rows are one type step smaller than stock: title 14 → 13 px, meta
12 → 11 px, timestamp 10 → 9 px with a tighter line height. Code blocks and the
terminal keep their monospace fonts.

The sidebar also gains task-list details:

- The round session state dot becomes a slim vertical sage-green bar (red for
  errors), while the live-activity spinner keeps its ring in the same green.
- The top **New Session** row becomes a flat 34 px row with a small plus glyph
  and a left-aligned label, instead of the stock bordered card.
- A **Local / Remote SSH** pair of ghost icon buttons sits under that row and
  filters the workspace tree. SSH workspaces are detected by the
  `remote-workspaces` mirror root that `dsh-remote` registers; clicking the
  active icon again shows all workspaces. The chosen scope is remembered in
  `localStorage`. Every conversation is classified by its **own `cwd`**, not by
  the Workspace it is filed under, so the SSH conversations `dsh-remote`
  rebinds into a local Workspace stay out of that group in every scope.
- One swatch toggles **Sage / Velvet violet** on each click. Sage is the
  default and the choice is persisted in `localStorage`. The adjacent button
  cycles **Light → Grey → Dark**, showing a moon, then a cloud, then a sun. The
  grey stop keeps the light layout and hierarchy but moves to a distinctly dimmer
  grey (`#d7d7d7` base, `#cbcccd` shell) — it redefines the static neutral scale,
  so even tokens this theme never lists follow, and both accents keep working. The
  chosen stop is remembered too.
- The main column casts a **soft shadow toward the left sidebar** — a tight near
  shadow, a wide far one, and a 1px line on the boundary — so the workspace reads
  as a raised sheet, matching the floating rail. It is heavier in Dark and
  lighter in Light.
- Plugins, Plugin market, Automation tasks, More, Settings and the account avatar
  form a **44px-wide, vertically centred compact glass rail** beside the column.
  Controls use one 36 × 34px geometry with a short divider above the footer;
  the capsule height follows the actual navigation count, and hover or keyboard
  focus reveals each entry's name. Navigation and Settings icons stay **16px in
  both sidebar states**, while the avatar remains 20px. The glass fill is 64%
  opaque; a pointer-local theme-colour glow is masked to the rail's 1px border.
  Navigation and Settings icons also take the active accent on hover, except
  the avatar. The rail remains visible when the workspace column collapses,
  including the Settings action, instead of returning to the host's hidden
  navigation state.
- The right-panel start page keeps four doors — workspace files, new terminal,
  browser and more tools. The extra "workspace files" entry `dsh-remote`
  publishes for its SSH explorer is hidden, and every card glyph renders in one
  muted grey-white ink. Terminal now shares the other cards' hover fill. A
  pointer-local green or violet radial glow is masked to the 1px border only,
  leaving the card's contents untouched.

Both palettes cover **Dark and Light**. Light keeps the host's white / pale-grey
neutral hierarchy while theme accents, dots, radial washes, focus rings and
pointer glows follow the selected color; primary and link colors are darkened
for at least 4.5:1 contrast on white. Serif typography, unified R6 radius,
sidebar details and the scope filter apply in both schemes. Turning the bundle
off restores everything without a restart.

## Install

From the public repository:

```sh
dsh plugin --profile desktop add github:vitcourse/dsh-retro-skeuomorphic
```

Or from a local checkout of this folder:

```sh
dsh plugin --profile desktop add file:C:\Users\24123\Documents\deepseek-harness\default-workspace\dsh-retro-skeuomorphic
```

Or install the bundle from the Plugins page if your build accepts a local
directory. After installation the bundle is listed as **DSH Retro Skeuomorphic**; keep it
enabled and pick **Dark** (or **System** while the OS is dark) in Settings →
General → Appearance. The same tool row switches Light/Dark at any time.

## What it changes

- Alias-token palette: canvas, sidebar, cards, borders, text tiers, buttons,
  menus, code blocks, diffs, charts and scrollbars.
- Radius: one squared-off 6px (R6) value for every rectangular UI surface;
  intentional circles such as avatars remain circular.
- Home screen: a 12px round-dot grid over a dark-green or violet wash. The start
  page is unchanged by the lattice below.
- The lattice takes the active hue — sage green under the green accent,
  grey-violet under violet — while keeping the same measured contrast in both
  (about 1.28:1 at rest and 1.72:1 under the pointer), so switching accents
  changes the colour without changing how prominent the grid looks. It runs
  under the composer too: the input card stays opaque, so it still covers text,
  not the grid.
- Both panes anchor the lattice to their bottom edge, so the lines stay in phase
  where the conversation column meets the right panel.
- The lattice covers four surfaces: **the live conversation, local workspace
  files, SSH workspace files, and the right-side terminal tab**. In an SSH
  session `dsh-remote` replaces the host's file page with its own tree, so the
  lattice there is painted on the host's tab body instead. The terminal's xterm
  paints its own backdrop, so the lattice is layered over it as a
  background-image, leaving the colour — and the host's cursor contrast maths —
  untouched.
- Pointer-light performance: coordinates are registered **non-inheriting** custom
  properties so a move does not restyle the whole transcript; geometry is read
  only on entering an element, scrolling or resizing, so a pointer move no longer
  forces a synchronous layout; writes are coalesced to one per animation frame.
  A **"Main canvas glow" switch** in the sidebar settings row turns the
  conversation pointer highlight off at any time. The terminal tab gets the
  lattice but deliberately no pointer glow: it would sit under a full-screen
  emulator that repaints on every byte of output.
- Right-panel Start page: the same dot scale over a centred radial gradient,
  with a vertical mask that keeps the dots fully visible through the middle and
  fades them to zero at the top and bottom. Those dots also brighten around the
  pointer, with the four cards always above them. The left workspace column stays plain.
- Selection color and focus ring follow the active sage or violet accent.
- Typography: Noto Serif SC for Chinese, Times New Roman for Latin/digits,
  with Songti fallbacks; code and terminal fonts are unchanged.
- Workspace sidebar: session rows shrink one type step (13px titles).
- Session state dots render as slim vertical green bars; errors stay red.
- New Session becomes a flat row with a small plus glyph.
- Local / Remote SSH scope buttons filter the workspace tree by mirror path, and
  classify each conversation by its own directory. One adjacent button toggles
  the persisted Sage / Velvet violet palette; the other toggles host Light/Dark.
- Navigation, Settings and the account avatar ride a compact vertically centred
  glass rail that remains visible when the left sidebar collapses.
- Right-panel start page: four cards with one grey-white icon ink.

No Host service, network request, credential or configuration is added; the
plugin is a client-side token layer, a small stylesheet, and one sidebar HOC
component.

## Files

- `client.js` — palette overrides, the stylesheet, and the scope-switcher HOC.
- `cordis.patch.yml` — inserts the `retro-skeuomorphic` row.
- `index.js` — empty Host half.
- `locale/*.json` — Plugin Manager title and description.
- `docs/screenshots/` — the three effect images used above.

This is an original community-style theme.
