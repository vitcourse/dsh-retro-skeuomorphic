/**
 * Client half of dsh-retro-skeuomorphic.
 *
 * Layers two complete dark palettes over the built-in dark scheme: sage green
 * by default, or the persisted Velvet violet choice. Both keep uniform R6
 * corners, a 12px dot grid and the right Start page's centre-visible dot mask.
 * `ctx.theme.overrideTokens` owns the active layer across Dark and Light.
 *
 * The client also turns session state dots into slim accent bars, flattens the
 * New Session row, filters the workspace tree by Local / Remote SSH directory,
 * gives all four right-panel doors a pointer-local border-only glow, and moves
 * navigation, Settings and the avatar onto a persistent centred glass rail.
 * The left workspace column itself keeps its plain fill.
 */
window.__ModuleLoader__.load({
  id: 'dsh-retro-skeuomorphic',
  factory(require) {
    const React = require('react')
    const SOURCE = 'dsh-retro-skeuomorphic'
    const LOCALE_NS = 'retroSkeuomorphic'
    const SCOPE_STORAGE_KEY = 'dsh-retro-skeuomorphic.workspace-scope'
    const ACCENT_STORAGE_KEY = 'dsh-retro-skeuomorphic.accent'
    const SCHEME_STORAGE_KEY = 'dsh-retro-skeuomorphic.scheme'
    const GRID_LIGHT_STORAGE_KEY = 'dsh-retro-skeuomorphic.grid-light'

    const LOCALE_ZH = {
      'scope.label': '工作区范围',
      'scope.local': '本地',
      'scope.remote': '远程 SSH',
      'settings.label': '设置',
      'accent.label': '配色',
      'accent.sage': '鼠尾草绿',
      'accent.violet': '天鹅绒紫',
      'accent.toSage': '切换到鼠尾草绿',
      'accent.toViolet': '切换到天鹅绒紫',
      'appearance.label': '外观',
      'scheme.light': '浅色',
      'scheme.mist': '灰色',
      'scheme.dark': '深色',
      'scheme.toLight': '切换到浅色',
      'scheme.toMist': '切换到灰色',
      'scheme.toDark': '切换到深色',
      'light.label': '主界面光斑',
      'light.on': '主界面光斑已开启，点击关闭',
      'light.off': '主界面光斑已关闭，点击开启',
    }
    const LOCALE_EN = {
      'scope.label': 'Workspace scope',
      'scope.local': 'Local',
      'scope.remote': 'Remote SSH',
      'settings.label': 'Settings',
      'accent.label': 'Accent',
      'accent.sage': 'Sage green',
      'accent.violet': 'Velvet violet',
      'accent.toSage': 'Switch to Sage green',
      'accent.toViolet': 'Switch to Velvet violet',
      'appearance.label': 'Appearance',
      'scheme.light': 'Light',
      'scheme.mist': 'Grey',
      'scheme.dark': 'Dark',
      'scheme.toLight': 'Switch to Light',
      'scheme.toMist': 'Switch to Grey',
      'scheme.toDark': 'Switch to Dark',
      'light.label': 'Main canvas glow',
      'light.on': 'Main canvas glow is on, click to turn it off',
      'light.off': 'Main canvas glow is off, click to turn it on',
    }
    const EMPTY_WORKSPACES = []

    /**
     * Persisted Local / Remote scope. `all` is the safe first-run state so an
     * update never hides a workspace the user has not discovered the switcher
     * for; clicking the active icon returns to it, clicking the other filters.
     */
    function createScopeStore() {
      let scope = 'all'
      try {
        const saved = window.localStorage.getItem(SCOPE_STORAGE_KEY)
        if (saved === 'local' || saved === 'remote') scope = saved
      } catch { /* private mode / storage disabled */ }
      const listeners = new Set()
      return {
        getSnapshot: () => scope,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (next === scope) return
          scope = next
          try { window.localStorage.setItem(SCOPE_STORAGE_KEY, scope) } catch { /* ignore */ }
          for (const listener of [...listeners]) listener()
        },
      }
    }

    /**
     * Persisted switch for the conversation canvas's pointer glow.
     *
     * The glow shares a compositor layer with the transcript, so every pointer
     * move re-rasterises the visible text; no amount of event thinning removes
     * that. Turning it off is therefore a real setting, not a debug flag: it
     * drops the six-layer hover background entirely.
     */
    function createGridLightStore() {
      let enabled = true
      try {
        const saved = window.localStorage.getItem(GRID_LIGHT_STORAGE_KEY)
        if (saved === 'off') enabled = false
      } catch { /* private mode / storage disabled */ }
      const listeners = new Set()
      return {
        getSnapshot: () => enabled,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (next === enabled) return
          enabled = next
          try { window.localStorage.setItem(GRID_LIGHT_STORAGE_KEY, enabled ? 'on' : 'off') } catch { /* ignore */ }
          for (const listener of [...listeners]) listener()
        },
      }
    }

    /** Persisted accent choice. Sage is the default and an invalid saved value
     * can never strand the UI in an unknown palette. */
    function createAccentStore() {
      let accent = 'sage'
      try {
        const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY)
        if (saved === 'sage' || saved === 'violet') accent = saved
      } catch { /* private mode / storage disabled */ }
      const listeners = new Set()
      return {
        getSnapshot: () => accent,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if ((next !== 'sage' && next !== 'violet') || next === accent) return
          accent = next
          try { window.localStorage.setItem(ACCENT_STORAGE_KEY, accent) } catch { /* ignore */ }
          for (const listener of [...listeners]) listener()
        },
      }
    }

    /**
     * Reactive view of the appearance, in three stops: light -> mist -> dark.
     *
     * The host itself only knows light and dark, so `mist` is a plugin-side
     * layer: it keeps the host on light (every host token then resolves to its
     * light ramp) while this plugin repaints the neutral ramp in grey, keyed off
     * `html[data-retro-scheme='mist']`. That keeps one source of truth for
     * "what the host thinks" and lets the grey ramp ride the same token code
     * paths as light instead of duplicating 146 tokens.
     */
    const SCHEME_ORDER = ['light', 'mist', 'dark']

    function createColorSchemeStore(theme) {
      const hostScheme = () => (theme.getTheme().active.colorScheme === 'dark' ? 'dark' : 'light')
      // Mist is remembered here because the host cannot report it back: the host
      // stays on light, so it would answer "light" after a reload. Persisting the
      // third stop is what lets it survive one.
      let scheme = hostScheme()
      try {
        const saved = window.localStorage.getItem(SCHEME_STORAGE_KEY)
        if (saved === 'light' || saved === 'mist' || saved === 'dark') scheme = saved
      } catch { /* private mode / storage disabled */ }
      const listeners = new Set()
      const publish = () => {
        for (const listener of [...listeners]) listener()
      }
      const remember = () => {
        try { window.localStorage.setItem(SCHEME_STORAGE_KEY, scheme) } catch { /* ignore */ }
      }
      const resolve = () => (scheme === 'mist' ? 'light' : scheme)
      return {
        getSnapshot: () => scheme,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        /** Bring the HOST to the scheme this plugin wants. Called once at mount,
         * so a remembered mist (or dark) is restored after a reload. */
        apply: () => {
          const wanted = resolve()
          if (hostScheme() !== wanted) theme.setTheme(wanted)
        },
        /** Re-read the host after a Settings or shortcut change. Mist survives a
         * host event that still points at light: the host never left light. */
        sync: () => {
          const next = hostScheme()
          if (next === 'dark') {
            if (scheme === 'dark') return
            scheme = 'dark'
          } else {
            if (scheme === 'light' || scheme === 'mist') return
            scheme = 'light'
          }
          remember()
          publish()
        },
        toggle: () => {
          // light -> mist -> dark -> light
          scheme = SCHEME_ORDER[(SCHEME_ORDER.indexOf(scheme) + 1) % SCHEME_ORDER.length]
          remember()
          // Mist needs the host on light so every light token resolves.
          const wanted = resolve()
          if (hostScheme() !== wanted) theme.setTheme(wanted)
          publish()
        },
      }
    }

    /** SSH workspaces are dsh-remote mirrors; their path lives under remote-workspaces. */
    function isRemotePath(path) {
      return typeof path === 'string'
        && (/^dshremote:\/\//i.test(path) || /[\\/]remote-workspaces[\\/]/i.test(path))
    }

    function isRemoteWorkspace(workspace) {
      return isRemotePath(workspace?.path)
    }

    /**
     * CSS for the workspace column.
     *
     * Two layers share one stylesheet:
     *
     * 1. **Always on — side cleanup.** A Session is classified by its OWN
     *    `cwd`, not by the Workspace it is filed under: dsh-remote rebinds a
     *    local Workspace's Session to an SSH mirror (and the reverse), so a
     *    local group can still list SSH conversations. Such a row is hidden
     *    from a group of the other side, whichever scope is active.
     * 2. **Scope filter.** While Local / Remote SSH is active, groups and rows
     *    of the other side are hidden too.
     *
     * The group section is the element carrying the compiled `groupSection`
     * class whose direct non-div child holds the workspace row (the row itself
     * sits one wrapper inside the section, so a plain child combinator would
     * never match). Session rows are keyed by their own stable data attribute.
     *
     * @param scope - `local`, `remote`, or anything else for no scope filter.
     * @param items - Workspace rows from the Workspace Controller snapshot.
     * @param sessions - Session summaries keyed by id, each with an optional cwd.
     * @returns the stylesheet text for the workspace column.
     */
    function buildScopeCss(scope, items, sessions) {
      const remoteScope = scope === 'remote'
      const filtered = scope === 'local' || remoteScope
      const rules = []
      const byId = sessions ?? {}
      const hideGroup = (key) => {
        // Match the section that OWNS this row, never an ancestor section that
        // merely contains a nested group's row.
        rules.push(`div[class*='groupSection']:has(> :not(div) > [data-row-key="${key}"]) { display: none !important; }`)
        rules.push(`[data-row-key="${key}"] { display: none !important; }`)
      }
      for (const item of Array.isArray(items) ? items : []) {
        const groupRemote = isRemoteWorkspace(item)
        const key = `workspace:${item.workspaceId}`
        if (filtered && groupRemote !== remoteScope) hideGroup(key)
        // Side cleanup: a Session whose own cwd sits on the other side never
        // renders in this group, whichever scope is active.
        for (const sessionId of item.sessionIds ?? []) {
          const summary = byId[sessionId]
          if (summary === undefined || summary === null) continue
          const rowRemote = isRemotePath(summary.cwd)
          const sideMismatch = rowRemote !== groupRemote
          const outOfScope = filtered && rowRemote !== remoteScope
          if (sideMismatch || outOfScope) {
            rules.push(`[data-row-key="session:${sessionId}"] { display: none !important; }`)
          }
        }
      }
      // The ungrouped bucket belongs to the local side.
      if (filtered && remoteScope) hideGroup('workspace:')
      // Rows with no accounting was already covered above; a session outside
      // every group still obeys the scope rule through its own cwd.
      for (const [sessionId, summary] of Object.entries(byId)) {
        if (summary === undefined || summary === null) continue
        if (!filtered) continue
        if (isRemotePath(summary.cwd) === remoteScope) continue
        rules.push(`[data-row-key="session:${sessionId}"] { display: none !important; }`)
      }
      return rules.join('\n')
    }

    function MonitorGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      React.createElement('rect', { x: 1.75, y: 2.25, width: 12.5, height: 8.5, rx: 1.6 }),
      React.createElement('path', { d: 'M8 10.75v3.05M5.45 13.8h5.1' }))
    }

    function ServerGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      React.createElement('rect', { x: 2, y: 2.25, width: 12, height: 4.5, rx: 1.2 }),
      React.createElement('rect', { x: 2, y: 9.25, width: 12, height: 4.5, rx: 1.2 }),
      React.createElement('circle', { cx: 4.35, cy: 4.5, r: 0.7, fill: 'currentColor', stroke: 'none' }),
      React.createElement('circle', { cx: 4.35, cy: 11.5, r: 0.7, fill: 'currentColor', stroke: 'none' }))
    }

    function ScopeButton({ active, label, onClick, children }) {
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-scope-button',
        'data-active': active ? 'true' : undefined,
        'aria-pressed': active,
        title: label,
        'aria-label': label,
        onClick,
      }, children)
    }

    function SunGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      React.createElement('circle', { cx: 8, cy: 8, r: 2.6 }),
      React.createElement('path', { d: 'M8 1.4v1.5M8 13.1v1.5M1.4 8h1.5M13.1 8h1.5M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1' }))
    }

    function MoonGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      }, React.createElement('path', { d: 'M12.8 10.1A5.5 5.5 0 0 1 5.9 3.2 5.5 5.5 0 1 0 12.8 10.1Z' }))
    }

    /** A cloud: the grey ("mist") scheme's own mark, distinct from sun and moon. */
    function CloudGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      React.createElement('path', { d: 'M4.6 12.4h6.9a2.5 2.5 0 0 0 .35-4.98 3.7 3.7 0 0 0-7.05-.6A2.8 2.8 0 0 0 4.6 12.4Z' }))
    }

    /** One action button for the current accent, and one for the target scheme. */
    function AccentButton({ accent, label, onClick }) {
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-accent-button',
        title: label,
        'aria-label': label,
        onClick,
      }, React.createElement('span', {
        className: 'qsc-accent-swatch',
        'data-accent': accent,
        'aria-hidden': true,
      }))
    }

    function SchemeButton({ scheme, label, onClick }) {
      const Glyph = scheme === 'dark' ? MoonGlyph : scheme === 'mist' ? CloudGlyph : SunGlyph
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-accent-button qsc-scheme-button',
        'data-scheme': scheme,
        title: label,
        'aria-label': label,
        onClick,
      }, React.createElement(Glyph))
    }

    /** A dot inside a soft ring: the glow itself, dimmed when switched off. */
    function LightGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
        'aria-hidden': true,
      },
      React.createElement('circle', { cx: 8, cy: 8, r: 2.4, fill: 'currentColor', stroke: 'none' }),
      React.createElement('circle', { cx: 8, cy: 8, r: 5.6 }))
    }

    function LightButton({ enabled, label, onClick }) {
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-accent-button qsc-light-button',
        'data-light': enabled ? 'on' : 'off',
        'aria-pressed': String(enabled),
        title: label,
        'aria-label': label,
        onClick,
      }, React.createElement(LightGlyph))
    }

    /** A cog: a thick hub ring with eight short radial teeth. */
    function SettingsGlyph() {
      const teeth = []
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI / 4) * i
        const inner = 4.55
        const outer = 6.6
        teeth.push(React.createElement('line', {
          key: `tooth-${i}`,
          x1: 8 + Math.cos(angle) * inner,
          y1: 8 + Math.sin(angle) * inner,
          x2: 8 + Math.cos(angle) * outer,
          y2: 8 + Math.sin(angle) * outer,
          strokeWidth: 2.1,
        }))
      }
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      React.createElement('circle', { cx: 8, cy: 8, r: 3.55 }),
      ...teeth)
    }

    /**
     * Settings tile on the floating rail, beside the account avatar. The host's
     * account plugin already occupies `settings.launcher`, so this action calls
     * the host's `settings.open` command and stays mounted in the collapsed rail.
     */
    function RailSettingsAction({ openSettings, t }) {
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-rail-action',
        'aria-label': t('settings.label'),
        title: t('settings.label'),
        onClick: openSettings,
      }, React.createElement(SettingsGlyph))
    }

    /**
     * HOC occupant of `sidebar.session.action`: keeps the host New Session
     * button and appends the scope row under it. Hidden in the 56px rail,
     * where the host stacks this slot's controls vertically.
     */
    function WorkspaceScopeRow({ wide, children, useScope, useWorkspaceList, setScope, useAccent, setAccent, useScheme, toggleScheme, useGridLight, setGridLight, t }) {
      const scope = useScope(value => value)
      const accent = useAccent(value => value)
      const scheme = useScheme(value => value)
      const gridLight = useGridLight(value => value)
      const items = useWorkspaceList(snapshot => snapshot?.items ?? EMPTY_WORKSPACES)
      if (!wide) return children
      const localCount = items.filter(item => !isRemoteWorkspace(item)).length
      const remoteCount = items.filter(item => isRemoteWorkspace(item)).length
      const toggle = (next) => { setScope(scope === next ? 'all' : next) }
      return React.createElement(React.Fragment, null,
        children,
        React.createElement('div', { className: 'qsc-scope-row' },
          React.createElement('div', {
            className: 'qsc-scope-group',
            role: 'group',
            'aria-label': t('scope.label'),
          },
          React.createElement(ScopeButton, {
            active: scope === 'local',
            label: `${t('scope.local')} (${localCount})`,
            onClick: () => { toggle('local') },
          }, React.createElement(MonitorGlyph)),
          React.createElement(ScopeButton, {
            active: scope === 'remote',
            label: `${t('scope.remote')} (${remoteCount})`,
            onClick: () => { toggle('remote') },
          }, React.createElement(ServerGlyph))),
          React.createElement('span', { className: 'qsc-tool-divider', 'aria-hidden': true }),
          React.createElement('div', {
            className: 'qsc-accent-group',
            role: 'group',
            'aria-label': t('appearance.label'),
          },
          React.createElement(AccentButton, {
            accent,
            label: t(accent === 'sage' ? 'accent.toViolet' : 'accent.toSage'),
            onClick: () => { setAccent(accent === 'sage' ? 'violet' : 'sage') },
          }),
          React.createElement(SchemeButton, {
            scheme,
            label: t(scheme === 'dark' ? 'scheme.toLight' : scheme === 'light' ? 'scheme.toMist' : 'scheme.toDark'),
            onClick: toggleScheme,
          }),
          React.createElement(LightButton, {
            enabled: gridLight,
            label: t(gridLight ? 'light.on' : 'light.off'),
            onClick: () => { setGridLight(!gridLight) },
          }))))
    }

    /** Mist: warm paper surfaces, pewter chrome and graphite ink. */
    const MIST_NEUTRALS = {
      '--dsw-static-neutral-00': '#eeeae2',
      '--dsw-static-neutral-100': '#d6d3cb',
      '--dsw-static-neutral-1000': '#000000',
      '--dsw-static-neutral-150': '#cdcac2',
      '--dsw-static-neutral-200': '#c4c1ba',
      '--dsw-static-neutral-250': '#b9b6af',
      '--dsw-static-neutral-300': '#aba9a2',
      '--dsw-static-neutral-400': '#797973',
      '--dsw-static-neutral-50': '#e2dfd7',
      '--dsw-static-neutral-500': '#565852',
      '--dsw-static-neutral-550': '#404246',
      '--dsw-static-neutral-600': '#333435',
      '--dsw-static-neutral-700': '#212121',
      '--dsw-static-neutral-800': '#141414',
      '--dsw-static-neutral-850': '#0f0f10',
      '--dsw-static-neutral-900': '#050505',
      '--dsw-static-neutral-bluish-00': '#dfddd6',
      '--dsw-static-neutral-bluish-100': '#bfc0ba',
      '--dsw-static-neutral-bluish-1000': '#050608',
      '--dsw-static-neutral-bluish-150': '#b9bab4',
      '--dsw-static-neutral-bluish-200': '#b1b3ad',
      '--dsw-static-neutral-bluish-300': '#9fa19b',
      '--dsw-static-neutral-bluish-310': '#979a94',
      '--dsw-static-neutral-bluish-400': '#737771',
      '--dsw-static-neutral-bluish-50': '#d1d1ca',
      '--dsw-static-neutral-bluish-500': '#626660',
      '--dsw-static-neutral-bluish-55': '#cecec7',
      '--dsw-static-neutral-bluish-60': '#cbccc5',
      '--dsw-static-neutral-bluish-600': '#50544f',
      '--dsw-static-neutral-bluish-700': '#393d39',
      '--dsw-static-neutral-bluish-75': '#c7c8c1',
      '--dsw-static-neutral-bluish-750': '#2c302e',
      '--dsw-static-neutral-bluish-800': '#202421',
      '--dsw-static-neutral-bluish-850': '#161617',
      '--dsw-static-neutral-bluish-875': '#101011',
      '--dsw-static-neutral-bluish-90': '#c3c4be',
      '--dsw-static-neutral-bluish-900': '#0c0c0c',
      '--dsw-static-neutral-bluish-950': '#080809',
    }

    /** The host requires { light, dark } for every override value and rejects a
     * bare string, so the grey ramp is wrapped in mode pairs. Mist only runs
     * while the host is on light, but both modes get the same grey so the layer
     * can never flash white if the host is briefly dark mid-transition. */
    const MIST_TOKENS = Object.fromEntries(
      Object.entries(MIST_NEUTRALS).map(([name, value]) => [name, { light: value, dark: value }]),
    )

    /**
     * Token layer, one `{ light, dark }` pair each. Neutral light values repeat
     * the stock white / pale-grey palette; LIGHT_ACCENTS supplies the active
     * theme-bearing light values, while the dark values carry the dark design.
     */
    const TOKENS = {
      '--dsw-alias-bg-base': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#191b1a' },
      '--dsw-alias-bg-skeleton': { light: 'rgba(0, 0, 0, 0.04)', dark: 'rgb(255 255 255 / 6%)' },
      '--dsw-alias-bg-document-preview': { light: 'var(--dsw-static-neutral-bluish-100)', dark: '#161817' },
      '--dsw-alias-label-document-preview': { light: 'var(--dsw-static-neutral-bluish-700)', dark: '#c9d0ca' },
      '--dsw-alias-bg-document-selection': {
        light: 'color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)',
        dark: 'color-mix(in srgb, #4d9c61 40%, transparent)',
      },
      '--dsw-alias-bg-layer-1': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#1e211f' },
      '--dsw-alias-bg-layer-2': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#242624' },
      '--dsw-alias-bg-layer-3': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#2a2d2b' },
      '--dsw-alias-bg-overlay': { light: 'var(--dsw-static-neutral-bluish-150)', dark: '#242624' },
      '--dsw-alias-bg-mask-drop': { light: 'rgba(255, 255, 255, 0.7)', dark: 'rgba(24, 28, 25, 0.7)' },
      '--dsw-alias-bg-mask-photo': { light: 'rgba(0, 0, 0, 0.88)', dark: 'rgba(0, 0, 0, 0.88)' },
      '--dsw-alias-bg-module-platform': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#242624' },
      '--dsw-alias-bg-multi-select': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#242624' },
      '--dsw-alias-bg-mask-1': { light: 'rgba(0, 0, 0, 0.24)', dark: 'rgba(0, 0, 0, 0.5)' },
      '--dsw-alias-bg-mask-2': { light: 'rgba(0, 0, 0, 0.12)', dark: 'rgba(0, 0, 0, 0.2)' },
      '--dsw-alias-bg-mask-3': { light: 'rgba(0, 0, 0, 0.48)', dark: 'rgba(0, 0, 0, 0.48)' },
      '--dsw-alias-card-fill': { light: 'var(--dsw-static-neutral-50)', dark: '#1e211f' },
      '--dsw-alias-card-fill-hover': { light: 'var(--dsw-static-neutral-100)', dark: '#252927' },
      '--dsw-alias-card-tile-fill': {
        light: 'color-mix(in srgb, var(--dsw-static-neutral-00) 50%, transparent)',
        dark: 'rgb(255 255 255 / 5%)',
      },
      '--dsw-alias-hovercard-bg': { light: 'var(--dsw-static-neutral-bluish-850)', dark: 'rgb(36 38 36 / 99%)' },
      '--dsw-alias-hovercard-label-primary': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#f0f2f0' },
      '--dsw-alias-hovercard-label-secondary': { light: 'var(--dsw-static-neutral-bluish-300)', dark: '#c2c8c3' },
      '--dsw-alias-hovercard-label-tertiary': { light: 'var(--dsw-static-neutral-bluish-400)', dark: '#9aa29c' },
      '--dsw-alias-hovercard-state-done': { light: 'var(--dsw-static-violet-400)', dark: '#7ec391' },
      '--dsw-alias-hovercard-state-error': { light: 'var(--dsw-static-red-400)', dark: '#e06a6a' },
      '--dsw-alias-border-inverted2': { light: 'rgba(0, 0, 0, 0)', dark: 'rgba(255, 255, 255, 0.08)' },
      '--dsw-alias-border-inverted': { light: 'rgba(0, 0, 0, 0)', dark: 'rgba(255, 255, 255, 0.06)' },
      '--dsw-alias-border-l1': { light: 'rgba(0, 0, 0, 0.04)', dark: 'rgb(255 255 255 / 5%)' },
      '--dsw-alias-border-l2-darkmode-thin': { light: 'rgba(0, 0, 0, 0.1)', dark: 'rgb(128 158 139 / 10%)' },
      '--dsw-alias-border-l2': { light: 'rgba(0, 0, 0, 0.1)', dark: 'rgb(128 158 139 / 15%)' },
      '--dsw-alias-border-l3': { light: 'rgba(0, 0, 0, 0.12)', dark: 'rgb(128 158 139 / 22%)' },
      '--dsw-alias-border-l4': { light: 'rgba(0, 0, 0, 0.16)', dark: 'rgb(128 158 139 / 28%)' },
      '--dsw-alias-border-selected': { light: 'var(--dsw-static-neutral-bluish-400)', dark: '#4d9c61' },
      '--dsw-alias-brand-primary': { light: 'var(--dsw-static-neutral-bluish-1000)', dark: '#4d9c61' },
      '--dsw-alias-brand-primary-invert': { light: 'var(--dsw-static-neutral-bluish-1000)', dark: '#101411' },
      '--dsw-alias-brand-primary-new-colorprimary-new-color': { light: 'rgb(65, 118, 230)', dark: '#4d9c61' },
      '--dsw-alias-brand-text': { light: 'var(--dsw-static-neutral-bluish-1000)', dark: '#eef2ef' },
      '--dsw-alias-button-contrast-fill': { light: 'var(--dsw-static-neutral-bluish-700)', dark: '#e7ece8' },
      '--dsw-alias-button-elevated-fill': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#2a2e2b' },
      '--dsw-alias-button-floating-fill': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#1e211f' },
      '--dsw-alias-button-floating-hover': { light: 'var(--dsw-static-neutral-bluish-75)', dark: '#262a27' },
      '--dsw-alias-button-ghost-active-border': { light: 'var(--dsw-static-neutral-bluish-500)', dark: 'rgb(77 156 97 / 55%)' },
      '--dsw-alias-button-ghost-active-fill': { light: 'var(--dsw-static-neutral-bluish-100)', dark: 'rgb(77 156 97 / 14%)' },
      '--dsw-alias-button-ghost-active-hover': { light: 'var(--dsw-static-neutral-bluish-150)', dark: 'rgb(77 156 97 / 20%)' },
      '--dsw-alias-button-info-fill': { light: 'var(--dsw-static-deepseek-500)', dark: '#4d9c61' },
      '--dsw-alias-button-info-hover': { light: 'var(--dsw-static-deepseek-400)', dark: '#5caf70' },
      '--dsw-alias-button-primary-dimmed': { light: 'var(--dsw-static-neutral-bluish-100)', dark: '#2d4335' },
      '--dsw-alias-button-primary-fill': { light: 'var(--dsw-alias-brand-primary)', dark: '#4d9c61' },
      '--dsw-alias-button-primary-hover': { light: 'var(--dsw-static-neutral-bluish-750)', dark: '#5caf70' },
      '--dsw-alias-button-tool-bar-fill': { light: 'rgba(84, 85, 87, 0.5)', dark: 'rgb(255 255 255 / 5%)' },
      '--dsw-alias-button-tool-bar-fill-invisible': { light: 'rgba(31, 31, 31, 0.36)', dark: 'rgb(0 0 0 / 18%)' },
      '--dsw-alias-button-tool-bar-hover': { light: 'rgba(84, 85, 87, 0.6)', dark: 'rgb(255 255 255 / 9%)' },
      '--dsw-alias-chart-messages': { light: 'var(--dsw-static-blue-450)', dark: '#6fbd86' },
      '--dsw-alias-chart-system': { light: 'var(--dsw-static-neutral-bluish-400)', dark: '#8b948e' },
      '--dsw-alias-chart-tools': { light: 'var(--dsw-static-violet-400)', dark: '#5fae9a' },
      '--dsw-alias-code-diff-added': { light: 'var(--dsw-static-green-500-a08)', dark: 'rgb(77 156 97 / 14%)' },
      '--dsw-alias-code-diff-deleted': { light: 'var(--dsw-static-red-600-a08)', dark: 'rgb(224 106 106 / 12%)' },
      '--dsw-alias-file-diff-added-bg': { light: 'rgb(230, 244, 231)', dark: '#1f3124' },
      '--dsw-alias-file-diff-added-gutter': { light: 'rgb(237, 247, 237)', dark: '#17251b' },
      '--dsw-alias-file-diff-added-marker': { light: 'rgb(1, 162, 65)', dark: '#4fbf78' },
      '--dsw-alias-file-diff-deleted-bg': { light: 'rgb(252, 230, 226)', dark: '#3a2320' },
      '--dsw-alias-file-diff-deleted-gutter': { light: 'rgb(253, 236, 233)', dark: '#291816' },
      '--dsw-alias-file-diff-deleted-marker': { light: 'rgb(186, 39, 35)', dark: '#e06a6a' },
      '--dsw-alias-illustration-background': { light: 'var(--dsw-static-neutral-bluish-55)', dark: '#1e211f' },
      '--dsw-alias-illustration-backing': { light: 'var(--dsw-static-neutral-bluish-310)', dark: '#2a2d2b' },
      '--dsw-alias-illustration-detail': { light: 'var(--dsw-static-neutral-bluish-310)', dark: '#5b665f' },
      '--dsw-alias-illustration-inset': { light: 'var(--dsw-alias-illustration-surface)', dark: '#2a2d2b' },
      '--dsw-alias-illustration-shadow': { light: 'var(--dsw-alias-illustration-surface)', dark: '#1e211f' },
      '--dsw-alias-illustration-surface': { light: 'var(--dsw-static-neutral-bluish-90)', dark: '#333834' },
      '--dsw-alias-interactive-bg-active': { light: 'rgba(38, 49, 72, 0.1)', dark: 'rgb(255 255 255 / 8%)' },
      '--dsw-alias-interactive-bg-hover': { light: 'rgba(38, 49, 72, 0.06)', dark: 'rgb(255 255 255 / 5%)' },
      '--dsw-alias-interactive-bg-hover-accent': { light: 'rgba(38, 49, 72, 0.14)', dark: 'rgb(77 156 97 / 18%)' },
      '--dsw-alias-interactive-bg-hover-danger': { light: 'rgba(236, 19, 19, 0.05)', dark: 'rgb(224 106 106 / 14%)' },
      '--dsw-alias-interactive-bg-hover-solid': { light: 'var(--dsw-static-neutral-bluish-75)', dark: '#262a27' },
      '--dsw-alias-json-tree-hover': { light: 'rgb(60 64 67 / 4%)', dark: 'rgb(232 234 237 / 5%)' },
      '--dsw-alias-json-tree-icon': { light: '#5f6368', dark: '#9aa0a6' },
      '--dsw-alias-json-tree-keyword': { light: '#1c00cf', dark: '#99c8ff' },
      '--dsw-alias-json-tree-number': { light: '#1c00cf', dark: '#99c8ff' },
      '--dsw-alias-json-tree-property': { light: '#881391', dark: '#5db0d7' },
      '--dsw-alias-json-tree-punctuation': { light: '#202124', dark: '#e8eaed' },
      '--dsw-alias-json-tree-string': { light: '#c41a16', dark: '#f28b82' },
      '--dsw-alias-label-caption': { light: 'var(--dsw-static-neutral-bluish-400)', dark: '#87918a' },
      '--dsw-alias-label-deep-diving': {
        light: 'color-mix(in srgb, var(--dsw-static-deepseek-500) 70%, var(--dsw-static-blue-950))',
        dark: 'color-mix(in srgb, #6fbd86 55%, #aab2ac)',
      },
      '--dsw-alias-label-deep-diving-shimmer': {
        light: 'color-mix(in srgb, var(--dsw-static-deepseek-500) 30%, var(--dsw-static-blue-950))',
        dark: 'color-mix(in srgb, #8fd3a4 55%, #6fbd86)',
      },
      '--dsw-alias-label-dimmed': { light: 'var(--dsw-static-neutral-bluish-200)', dark: '#5c665f' },
      '--dsw-alias-label-on-color': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#ffffff' },
      '--dsw-alias-label-primary': { light: 'var(--dsw-static-neutral-bluish-1000)', dark: '#e9eeea' },
      '--dsw-alias-label-primary-bluish': { light: 'var(--dsw-static-blue-900)', dark: '#e9eeea' },
      '--dsw-alias-label-primary-dimmed': { light: 'var(--dsw-static-neutral-bluish-950)', dark: '#d4dbd6' },
      '--dsw-alias-label-primary-foreground': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#121613' },
      '--dsw-alias-label-primary-inverted': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#161a17' },
      '--dsw-alias-label-secondary': { light: 'var(--dsw-static-neutral-bluish-700)', dark: '#aab4ac' },
      '--dsw-alias-label-shimmer': {
        light: 'color-mix(in srgb, var(--dsw-static-neutral-1000) 30%, transparent)',
        dark: 'color-mix(in srgb, var(--dsw-static-neutral-00) 35%, transparent)',
      },
      '--dsw-alias-label-tertiary': { light: 'var(--dsw-static-neutral-bluish-600)', dark: '#8b958e' },
      '--dsw-alias-link': { light: 'var(--dsw-static-deepseek-500)', dark: '#7ec391' },
      '--dsw-alias-markdown-citation': { light: 'var(--dsw-static-neutral-bluish-100)', dark: '#2a2e2b' },
      '--dsw-alias-markdown-code-block': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#151817' },
      '--dsw-alias-markdown-code-block-banner': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#1b1e1c' },
      '--dsw-alias-markdown-code-segment-selected': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#242826' },
      '--dsw-alias-markdown-code-segment-unselected': { light: 'var(--dsw-static-neutral-bluish-75)', dark: '#151817' },
      '--dsw-alias-markdown-inline-code': { light: 'var(--dsw-static-neutral-50)', dark: 'rgb(111 189 134 / 12%)' },
      '--dsw-alias-markdown-placeholder': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#1e211f' },
      '--dsw-alias-markdown-tag': { light: 'var(--dsw-static-neutral-bluish-75)', dark: '#242826' },
      '--dsw-alias-menu-icon': { light: 'var(--dsw-static-neutral-bluish-800)', dark: '#d0d8d2' },
      '--dsw-alias-scrollbar-bg-l1': { light: 'var(--dsw-static-neutral-200)', dark: 'rgb(79 91 83 / 55%)' },
      '--dsw-alias-scrollbar-bg-l2': { light: 'var(--dsw-static-neutral-200)', dark: 'rgb(95 108 99 / 65%)' },
      '--dsw-alias-scrollbar-hover-l1': { light: 'var(--dsw-static-neutral-300)', dark: 'rgb(102 117 107 / 70%)' },
      '--dsw-alias-scrollbar-hover-l2': { light: 'var(--dsw-static-neutral-300)', dark: 'rgb(122 138 127 / 80%)' },
      '--dsw-alias-state-business-primary': { light: 'var(--dsw-static-deepseek-500)', dark: '#6fbd86' },
      '--dsw-alias-state-business-tertiary': { light: 'var(--dsw-static-deepseek-100)', dark: '#2d4335' },
      '--dsw-alias-state-done-primary': { light: 'var(--dsw-static-violet-600)', dark: '#7ec391' },
      '--dsw-alias-state-error-primary': { light: 'var(--dsw-static-red-600)', dark: '#e06a6a' },
      '--dsw-alias-state-error-secondary': { light: 'var(--dsw-static-red-400)', dark: '#ef8f8f' },
      '--dsw-alias-state-idle-primary': { light: 'var(--dsw-static-neutral-300)', dark: '#6e7a72' },
      '--dsw-alias-state-success-primary': { light: 'var(--dsw-static-green-500)', dark: '#6fbd86' },
      '--dsw-alias-state-success-secondary': { light: 'var(--dsw-static-green-400)', dark: '#58a56e' },
      '--dsw-alias-state-success-tertiary': { light: 'var(--dsw-static-green-100)', dark: '#2e4c3a' },
      '--dsw-alias-state-warn-label': { light: 'var(--dsw-static-amber-600)', dark: '#c9a15c' },
      '--dsw-alias-state-warn-primary': { light: 'var(--dsw-static-amber-500)', dark: '#d6a85a' },
      '--dsw-alias-state-warn-secondary': { light: 'var(--dsw-static-amber-400)', dark: '#e2bd7a' },
      '--dsw-alias-state-warn-tertiary': { light: 'var(--dsw-static-amber-100)', dark: '#3a2f1e' },
      '--dsw-alias-switch-thumb': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#d8dfd9' },
      '--dsw-alias-toast-action': { light: 'var(--dsw-static-deepseek-400)', dark: '#8fd3a4' },
      '--dsw-alias-toast-bg': { light: 'var(--dsw-static-neutral-bluish-800)', dark: 'rgb(42 46 43 / 98%)' },
      '--dsw-alias-toast-label': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#eef2ef' },
      '--dsw-alias-tooltip-bg': { light: 'var(--dsw-static-neutral-bluish-850)', dark: 'rgb(42 46 43 / 98%)' },
      '--dsw-alias-tooltip-key-bg': {
        light: 'color-mix(in srgb, var(--dsw-alias-tooltip-bg), white 18%)',
        dark: 'color-mix(in srgb, var(--dsw-alias-tooltip-bg), white 15%)',
      },
      '--dsw-alias-tooltip-label': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#ffffff' },
      '--dsw-alias-trajectory-accent': { light: 'var(--dsw-static-blue-500)', dark: '#6fbd86' },
      '--dsw-alias-turn-trigger-bg': { light: 'var(--dsw-alias-markdown-code-block)', dark: '#151817' },
      '--dsw-alias-turn-trigger-bg-hover': { light: 'var(--dsw-alias-interactive-bg-hover)', dark: '#232725' },
      /* The user's message bubble rides the same surface as the composer card.
         Two reasons: the host's stock light bubble is a near-white blue
         (`--dsw-static-deepseek-50`) that is NOT part of the neutral ramp, so the
         grey appearance stop could not reach it and it stayed white on grey; and
         matching the input card keeps "what I typed" and "what I am typing" on
         one material. The highlight tier is the bubble's own hover state. */
      '--dsw-specific-bubble': { light: 'var(--dsw-specific-input-major)', dark: '#26302a' },
      '--dsw-specific-bubble-highlight': {
        light: 'color-mix(in srgb, var(--dsw-specific-input-major) 88%, var(--dsw-static-neutral-bluish-200))',
        dark: '#2f3b33',
      },
      '--dsw-specific-file-upload-track': { light: 'rgba(0, 0, 0, 0.08)', dark: 'rgb(0 0 0 / 20%)' },
      '--dsw-specific-guide-hero': { light: 'var(--dsw-static-neutral-200)', dark: '#4d9c61' },
      '--dsw-specific-input-major': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#212422' },
      '--dsw-specific-login-input': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#171a18' },
      '--dsw-specific-menu': { light: 'var(--dsw-menu-surface-fill)', dark: 'rgb(33 36 34 / 97%)' },
      '--dsw-specific-selector': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#242624' },
      '--dsw-specific-sidebar-fill': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#242624' },
      '--dsw-specific-sidebar-nav-item-active': { light: 'var(--dsw-static-neutral-bluish-100)', dark: 'rgb(77 156 97 / 13%)' },
      '--dsw-specific-sidebar-nav-item-active-accent': { light: 'var(--dsw-static-deepseek-100)', dark: 'rgb(77 156 97 / 18%)' },
      '--dsw-specific-sidebar-right-flash': { light: 'var(--dsw-alias-brand-primary-new-colorprimary-new-color)', dark: '#8fd3a4' },
      '--dsw-specific-tip': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#242624' },
      '--dsw-menu-surface-fill': { light: 'rgba(252, 253, 254, 0.7)', dark: 'rgb(33 36 34 / 78%)' },
      '--dsw-alias-menu-group-header-fill': { light: 'rgba(248, 249, 250, 0.94)', dark: 'rgb(33 36 34 / 96%)' },
    }

    /** Light schemes keep the host's white / very-light-grey neutral surfaces.
     * Only theme-bearing tokens change. Both maps intentionally have identical
     * keys so switching accent can never leave a stray green or violet value. */
    const LIGHT_ACCENTS = {
      sage: {
        '--dsw-alias-bg-document-selection': 'color-mix(in srgb, #4d9c61 30%, transparent)',
        '--dsw-alias-border-selected': '#4d9c61',
        '--dsw-alias-brand-primary': '#3d8050',
        '--dsw-alias-brand-primary-invert': '#ffffff',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#3d8050',
        '--dsw-alias-button-ghost-active-border': 'rgb(63 133 82 / 45%)',
        '--dsw-alias-button-ghost-active-fill': 'rgb(63 133 82 / 10%)',
        '--dsw-alias-button-ghost-active-hover': 'rgb(63 133 82 / 15%)',
        '--dsw-alias-button-info-fill': '#3d8050',
        '--dsw-alias-button-info-hover': '#357446',
        '--dsw-alias-button-primary-dimmed': '#e2efe6',
        '--dsw-alias-button-primary-hover': '#357446',
        '--dsw-alias-chart-messages': '#4d9c61',
        '--dsw-alias-chart-tools': '#4f927c',
        '--dsw-alias-code-diff-added': 'rgb(77 156 97 / 10%)',
        '--dsw-alias-file-diff-added-bg': 'rgb(230 244 231)',
        '--dsw-alias-file-diff-added-gutter': 'rgb(237 247 237)',
        '--dsw-alias-file-diff-added-marker': '#358448',
        '--dsw-alias-hovercard-state-done': '#3d8050',
        '--dsw-alias-interactive-bg-hover-accent': 'rgb(77 156 97 / 12%)',
        '--dsw-alias-label-deep-diving': 'color-mix(in srgb, #3d8050 70%, #68736b)',
        '--dsw-alias-label-deep-diving-shimmer': 'color-mix(in srgb, #4d9c61 45%, #68736b)',
        '--dsw-alias-link': '#357446',
        '--dsw-alias-markdown-inline-code': 'rgb(77 156 97 / 10%)',
        '--dsw-alias-state-business-primary': '#3d8050',
        '--dsw-alias-state-business-tertiary': '#e2efe6',
        '--dsw-alias-state-done-primary': '#3d8050',
        '--dsw-alias-state-success-primary': '#3d8050',
        '--dsw-alias-state-success-secondary': '#4d9c61',
        '--dsw-alias-state-success-tertiary': '#e2efe6',
        '--dsw-alias-toast-action': '#357446',
        '--dsw-alias-trajectory-accent': '#4d9c61',
        '--dsw-specific-bubble': 'var(--dsw-specific-input-major)',
        '--dsw-specific-bubble-highlight': 'color-mix(in srgb, var(--dsw-specific-input-major) 88%, #cbd0d9)',
        '--dsw-specific-guide-hero': '#4d9c61',
        '--dsw-specific-sidebar-nav-item-active': 'rgb(77 156 97 / 10%)',
        '--dsw-specific-sidebar-nav-item-active-accent': 'rgb(77 156 97 / 14%)',
        '--dsw-specific-sidebar-right-flash': '#4d9c61',
      },
      violet: {
        '--dsw-alias-bg-document-selection': 'color-mix(in srgb, #96789f 28%, transparent)',
        '--dsw-alias-border-selected': '#8f7296',
        '--dsw-alias-brand-primary': '#715173',
        '--dsw-alias-brand-primary-invert': '#ffffff',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#715173',
        '--dsw-alias-button-ghost-active-border': 'rgb(113 81 115 / 42%)',
        '--dsw-alias-button-ghost-active-fill': 'rgb(113 81 115 / 10%)',
        '--dsw-alias-button-ghost-active-hover': 'rgb(113 81 115 / 15%)',
        '--dsw-alias-button-info-fill': '#715173',
        '--dsw-alias-button-info-hover': '#5f4362',
        '--dsw-alias-button-primary-dimmed': '#eee8f1',
        '--dsw-alias-button-primary-hover': '#5f4362',
        '--dsw-alias-chart-messages': '#96789f',
        '--dsw-alias-chart-tools': '#866d91',
        '--dsw-alias-code-diff-added': 'rgb(150 120 159 / 10%)',
        '--dsw-alias-file-diff-added-bg': 'rgb(242 236 245)',
        '--dsw-alias-file-diff-added-gutter': 'rgb(247 243 249)',
        '--dsw-alias-file-diff-added-marker': '#86658e',
        '--dsw-alias-hovercard-state-done': '#715173',
        '--dsw-alias-interactive-bg-hover-accent': 'rgb(150 120 159 / 12%)',
        '--dsw-alias-label-deep-diving': 'color-mix(in srgb, #715173 70%, #756a78)',
        '--dsw-alias-label-deep-diving-shimmer': 'color-mix(in srgb, #96789f 45%, #756a78)',
        '--dsw-alias-link': '#654668',
        '--dsw-alias-markdown-inline-code': 'rgb(150 120 159 / 10%)',
        '--dsw-alias-state-business-primary': '#715173',
        '--dsw-alias-state-business-tertiary': '#eee8f1',
        '--dsw-alias-state-done-primary': '#715173',
        '--dsw-alias-state-success-primary': '#715173',
        '--dsw-alias-state-success-secondary': '#96789f',
        '--dsw-alias-state-success-tertiary': '#eee8f1',
        '--dsw-alias-toast-action': '#654668',
        '--dsw-alias-trajectory-accent': '#96789f',
        '--dsw-specific-bubble': 'var(--dsw-specific-input-major)',
        '--dsw-specific-bubble-highlight': 'color-mix(in srgb, var(--dsw-specific-input-major) 88%, #cbd0d9)',
        '--dsw-specific-guide-hero': '#96789f',
        '--dsw-specific-sidebar-nav-item-active': 'rgb(150 120 159 / 10%)',
        '--dsw-specific-sidebar-nav-item-active-accent': 'rgb(150 120 159 / 14%)',
        '--dsw-specific-sidebar-right-flash': '#96789f',
      },
    }
    const SAGE_TOKENS = Object.fromEntries(Object.entries(TOKENS).map(([name, modes]) => [
      name, { light: LIGHT_ACCENTS.sage[name] ?? modes.light, dark: modes.dark },
    ]))

    /** Velvet-violet counterpart: preserve the sage theme's neutral charcoal
     * canvas, grey text, menus and scrollbars. Only chromatic green accents and
     * visibly green surfaces are replaced, using muted grey-violet values.
     * Neutral light values stay stock; LIGHT_ACCENTS supplies violet's matching
     * light accents without changing that neutral hierarchy. */
    const VIOLET_REPLACEMENTS = {
      '#2d4335': '#3a273f', '#1f3124': '#342839', '#17251b': '#251b29',
      '#2e4c3a': '#3a273f', '#26302a': '#2d2731', '#2f3b33': '#382f3d',
      '#4d9c61': '#96789f', '#5caf70': '#a88bb1', '#6fbd86': '#b39bbd',
      '#7ec391': '#cbb8d9', '#8fd3a4': '#d6c6de', '#4fbf78': '#b39bbd',
      '#5fae9a': '#a58caf',
      'rgb(77 156 97': 'rgb(150 120 159', 'rgb(111 189 134': 'rgb(179 155 189',
      'rgb(128 158 139': 'rgb(117 96 123',
    }
    const VIOLET_TOKENS = Object.fromEntries(Object.entries(TOKENS).map(([name, modes]) => {
      let dark = modes.dark
      for (const [from, to] of Object.entries(VIOLET_REPLACEMENTS)) dark = dark.split(from).join(to)
      return [name, { light: LIGHT_ACCENTS.violet[name] ?? modes.light, dark }]
    }))

    /**
     * Theme surfaces: uniform squared-off 6px corners, green-tinted elevation hairlines,
     * and the faint dot grid that appears behind the home-screen hero.
     *
     * Typography is independent of the dark palette: Chinese text uses Noto
     * Serif SC (the installed cut of Source Han Serif / 鎬濇簮瀹嬩綋), Latin letters
     * and digits use Times New Roman, and the stack falls back through Songti
     * faces down to serif. Code and terminal fonts are deliberately untouched.
     */
    const STYLES = `
html body {
  --dsw-font-family: "Times New Roman", "Noto Serif SC", "Source Han Serif SC", "Source Han Serif CN", "Songti SC", "STSong", "SimSun", serif !important;
  font-family: "Times New Roman", "Noto Serif SC", "Source Han Serif SC", "Source Han Serif CN", "Songti SC", "STSong", "SimSun", serif !important;
  /* One deliberately squared-off R6 system for every rectangular UI surface.
     Intentional circles (avatars, status dots) and slim state bars stay round. */
  --dsw-radius-xs: 6px;
  --dsw-radius-sm: 6px;
  --dsw-radius-md: 6px;
  --dsw-radius-lg: 6px;
  --dsw-radius-xl: 6px;
  --dsw-radius-panel: 6px;
}

html:has(body[data-ds-dark-theme]) { background-color: #141615; }
html:has(body:not([data-ds-dark-theme])) { background-color: #f4f5f4; }
/* The window shell behind the columns: a step darker than the in-app base so the
   frame reads as a distinct surround, exactly as the light scheme's #f4f5f4 sits
   off its #ffffff base. */
html[data-retro-scheme='mist'] { background-color: #dfddd6; }
html[data-retro-scheme='mist'] body { background-color: var(--dsw-alias-bg-base); }


html[data-retro-accent='violet'] body[data-ds-dark-theme] {
  --qsc-accent-strong: #96789f;
  --qsc-accent: #b39bbd;
  --qsc-selection: rgb(150 120 159 / 34%);
  --qsc-elevation: rgb(117 96 123 / 18%);
  --qsc-dot-core: rgb(203 184 217 / 42%);
  --qsc-dot-edge: rgb(203 184 217 / 14%);
  --qsc-guide-dot-core: rgb(203 184 217 / 36%);
  --qsc-guide-dot-edge: rgb(203 184 217 / 12%);
  --qsc-guide-dot-lit-core: rgb(226 212 235 / 58%);
  --qsc-guide-dot-lit-edge: rgb(203 184 217 / 20%);
  --qsc-hero-bloom: rgb(150 120 159 / 11%);
  --qsc-hero-wash: rgb(48 39 52 / 46%);
  --qsc-guide-glow-center: rgb(117 96 123 / 34%);
  --qsc-guide-glow-mid: rgb(54 45 59 / 23%);
  --qsc-guide-glow-edge: rgb(36 31 40 / 12%);
  --qsc-pointer-core: rgb(203 184 217 / 95%);
  --qsc-pointer-mid: rgb(179 155 189 / 46%);
  --qsc-grid-line: rgb(112 98 120 / 26%);
  --qsc-grid-lit: rgb(190 170 202 / 15%);
}

/* Light schemes share the same white / pale-grey canvas. Accent colors are
   darker than their dark-scheme counterparts to remain legible on white. */
body:not([data-ds-dark-theme]) {
  background-color: var(--dsw-alias-bg-base);
  --qsc-accent-strong: #3d8050;
  --qsc-accent: #3d8050;
  --qsc-selection: rgb(77 156 97 / 22%);
  --qsc-elevation: rgb(98 125 106 / 14%);
  --qsc-dot-core: rgb(77 156 97 / 30%);
  --qsc-dot-edge: rgb(77 156 97 / 10%);
  --qsc-guide-dot-core: rgb(77 156 97 / 24%);
  --qsc-guide-dot-edge: rgb(77 156 97 / 8%);
  --qsc-guide-dot-lit-core: rgb(96 168 116 / 44%);
  --qsc-guide-dot-lit-edge: rgb(77 156 97 / 16%);
  --qsc-hero-bloom: rgb(77 156 97 / 8%);
  --qsc-hero-wash: rgb(225 235 227 / 58%);
  --qsc-guide-glow-center: rgb(157 197 168 / 26%);
  --qsc-guide-glow-mid: rgb(207 225 211 / 20%);
  --qsc-guide-glow-edge: rgb(232 239 233 / 12%);
  --qsc-pointer-core: rgb(63 133 82 / 88%);
  --qsc-pointer-mid: rgb(77 156 97 / 38%);
  /* Light sage grid: the same two measured steps as the light violet set
     (rest 1.27:1, pointer-lit 1.72:1 on white), differing only in hue. */
  --qsc-grid-line: rgb(146 166 152 / 28%);
  --qsc-grid-lit: rgb(96 132 106 / 30%);
  --dsw-elevation-stroke-color: var(--qsc-elevation);
  --dsw-focus-ring-color: var(--qsc-accent, #3d8050);
}

html[data-retro-accent='violet'] body:not([data-ds-dark-theme]) {
  --qsc-accent-strong: #715173;
  --qsc-accent: #715173;
  --qsc-selection: rgb(150 120 159 / 22%);
  --qsc-elevation: rgb(113 81 115 / 12%);
  --qsc-dot-core: rgb(113 81 115 / 24%);
  --qsc-dot-edge: rgb(113 81 115 / 9%);
  --qsc-guide-dot-core: rgb(113 81 115 / 20%);
  --qsc-guide-dot-edge: rgb(113 81 115 / 8%);
  --qsc-guide-dot-lit-core: rgb(148 118 155 / 42%);
  --qsc-guide-dot-lit-edge: rgb(113 81 115 / 15%);
  --qsc-hero-bloom: rgb(150 120 159 / 8%);
  --qsc-hero-wash: rgb(234 228 237 / 58%);
  --qsc-guide-glow-center: rgb(194 176 201 / 24%);
  --qsc-guide-glow-mid: rgb(224 215 229 / 20%);
  --qsc-guide-glow-edge: rgb(239 234 242 / 12%);
  --qsc-pointer-core: rgb(113 81 115 / 88%);
  --qsc-pointer-mid: rgb(150 120 159 / 38%);
  --qsc-grid-line: rgb(148 138 152 / 26%);
  --qsc-grid-lit: rgb(120 104 128 / 26%);
}
/* Mist keeps the light layout but the lattice and dots need a stronger ink: the
   same values that read at 1.27:1 over white only reach 1.17:1 over #d7d7d7, so
   the grid visibly fades on the dimmer base. Darkening the LATTICE rather than
   the base is the better lever — text contrast is untouched, and the surface
   still reads as a light scheme. Measured on #d7d7d7: resting 1.52:1 and
   pointer-lit 2.07:1 for sage, 1.55:1 / 2.30:1 for violet. */
html[data-retro-scheme='mist'] body:not([data-ds-dark-theme]) {
  --qsc-grid-line: rgb(88 110 96 / 36%);
  --qsc-grid-lit: rgb(64 96 74 / 30%);
  --qsc-dot-core: rgb(88 110 96 / 40%);
  --qsc-dot-edge: rgb(88 110 96 / 14%);
  --qsc-guide-dot-core: rgb(88 110 96 / 34%);
  --qsc-guide-dot-edge: rgb(88 110 96 / 12%);
  --qsc-guide-dot-lit-core: rgb(64 96 74 / 52%);
  --qsc-guide-dot-lit-edge: rgb(88 110 96 / 22%);
}

html[data-retro-scheme='mist'][data-retro-accent='violet'] body:not([data-ds-dark-theme]) {
  --qsc-grid-line: rgb(100 88 106 / 34%);
  --qsc-grid-lit: rgb(74 62 80 / 30%);
  --qsc-dot-core: rgb(100 88 106 / 38%);
  --qsc-dot-edge: rgb(100 88 106 / 13%);
  --qsc-guide-dot-core: rgb(100 88 106 / 32%);
  --qsc-guide-dot-edge: rgb(100 88 106 / 11%);
  --qsc-guide-dot-lit-core: rgb(74 62 80 / 50%);
  --qsc-guide-dot-lit-edge: rgb(100 88 106 / 20%);
}

body[data-ds-dark-theme] {
  background-color: var(--dsw-alias-bg-base);
  --qsc-accent-strong: #4d9c61;
  --qsc-accent: #6fbd86;
  --qsc-selection: rgb(77 156 97 / 34%);
  --qsc-elevation: rgb(126 156 137 / 18%);
  --qsc-dot-core: rgb(150 186 162 / 46%);
  --qsc-dot-edge: rgb(150 186 162 / 14%);
  --qsc-guide-dot-core: rgb(150 186 162 / 40%);
  --qsc-guide-dot-edge: rgb(150 186 162 / 12%);
  --qsc-guide-dot-lit-core: rgb(190 216 198 / 62%);
  --qsc-guide-dot-lit-edge: rgb(150 186 162 / 22%);
  --qsc-hero-bloom: rgb(77 156 97 / 11%);
  --qsc-hero-wash: rgb(38 60 46 / 46%);
  --qsc-guide-glow-center: rgb(67 128 84 / 34%);
  --qsc-guide-glow-mid: rgb(48 91 62 / 23%);
  --qsc-guide-glow-edge: rgb(33 57 42 / 12%);
  --qsc-pointer-core: rgb(143 211 164 / 95%);
  --qsc-pointer-mid: rgb(111 189 134 / 45%);
  /* Grid picks up the sage family under the green accent: the same measured
     steps as the violet set (rest 1.28:1, pointer-lit 1.73:1 on the charcoal
     canvas), so switching accents changes hue without changing contrast. */
  --qsc-grid-line: rgb(98 124 106 / 22%);
  --qsc-grid-lit: rgb(150 186 162 / 15%);
  --dsw-elevation-stroke-color: var(--qsc-elevation);
  --dsw-focus-ring-color: var(--qsc-accent, #6fbd86);
}

/* The canvas: a faint grid of round dots under a dark-green wash. The hero
   page is ONE element — the previous sheet painted two nested elements there,
   and their 1px origin difference doubled every dot into a colon-like pair.
   Dot diameter and spacing are both reduced to two thirds of the original. */
body [data-phase='hero'] {
  background-image:
    radial-gradient(ellipse 62% 44% at 50% 28%, var(--qsc-hero-bloom), transparent 70%),
    linear-gradient(180deg, var(--qsc-hero-wash), transparent 52%),
    radial-gradient(circle at 50% 50%, var(--qsc-dot-core) 0.7px, var(--qsc-dot-edge) 1.05px, transparent 1.35px);
  background-size: 100% 100%, 100% 100%, 12px 12px;
  background-position: center top, center top, 0 0;
  background-repeat: no-repeat, no-repeat, repeat;
}

body [data-phase='hero'][data-qsc-dot-hover='true'] {
  background-image:
    radial-gradient(ellipse 62% 44% at 50% 28%, var(--qsc-hero-bloom), transparent 70%),
    linear-gradient(180deg, var(--qsc-hero-wash), transparent 52%),
    radial-gradient(circle, var(--qsc-dot-core) 0.7px, var(--qsc-dot-edge) 1.05px, transparent 1.35px),
    radial-gradient(circle 170px at var(--qsc-dot-x) var(--qsc-dot-y), transparent 12%, var(--dsw-alias-bg-base) 100%),
    radial-gradient(circle, var(--qsc-guide-dot-lit-core) 1px, var(--qsc-guide-dot-lit-edge) 1.5px, transparent 1.9px);
  background-size: 100% 100%, 100% 100%, 12px 12px, 100% 100%, 12px 12px;
  background-position: 0 0;
  background-repeat: no-repeat, no-repeat, repeat, no-repeat, repeat;
}

/* The right pane's start page: the accent wash, the 12px dots and a pointer
   highlight, all as background layers of ONE element, so there is a single grid
   origin and the two dot sets can never drift apart.

   Two constraints shaped this:
     - The wash must survive the pointer. A veil placed ABOVE the wash erases it,
       which is exactly what made the purple bloom vanish on hover. So the wash is
       the TOPMOST layer here; the fade veil below it can only affect what is
       beneath the wash — the dots.
     - The dots must fade at both ends AND brighten near the cursor. Layer 3
       (resting dots) sits above layer 4 (pointer veil), so the pointer brightens
       without erasing the dots beyond the circle; layer 2 fades everything below
       it, so both dot sets obey the same vertical falloff.

   Layers, top to bottom:
     1. accent wash;
     2. vertical fade (~82% canvas at each end, clear through the middle);
     3. resting dots;
     4. pointer veil (clear inside the cursor's circle, canvas outside);
     5. brighter dots, visible only through that clear centre.
   No mask and no pseudo-element is used, so the cards and the wash are never
   clipped. The host already uses .guide::after as the flex spacer that lifts the
   centred column, so that layer stays untouched. */
body [data-dockkit-pane]:has([data-sidebar-right-guide]) {
  position: relative;
  background-color: var(--dsw-alias-bg-base);
}

body [data-sidebar-right-guide] {
  position: relative;
  isolation: isolate;
  background-image:
    /* 1. accent wash, on top so nothing below can cover it */
    radial-gradient(
      ellipse 92% 72% at 50% 46%,
      var(--qsc-guide-glow-center) 0%,
      var(--qsc-guide-glow-mid) 36%,
      var(--qsc-guide-glow-edge) 60%,
      transparent 82%),
    /* 2. vertical fade for the dots below */
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 82%, transparent) 0%,
      transparent 30%, transparent 70%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 82%, transparent) 100%),
    /* 3. resting dots */
    radial-gradient(circle at 50% 50%, var(--qsc-guide-dot-core) 0.7px, var(--qsc-guide-dot-edge) 1.05px, transparent 1.35px);
  background-size: 100% 100%, 100% 100%, 12px 12px;
  background-position: 0 0, 0 0, 0 0;
  background-repeat: no-repeat, no-repeat, repeat;
}

body [data-sidebar-right-guide][data-qsc-dot-hover='true'] {
  background-image:
    /* 1. accent wash */
    radial-gradient(
      ellipse 92% 72% at 50% 46%,
      var(--qsc-guide-glow-center) 0%,
      var(--qsc-guide-glow-mid) 36%,
      var(--qsc-guide-glow-edge) 60%,
      transparent 82%),
    /* 2. vertical fade */
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 82%, transparent) 0%,
      transparent 30%, transparent 70%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 82%, transparent) 100%),
    /* 3. resting dots, above the pointer veil so they survive outside it */
    radial-gradient(circle at 50% 50%, var(--qsc-guide-dot-core) 0.7px, var(--qsc-guide-dot-edge) 1.05px, transparent 1.35px),
    /* 4. pointer veil: clear inside the circle, canvas outside it */
    radial-gradient(circle 170px at var(--qsc-dot-x, 50%) var(--qsc-dot-y, 50%),
      transparent 0%, transparent 24%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 60%, transparent) 52%,
      var(--dsw-alias-bg-base) 84%),
    /* 5. brighter dots, visible only through that clear centre */
    radial-gradient(circle at 50% 50%, var(--qsc-guide-dot-lit-core) 0.7px, var(--qsc-guide-dot-lit-edge) 1.1px, transparent 1.45px);
  background-size: 100% 100%, 100% 100%, 12px 12px, 100% 100%, 12px 12px;
  background-position: 0 0, 0 0, 0 0, 0 0, 0 0;
  background-repeat: no-repeat, no-repeat, repeat, no-repeat, repeat;
}

body [data-sidebar-right-guide] > * {
  position: relative;
  z-index: 1;
}

/* Graph paper on the two panes that would otherwise be flat black: a live
   conversation and the right pane's workspace-files page. The home / start page
   is deliberately excluded — it keeps its dot grid and wash.

   The pitch is 1.2x the dot grid's 12px (14.4px), so the lattice reads as its
   own material rather than as misaligned dots.

   Everything is drawn as background layers of the element itself: an element's
   own background paints above its parent's and below its content, so the
   lattice needs no pseudo-element, no z-index and — crucially — no stacking
   context. The host keeps the Conversation root out of the stacking order while
   a conversation is live so unportaled popovers still rise above AppFrame
   chrome, and isolating this pane would trap them.

   Layer order matters and is top-to-bottom:
     1. a canvas-coloured veil (~70%) that leaves the lattice at ~30% at the
        very top and bottom and fully visible through the middle;
     2. the resting lattice;
     3. a second canvas-coloured veil, transparent inside a circle around the
        pointer and opaque outside it;
     4. the brighter lattice, which therefore only exists inside that circle.
   The resting lattice sits ABOVE veil 3 on purpose: the pointer must brighten
   the grid, never erase the part of it that lies outside the circle. Inside the
   circle both lattices stack, so the lines step up by one visible increment
   rather than being replaced by a glow. */
body [data-conversation-content][data-content-phase='active'],
body [data-files-page] {
  position: relative;
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat;
  /* Anchored to the bottom edge of the pane, which both panes share: the two
     lattices stay in phase where they meet, so the conversation column and the
     files pane read as one continuous sheet instead of two separate grids. */
  background-position: 0 100%, 0 100%, 0 100%;
}

/* The pointer highlight lives on the canvas element, but its coordinates are
   registered as NON-INHERITING. That registration is the whole performance fix:
   an ordinary custom property inherits, so writing it on the conversation
   container invalidated style for every descendant — the entire transcript, with
   its code blocks and tool cards — on each pointermove. The Start page felt
   fluid only because its subtree is four cards. With inherits set to false, the
   invalidation stops at the element that actually paints the gradient. */
@property --qsc-grid-x {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-grid-y {
  syntax: '<length>';
  inherits: false;
  initial-value: 40%;
}

/* The same registration for every other pointer-driven coordinate. The guide
   holds four cards and the rail holds several buttons, so an inheriting property
   there also restyles a subtree on every move; none of these values is meant to
   travel to descendants, so declaring them non-inheriting is both correct and
   measurably cheaper. */
@property --qsc-dot-x {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-dot-y {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-guide-x {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-guide-y {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-rail-x {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

@property --qsc-rail-y {
  syntax: '<length>';
  inherits: false;
  initial-value: 50%;
}

body [data-conversation-content][data-content-phase='active'],
body [data-files-page] {
  position: relative;
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat;
  /* Anchored to the bottom edge of the pane, which both panes share: the two
     lattices stay in phase where they meet, so the conversation column and the
     files pane read as one continuous sheet instead of two separate grids. */
  background-position: 0 100%, 0 100%, 0 100%;
}

body [data-conversation-content][data-content-phase='active'][data-qsc-grid-hover='true'],
body [data-files-page][data-qsc-grid-hover='true'] {
  background-image:
    /* 1. top/bottom falloff */
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    /* 2. resting lattice, above the pointer mask */
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    /* 3. pointer mask: clear inside the circle, canvas outside it */
    radial-gradient(circle 150px at var(--qsc-grid-x, 50%) var(--qsc-grid-y, 40%),
      transparent 0%, transparent 26%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent) 52%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 88%, transparent) 74%,
      var(--dsw-alias-bg-base) 92%),
    /* 4. brighter lattice, visible only through the clear centre above */
    linear-gradient(to right, var(--qsc-grid-lit) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-lit) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px, 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat, no-repeat, repeat, repeat;
}

/* The composer seat paints its own opaque fade — a 36px ramp into solid
   bg-base — so the transcript slides out of sight beneath the input card. That
   solid band also hid the lattice, which is why the grid appeared to stop at the
   composer. Repaint the lattice ON TOP of that fade so it runs to the foot of
   the column, with the host's own fade kept last: it still hides the transcript
   and still sits under the opaque input card.

   The bottom-edge veil is transparent at the seat's top and canvas-heavy at its
   bottom, continuing the container's own 84%-to-100% falloff: both are full
   strength where they meet and both are about 30% at the pane's foot, so the
   seam does not show. Bottom-anchored, like the container.

   No pointer layer here on purpose: the seat is only ~150px tall at the foot of
   the column where the veil is already at its dimmest, and the pointer variables
   are relative to the canvas, not to this seat, so reusing them would put the
   highlight in the wrong place. The brightening stays on the column above it. */
body [data-conversation-content][data-content-phase='active'] [data-composer-seat] {
  background-image:
    linear-gradient(180deg,
      transparent 0%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px,
      var(--dsw-alias-bg-base) 36px
    );
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px, 100% 100%;
  background-position: 0 100%, 0 100%, 0 100%, 0 0;
  background-repeat: no-repeat, repeat, repeat, no-repeat;
}

/* The navigator normally paints its own bg-base fill, which would cut the
   lattice off at the tree's edge. Drop it only while the tree owns the whole
   page: once a preview shares the pane the navigator is a raised card and keeps
   its fill so it still separates from the preview beside it. */
body [data-files-page]:not(:has([data-document-preview])) [data-files-navigator] {
  background-color: transparent;
}

/* The SSH workspace files pane.
   In a remote session the dsh-remote plugin registers its own tree under the
   files tab kind, so the host's FilesBody — the only thing that carries
   data-files-page — never renders, and the rule above matched nothing. The
   remote tree's own root is transparent and carries no stable hook, so the
   lattice goes on the host's tab body, which is the one box that always wraps
   it. The :has() keeps this off every other tab, including the tab title,
   which carries the same data attribute on a span.

   No position here on purpose. The tab body is not a containing block today,
   and promoting it would re-anchor any absolutely positioned child the remote
   tree or the docking kit places inside it; a background needs none. */
body [data-sidebar-right-tab]:has([data-rw-explorer-toolbar]) {
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat;
  background-position: 0 100%, 0 100%, 0 100%;
}

body [data-sidebar-right-tab]:has([data-rw-explorer-toolbar])[data-qsc-grid-hover='true'] {
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    radial-gradient(circle 150px at var(--qsc-grid-x, 50%) var(--qsc-grid-y, 40%),
      transparent 0%, transparent 26%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent) 52%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 88%, transparent) 74%,
      var(--dsw-alias-bg-base) 92%),
    linear-gradient(to right, var(--qsc-grid-lit) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-lit) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px, 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat, no-repeat, repeat, repeat;
}

/* The terminal tab.
   The host's screen box fills itself with an opaque bg-base, so a lattice on
   the tab body is hidden behind it and only shows in the states that render no
   screen at all — loading, and the "terminal is missing" card. That rule is the
   one above this comment.

   Once the emulator is mounted, its background layer is the viewport — xterm
   gives it a full-bleed inset over the whole root and its own base CSS fills
   it, and the host recolours it with bg-base. The scroll container is the other
   box xterm fills from the theme background it reads off the screen box. The
   lattice is painted on both as a background-image, over each box's own colour:
   whichever one ends up on top, its lattice is visible, and the rows — DOM
   spans whose default-background cells paint no fill — let it show through.

   Nothing here makes any box transparent, and no colour is overridden. The
   host's cursor observer reads the scroll container's computed background as
   the surface behind a translucent cell and picks the cursor ink from its
   contrast; clearing that colour would make it compute against black and flip
   the cursor in light mode. The longhand background-image also outranks the
   host's background shorthand, so the colour stays and only the paint is
   added.

   No pointer layer: this lattice rests under a full-screen emulator that
   repaints on every byte of output, and a per-move repaint on top of that costs
   far more than the glow is worth. */
body [data-sidebar-right-tab]:has([data-sidebar-terminal]) {
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat;
  background-position: 0 100%, 0 100%, 0 100%;
}

body [data-sidebar-right-tab]:has([data-sidebar-terminal]) .xterm-viewport,
body [data-sidebar-right-tab]:has([data-sidebar-terminal]) .xterm-scrollable-element {
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 14.4px);
  background-size: 100% 100%, 14.4px 14.4px, 14.4px 14.4px;
  background-repeat: no-repeat, repeat, repeat;
  background-position: 0 0, 0 0, 0 0;
}

body ::selection { background: var(--qsc-selection); }

body [data-message-bubble] {
  border-radius: var(--dsw-radius-md);
  /* The bubble now shares the composer card's surface tone, and the host's bubble
     rule carries only a background — no stroke, no shadow — while the composer
     card is lifted by --dsw-elevation-soft. Without the same lift the bubble would
     sit tonally flush with the canvas; borrow the card's own elevation so the two
     read as one material rather than the bubble going flat. */
  box-shadow: var(--dsw-elevation-soft);
}

/* The left workspace tree: session ("task") rows drop one type step from the
   stock 14/12/10 px scale. The row's stable data attribute avoids compiled
   CSS-module class names; only the session title, meta and timestamp shrink. */
[data-row-key^='session:'] > [class*='title'] {
  font-size: 13px;
  line-height: 19px;
}

[data-row-key^='session:'] [class*='meta'] {
  font-size: 11px;
  line-height: 18px;
}

[data-row-key^='session:'] [class*='time'] {
  font-size: 9px;
  line-height: 15px;
}

/* The session marker: the round state dot becomes a slim vertical bar
   in the row's leading cell. The sage green is the resting ink; the two states
   that mean "look at me" keep their own color so an actionable row never reads
   as finished — amber for a pending approval / plan review / question, red for
   an error. The host paints the dot as a ::after circle inside a fixed-size
   span; both the circle and the stock colors are replaced here. The selectors
   are structural (state rows always start with the 16px status cell), so
   compiled CSS-module hashes cannot break them. */
[data-row-key^='session:'] > span:first-child > span[data-state] {
  width: 3px !important;
  height: 14px !important;
  border-radius: 2px !important;
  corner-shape: round;
  background: var(--qsc-accent-strong, #4d9c61) !important;
}

[data-row-key^='session:'] > span:first-child > span[data-state]::after {
  content: none !important;
}

[data-row-key^='session:'] > span:first-child > span[data-state][data-state='warning'] {
  background: #d6a85a !important;
}

[data-row-key^='session:'] > span:first-child > span[data-state][data-state='error'] {
  background: #e06a6a !important;
}

/* The live-activity spinner keeps its ring but adopts the same green. */
[data-row-key^='session:'] > span:first-child > svg[data-state='ongoing'] {
  color: var(--qsc-accent, #6fbd86) !important;
}

/* dsh-remote paints its per-server badge as an 8px colored circle (the amber
   dot some hosts get) in the leading cell; flatten it into the same slim green
   bar so local and SSH rows read alike. */
[data-row-key^='session:'] [data-dsh-remote-mark] > span[aria-hidden='true'] {
  width: 3px !important;
  height: 14px !important;
  border-radius: 2px !important;
  box-shadow: none !important;
  background: var(--qsc-accent-strong, #4d9c61) !important;
}

/* The top action is a flat row like its neighbours, not a bordered card:
   a small plus glyph and a left-aligned label, 34px tall, transparent until
   hovered. The scope of the rule is the expanded sidebar only — the label
   exists only there, so the 36px collapsed rail control keeps its geometry. */
[class*='newSessionRow']:has(span[class*='newSessionLabel']) {
  margin: 0 8px 2px !important;
  flex-wrap: wrap !important;
  row-gap: 2px !important;
}

[class*='newSessionRow'] > [data-slot='sidebar.session.action'] {
  display: contents !important;
}

[class*='newSessionRow']:has(span[class*='newSessionLabel']) button[class*='newSession'] {
  height: 34px !important;
  padding: 6px 8px !important;
  justify-content: flex-start !important;
  border: 0 !important;
  border-radius: var(--dsw-radius-sm) !important;
  background: transparent !important;
  color: var(--dsw-alias-label-primary) !important;
  font-size: 13.5px !important;
  font-weight: 400 !important;
}

[class*='newSessionRow']:has(span[class*='newSessionLabel']) span[class*='newSessionContent'] {
  justify-content: flex-start !important;
  gap: 8px !important;
}

[class*='newSessionRow']:has(span[class*='newSessionLabel']) span[class*='newSessionContent'] > svg {
  display: none !important;
}

/* The stock chat glyph is replaced by a two-hairline plus, matching the
   small "new task" icon without loading another asset. */
[class*='newSessionRow']:has(span[class*='newSessionLabel']) span[class*='newSessionContent']::before {
  content: '';
  flex: none;
  width: 14px;
  height: 14px;
  background:
    linear-gradient(currentColor, currentColor) center / 14px 1.4px no-repeat,
    linear-gradient(currentColor, currentColor) center / 1.4px 14px no-repeat;
  opacity: 0.85;
}

[class*='newSessionRow']:has(span[class*='newSessionLabel']) span[class*='newSessionShortcut'] {
  display: none !important;
}

@media (hover: hover) {
  [class*='newSessionRow']:has(span[class*='newSessionLabel']) button[class*='newSession']:hover {
    background: rgb(255 255 255 / 6%) !important;
  }
}

/* Local / Remote SSH scope switcher, appended under the New Session row by the
   sidebar.session.action occupant. These stay small ghost icons. */
.qsc-scope-row {
  flex: 0 0 100%;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 1px 0 0 2px;
}

.qsc-scope-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}

@media (hover: hover) {
  .qsc-scope-button:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.qsc-scope-button[data-active='true'] {
  color: var(--qsc-accent, #6fbd86);
  background: var(--dsw-alias-button-ghost-active-fill);
}

.qsc-scope-button:focus-visible {
  outline: 1px solid var(--qsc-accent, #6fbd86);
  outline-offset: -1px;
}

.qsc-scope-group,
.qsc-accent-group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.qsc-tool-divider {
  align-self: center;
  width: 1px;
  height: 14px;
  margin: 0 4px;
  background: var(--dsw-alias-border-l2);
}

.qsc-accent-group {
  margin-left: auto;
  padding-right: 8px;
  gap: 3px;
}

.qsc-accent-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  cursor: pointer;
}

.qsc-accent-button:hover {
  background: var(--dsw-alias-button-ghost-active-fill);
}

.qsc-accent-button:focus-visible {
  outline: 1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

.qsc-scheme-button {
  color: var(--dsw-alias-label-secondary);
}

.qsc-scheme-button:hover {
  color: var(--dsw-alias-label-primary);
}

.qsc-scheme-button svg { display: block; }

/* The glow switch reads as the glow itself: lit in the accent while on, the
   ring dropped to the faintest ink while off so the state is legible without
   relying on colour alone. */
.qsc-light-button {
  color: var(--qsc-accent, #6fbd86);
}

.qsc-light-button[data-light='off'] {
  color: var(--dsw-alias-label-tertiary);
}

.qsc-light-button[data-light='off'] circle:first-child {
  opacity: 0.25;
}

.qsc-light-button svg { display: block; }

.qsc-accent-swatch {
  width: 12px;
  height: 12px;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 50%;
  box-shadow: 0 1px 3px rgb(0 0 0 / 24%);
}

.qsc-accent-swatch[data-accent='sage'] { background: #6fbd86; }
.qsc-accent-swatch[data-accent='violet'] { background: #b39bbd; }

/* Right-panel start cards: Every door uses one muted ink. The shipped
   artwork is multicolour (amber folder, blue terminal and globe), so flatten
   every glyph to one solid grey-white instead of chasing per-icon colours. */
body[data-ds-dark-theme] [data-sidebar-right-guide] svg {
  filter: brightness(0) invert(0.78);
}

body:not([data-ds-dark-theme]) [data-sidebar-right-guide] svg {
  filter: brightness(0) invert(0.38);
}

/* All four doors, including Terminal's provider-owned div, share one hover
   surface. Terminal's full-size ghost launch button stays transparent so it
   cannot hide or double the card's hover fill. */
[data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry']) {
  position: relative;
  isolation: isolate;
  transition: background-color 140ms ease;
}

[data-sidebar-right-guide] div[data-sidebar-right-guide-entry] > button[class*='_main'] {
  background: transparent !important;
}

@media (hover: hover) {
  [data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry']):hover {
    background-color: var(--dsw-alias-interactive-bg-hover);
  }
}

/* Pointer-local glow, clipped to the border only. The two mask layers punch
   out the content box, leaving a 1px ring; the card's fill and text never get
   washed by the radial gradient. JS only supplies the two pointer coordinates. */
[data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry'])::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 6;
  box-sizing: border-box;
  padding: 1px;
  border-radius: inherit;
  background: radial-gradient(120px circle at var(--qsc-guide-x, 50%) var(--qsc-guide-y, 50%),
    var(--qsc-pointer-core, rgb(143 211 164 / 95%)) 0%,
    var(--qsc-pointer-mid, rgb(111 189 134 / 45%)) 38%,
    transparent 72%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0;
  pointer-events: none;
  transition: opacity 140ms ease;
}

@media (hover: hover) and (pointer: fine) {
  [data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry']):hover::before {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry']),
  [data-sidebar-right-guide] :is([data-sidebar-right-guide-entry], button[class*='_entry'])::before {
    transition: none;
  }
}

/* dsh-remote publishes a second "工作区文件" door for its SSH explorer; the start
   page keeps one files card, so that duplicate (and its capsule) stays off it. */
[data-sidebar-right-guide] div:has(> [data-sidebar-right-guide-entry='dsh-remote/explorer']) {
  display: none !important;
}

/* Navigation lives on ONE compact floating glass rail beside the
   column. The host's own panel and footer seats are re-laid out, so every
   button keeps its original behaviour. The rail is vertically centred and
   independent of the column's expanded/collapsed state; on Windows the host
   normally hides these seats at zero-width collapse, which is overridden here. */
div[class*='_root']:has(> div [data-sidebar-toggle]) {
  --qsc-rail-left: 12px;
  --qsc-rail-width: 44px;
  /* Content height = 37px per navigation row + 100px for the two footer
     rows, divider, padding and a 16px group gap. Direct-child counts keep the
     capsule snug as panels are pinned, unpinned, added or removed. */
  --qsc-rail-height: min(137px, calc(100vh - 32px));
  --qsc-rail-half-height: min(68.5px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(2)) {
  --qsc-rail-height: min(174px, calc(100vh - 32px));
  --qsc-rail-half-height: min(87px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(3)) {
  --qsc-rail-height: min(211px, calc(100vh - 32px));
  --qsc-rail-half-height: min(105.5px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(4)) {
  --qsc-rail-height: min(248px, calc(100vh - 32px));
  --qsc-rail-half-height: min(124px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(5)) {
  --qsc-rail-height: min(285px, calc(100vh - 32px));
  --qsc-rail-half-height: min(142.5px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(6)) {
  --qsc-rail-height: min(322px, calc(100vh - 32px));
  --qsc-rail-half-height: min(161px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(7)) {
  --qsc-rail-height: min(359px, calc(100vh - 32px));
  --qsc-rail-half-height: min(179.5px, calc(50vh - 16px));
}

div[class*='_root']:has(> div [data-sidebar-toggle]):has(nav[class*='_panelList'] > :nth-child(8)) {
  --qsc-rail-height: min(396px, calc(100vh - 32px));
  --qsc-rail-half-height: min(198px, calc(50vh - 16px));
}

/* Only the expanded workspace column needs to reserve horizontal room. The
   collapsed Windows column stays zero-width; the fixed rail remains visible. */
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) {
  padding-left: 64px !important;
}

/* The main column reads as a raised sheet above the left sidebar, the same way
   the floating rail does: a soft shadow cast to the LEFT, plus a hairline on the
   boundary so the edge stays crisp where the shadow is strongest. The host names
   the centre column with a build-hashed class, so it is matched by the stable
   '_centerCol' suffix every build keeps, as the rail selectors above do. */
div[class*='_centerCol'] {
  box-shadow:
    -1px 0 0 var(--qsc-edge-line, rgb(0 0 0 / 8%)),
    -10px 0 22px -6px var(--qsc-edge-shadow, rgb(0 0 0 / 22%)),
    -26px 0 44px -18px var(--qsc-edge-shadow, rgb(0 0 0 / 16%));
}

body[data-ds-dark-theme] {
  --qsc-edge-line: rgb(0 0 0 / 34%);
  --qsc-edge-shadow: rgb(0 0 0 / 46%);
}

body:not([data-ds-dark-theme]) {
  --qsc-edge-line: rgb(0 0 0 / 8%);
  --qsc-edge-shadow: rgb(23 30 26 / 16%);
}

div[class*='_root']:has(> div [data-sidebar-toggle])::before {
  content: '';
  position: fixed;
  left: var(--qsc-rail-left);
  top: 50%;
  width: var(--qsc-rail-width);
  height: var(--qsc-rail-height);
  transform: translateY(-50%);
  z-index: 39;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg);
  background: color-mix(in srgb, var(--dsw-specific-sidebar-fill) 90%, transparent);
  backdrop-filter: blur(16px) saturate(120%);
  box-shadow: 0 8px 24px rgb(0 0 0 / 24%);
  pointer-events: none;
}

/* The rail uses the same pointer-local, border-only treatment as the guide
   cards. JS sets the hover attribute only while the pointer is inside the
   44px capsule; the mask leaves a 1px ring and never covers the controls. */
div[class*='_root']:has(> div [data-sidebar-toggle])::after {
  content: '';
  position: fixed;
  left: var(--qsc-rail-left);
  top: 50%;
  width: var(--qsc-rail-width);
  height: var(--qsc-rail-height);
  transform: translateY(-50%);
  z-index: 41;
  box-sizing: border-box;
  padding: 1px;
  border-radius: var(--dsw-radius-lg);
  background: radial-gradient(110px circle at var(--qsc-rail-x, 50%) var(--qsc-rail-y, 50%),
    var(--qsc-pointer-core, rgb(143 211 164 / 95%)) 0%,
    var(--qsc-pointer-mid, rgb(111 189 134 / 45%)) 38%,
    transparent 72%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0;
  pointer-events: none;
  transition: opacity 140ms ease;
}

div[class*='_root'][data-qsc-rail-hover='true']:has(> div [data-sidebar-toggle])::after {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  div[class*='_root']:has(> div [data-sidebar-toggle])::after { transition: none; }
}

/* The fixed navigation no longer participates in the host's outer scrolling.
   Remove both container-driven containing/stacking contexts so the navigation,
   glass card and footer always share the viewport in expanded and collapsed
   states. The workspace region receives the remaining grid height and becomes
   the bounded 100cqh size container. Its list keeps overflow-y:auto: the sole
   scroll-state query only locked that list while the outer viewport scrolled,
   which this fixed-rail layout never needs. The existing wheel handoff sees the
   outer viewport at end and therefore leaves native list scrolling intact. */
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > div[class*='_scrollRegion'] {
  container-type: normal !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > div[class*='_scrollRegion'] > div[class*='_scrollArea'] {
  container-type: normal !important;
  grid-template-rows: 8px max-content 2px minmax(0, 1fr);
  overflow: visible !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > div[class*='_scrollRegion'] > div[class*='_scrollArea'] > div[class*='_regionArea'] {
  container-type: size;
}

/* Both seats are transparent guests of that card. Fixed positioning removes
   them from the collapsing column, while their opacity/animation overrides
   prevent a brief disappearance during the host's 150ms collapse transition. */
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] {
  position: fixed !important;
  display: flex !important;
  left: var(--qsc-rail-left);
  top: calc(50vh - var(--qsc-rail-half-height) + 6px);
  z-index: 40;
  box-sizing: border-box;
  width: var(--qsc-rail-width);
  flex-direction: column;
  align-items: center;
  gap: 3px !important;
  margin: 0 !important;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  backdrop-filter: none;
  box-shadow: none;
  animation: none !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelEntry'],
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_moreAnchor'] {
  position: relative;
  display: flex !important;
  flex: none;
  width: 36px;
  margin: 0;
  align-items: center;
  justify-content: center;
  border-inline: 0;
  opacity: 1 !important;
  visibility: visible !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow'] {
  width: 36px;
  height: 34px;
  min-height: 34px;
  flex: none;
  justify-content: center;
  margin: 0;
  padding: 0;
  border-inline: 0;
  border-radius: var(--dsw-radius-md);
  opacity: 1 !important;
  visibility: visible !important;
}

/* The host renders a trailing slot inside every panel row, unconditionally,
   and in the expanded sidebar reserves 31px for it (7px padding + 31px
   min-width). The rail's rows are 36px wide and centre a single glyph, so that
   empty box would push the glyph ~15px to the left while the sidebar is open —
   collapsed it is absolutely positioned and causes no shift, which is why only
   the expanded state showed the bug. Pin it out of flow here too; nothing
   occupies it in the rail, so it can never be needed for layout. */
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelTrailing'] {
  position: absolute;
  right: 5px;
  top: 50%;
  width: 0;
  min-width: 0;
  margin: 0;
  padding: 0;
  transform: translateY(-50%);
  pointer-events: none;
}

/* Freeze the host's expanded 16px icon geometry in both sidebar states. The
   collapsed branch normally requests 18px, which caused the visible jump. */
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelGlyph'] {
  display: inline-flex !important;
  flex: 0 0 16px !important;
  width: 16px !important;
  height: 16px !important;
  align-items: center;
  justify-content: center;
  color: inherit;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelGlyph'] svg {
  display: block;
  width: 16px !important;
  height: 16px !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow'] {
  transition: color 120ms ease, background-color 120ms ease;
}

@media (hover: hover) {
  div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow']:hover {
    color: var(--qsc-accent, #6fbd86) !important;
  }
}

div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelUnpin'] {
  display: none !important;
}

/* In the expanded sidebar the host disables its Tooltip because labels are
   normally visible. Our rail hides those in-row labels, so present the same
   text as a small hover/focus bubble instead. Collapsed mode keeps the host's
   own Tooltip (its labels are not rendered there). */
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_panelTitle'] {
  display: block !important;
  position: absolute;
  left: calc(100% + 12px);
  top: 50%;
  z-index: 60;
  box-sizing: border-box;
  width: max-content;
  max-width: min(240px, calc(100vw - 84px));
  padding: 5px 8px;
  transform: translate(4px, -50%);
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-tooltip-bg);
  box-shadow: 0 4px 14px rgb(0 0 0 / 20%);
  color: var(--dsw-alias-tooltip-label);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  animation: none;
  transition: opacity 100ms ease, transform 100ms ease, visibility 100ms;
}

div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_panelEntry']:hover [class*='_panelTitle'],
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_moreAnchor']:hover [class*='_panelTitle'],
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_panelEntry']:has([class*='_panelRow']:focus-visible) [class*='_panelTitle'],
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_moreAnchor']:has([class*='_panelRow']:focus-visible) [class*='_panelTitle'] {
  opacity: 1;
  visibility: visible;
  transform: translate(0, -50%);
}

@media (prefers-reduced-motion: reduce) {
  div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) nav[class*='_panelList'] [class*='_panelTitle'] {
    transition: none;
  }
}

/* Settings and the account avatar close the same compact card. A short
   divider separates them from navigation without introducing another button. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] {
  position: fixed !important;
  display: flex !important;
  left: var(--qsc-rail-left);
  top: calc(50% + var(--qsc-rail-half-height) - 6px);
  bottom: auto;
  transform: translateY(-100%);
  z-index: 40;
  width: var(--qsc-rail-width);
  flex-direction: column;
  align-items: center;
  gap: 0;
  margin: 0;
  padding: 7px 0 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  backdrop-filter: none;
  box-shadow: none;
  opacity: 1 !important;
  animation: none !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea']::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  width: 22px;
  height: 1px;
  transform: translateX(-50%);
  background: var(--dsw-alias-border-l2);
}

/* Settings and the account row occupy one 36px column, centred inside the
   44px glass card, so both footer rows share the same vertical axis. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_settingsArea'],
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_triggerRow'] {
  width: 36px !important;
  margin: 0 auto !important;
  padding: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
}

/* The rail footer carries one account button only. Update and connection chips
   cannot fit beside a 36px button; the sidebar toggle already carries the
   update badge, so they stay out of the rail instead of shifting the avatar. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_triggerRow'] > :nth-child(n + 2) {
  display: none !important;
}

/* AccountMenu's expanded signed-in root owns an extra 2px inline inset and a
   44px trigger. Clear both so the account button keeps the rail's 36x34 box. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [data-inset='true'] {
  display: flex !important;
  width: 100% !important;
  box-sizing: border-box !important;
  height: 34px !important;
  min-height: 34px !important;
  margin: 0 !important;
  padding: 0 !important;
  align-items: center !important;
  justify-content: center !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button {
  box-sizing: border-box !important;
  width: 36px !important;
  min-width: 36px !important;
  height: 34px !important;
  min-height: 34px !important;
  margin: 0 !important;
  padding: 0 !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: var(--dsw-radius-md) !important;
}

/* The avatar keeps its round face; the skeleton fill is cleared so the single
   button hover wash is the only grey layer beneath it. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='avatar'] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 20px !important;
  height: 20px !important;
  margin: 0 !important;
  border-radius: 50% !important;
  background: transparent !important;
  box-shadow: none !important;
  flex: none !important;
  overflow: hidden !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='avatar'] img {
  width: 20px !important;
  height: 20px !important;
  object-fit: cover !important;
  border-radius: 50% !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_label'] {
  display: none !important;
}

/* The plugin's Settings tile and the account avatar share the rail's last slot
   row: same 36x34 hit box, same R6 radius, one centred icon box. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_footerActions'] {
  width: 36px;
  margin: 0 auto;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] [class*='_footerActions'] > div[data-slot='sidebar.footer.action'] {
  display: contents;
}

/* Only the account button paints the hover wash. The old '_trigger' substring
   also matched the outer '_triggerRow', which stacked a second grey layer. */
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button[class*='_trigger'] {
  box-sizing: border-box !important;
  width: 36px !important;
  min-width: 36px !important;
  height: 34px !important;
  min-height: 34px !important;
  margin: 0 auto !important;
  padding: 0 !important;
  gap: 0 !important;
  align-items: center !important;
  justify-content: center !important;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
}

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button[class*='_trigger']:hover {
  background: var(--dsw-alias-interactive-bg-hover) !important;
}

/* Keep the navigation visible throughout the wide-content fade; only the
   workspace tree itself fades away as the column collapses. */
div[class*='_root'][class*='_fading']:has(> div [data-sidebar-toggle]) > div[class*='_scrollRegion'] {
  opacity: 1 !important;
  transition: none !important;
}

div[class*='_root'][class*='_fading']:has(> div [data-sidebar-toggle]) [class*='_regionArea'],
div[class*='_root'][class*='_fading']:has(> div [data-sidebar-toggle]) [class*='_scrollFade'] {
  opacity: 0 !important;
}

.qsc-rail-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}

.qsc-rail-action:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--qsc-accent, #6fbd86);
}

.qsc-rail-action:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.qsc-rail-action svg {
  width: 16px;
  height: 16px;
}

`

    const scopeStore = createScopeStore()
    const accentStore = createAccentStore()
    const gridLightStore = createGridLightStore()

    return {
      inject: ['theme', 'slots', 'workspaces', 'sessions', 'locale', 'shortcuts'],
      apply(ctx) {
        const workspaces = ctx.get('workspaces')
        const sessions = ctx.get('sessions')
        const shortcuts = ctx.get('shortcuts')
        const schemeStore = createColorSchemeStore(ctx.theme)
        ctx.on('theme/change', () => { schemeStore.sync() })

        /** Open the host Settings panel through its own command, not a copy. */
        const openSettings = () => {
          const registry = shortcuts?.registry
          if (typeof registry?.invoke === 'function') {
            registry.invoke('settings.open', { region: 'page', modal: null, target: null })
          }
        }

        ctx.effect(() => ctx.locale.register(LOCALE_NS, {
          zh: LOCALE_ZH,
          en: LOCALE_EN,
        }), 'retro skeuomorphic: locale')

        ctx.effect(() => {
          let disposeTokens = () => {}
          const updateAccent = () => {
            const accent = accentStore.getSnapshot()
            document.documentElement.setAttribute('data-retro-accent', accent)
            // The host composes inline token variables; later override layers
            // replace the same source cleanly, so no !important CSS battle.
            disposeTokens = ctx.theme.overrideTokens(SOURCE, accent === 'violet' ? VIOLET_TOKENS : SAGE_TOKENS)
          }
          // The appearance mode drives two things: the grey "mist" ramp is a
          // plugin-side override of the host's static neutral scale, and the
          // attribute lets the sheet pick the right shadows and veil colours.
          let disposeMist = () => {}
          const updateScheme = () => {
            const scheme = schemeStore.getSnapshot()
            const root = document.documentElement
            root.setAttribute('data-retro-scheme', scheme)
            disposeMist()
            // Light already resolves to the host's white ramp; mist replaces that
            // ramp with grey. Redefining the scale itself means every alias token,
            // including ones this theme never lists, follows along.
            disposeMist = scheme === 'mist'
              ? ctx.theme.overrideTokens(`${SOURCE}:mist`, MIST_TOKENS)
              : () => {}
          }
          updateAccent()
          updateScheme()
          // A remembered mist / dark has to be pushed into the host on mount.
          schemeStore.apply()
          const disposeAccent = accentStore.subscribe(updateAccent)
          const disposeScheme = schemeStore.subscribe(updateScheme)
          const style = document.createElement('style')
          style.setAttribute('data-dsh-theme', 'retro-skeuomorphic')
          style.textContent = STYLES
          document.head.append(style)
          return () => {
            disposeAccent()
            disposeScheme()
            style.remove()
            disposeMist()
            disposeTokens()
            document.documentElement.removeAttribute('data-retro-accent')
            document.documentElement.removeAttribute('data-retro-scheme')
          }
        }, 'retro skeuomorphic: palette and canvas')

        // Delegate from the document so React can mount/unmount the guide and
        // its More card without observer bookkeeping. Only pointers already
        // inside the guide do work; portaled menus and the rest of the app exit
        // immediately. The custom properties are purely presentational.
        ctx.effect(() => {
          const cardSelector = "[data-sidebar-right-guide-entry], button[class*='_entry']"
          // Same reasoning as the grid: pointermove outruns the compositor, so
          // only the last position of a burst is written, once per frame.
          let pending
          let frame = 0
          const flush = () => {
            frame = 0
            const next = pending
            pending = undefined
            if (!next) return
            next.card.style.setProperty('--qsc-guide-x', `${next.x}px`)
            next.card.style.setProperty('--qsc-guide-y', `${next.y}px`)
          }
          let activeCard
          let activeRect
          let lastTarget
          const updatePointer = (event) => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
            const target = event.target
            if (!(target instanceof Element)) return
            // Moving inside one card resolves the same card every time, so the
            // ancestor walks and the layout read are only worth doing when the
            // pointer crosses into a different element.
            if (target !== lastTarget || !activeCard?.isConnected) {
              const guide = target.closest('[data-sidebar-right-guide]')
              if (!guide) return
              const card = target.closest(cardSelector)
              if (!card || !guide.contains(card)) return
              activeCard = card
              activeRect = card.getBoundingClientRect()
              lastTarget = target
            }
            pending = { card: activeCard, x: event.clientX - activeRect.left, y: event.clientY - activeRect.top }
            if (!frame) frame = requestAnimationFrame(flush)
          }
          document.addEventListener('pointerover', updatePointer, { passive: true })
          document.addEventListener('pointermove', updatePointer, { passive: true })
          return () => {
            document.removeEventListener('pointerover', updatePointer)
            document.removeEventListener('pointermove', updatePointer)
            if (frame) cancelAnimationFrame(frame)
            pending = undefined
            for (const card of document.querySelectorAll(`[data-sidebar-right-guide] :is(${cardSelector})`)) {
              card.style.removeProperty('--qsc-guide-x')
              card.style.removeProperty('--qsc-guide-y')
            }
          }
        }, 'retro skeuomorphic: guide pointer border')

        // The glass rail is a pseudo-element, so it cannot own pointer events.
        // Reconstruct its viewport box from the fixed nav/footer seats (each is
        // six pixels inside the capsule) and hover only that exact rectangle.
        ctx.effect(() => {
          const rootSelector = "div[class*='_root']:has(> div [data-sidebar-toggle])"
          let activeRoot
          const clear = () => {
            if (!activeRoot) return
            activeRoot.removeAttribute('data-qsc-rail-hover')
            activeRoot.style.removeProperty('--qsc-rail-x')
            activeRoot.style.removeProperty('--qsc-rail-y')
            activeRoot = undefined
          }
          const updatePointer = (event) => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
            // The rail is fixed at x=12 and is 44px wide. Avoid any DOM reads
            // for pointer movement everywhere else in the application.
            if (event.clientX < 0 || event.clientX > 80) { clear(); return }
            let nextRoot
            let nextRect
            for (const nav of document.querySelectorAll("nav[class*='_panelList']")) {
              const root = nav.closest(rootSelector)
              const footer = root?.querySelector(":scope > div[class*='_footArea']")
              if (!root || !footer) continue
              const navRect = nav.getBoundingClientRect()
              const footerRect = footer.getBoundingClientRect()
              const left = navRect.left
              const top = navRect.top - 6
              const right = left + navRect.width
              const bottom = footerRect.bottom + 6
              if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) {
                nextRoot = root
                nextRect = { left, top }
                break
              }
            }
            if (!nextRoot) { clear(); return }
            if (activeRoot !== nextRoot) clear()
            activeRoot = nextRoot
            activeRoot.setAttribute('data-qsc-rail-hover', 'true')
            activeRoot.style.setProperty('--qsc-rail-x', `${event.clientX - nextRect.left}px`)
            activeRoot.style.setProperty('--qsc-rail-y', `${event.clientY - nextRect.top}px`)
          }
          document.addEventListener('pointermove', updatePointer, { passive: true })
          document.documentElement.addEventListener('pointerleave', clear)
          window.addEventListener('blur', clear)
          return () => {
            document.removeEventListener('pointermove', updatePointer)
            document.documentElement.removeEventListener('pointerleave', clear)
            window.removeEventListener('blur', clear)
            clear()
          }
        }, 'retro skeuomorphic: rail pointer border')

        // The conversation lattice and files lattice both paint as background
        // layers, so the pointer only moves a coordinate pair and flips a flag.
        // The right pane's Start page runs the same idea over its dot grid.
        // Exactly one element may hold a hover flag at a time, so every switch
        // clears the previous holder before claiming the next.
        //
        // Two things keep this cheap. The coordinates are non-inheriting
        // registered properties, so a move invalidates style for the element
        // that paints them and nothing below it. And geometry is measured on
        // claim, scroll, resize and size change rather than per event:
        // getBoundingClientRect forces a synchronous layout, and a streaming
        // conversation dirties layout constantly, so reading it on every
        // pointermove was forcing a full relayout several times per frame.
        ctx.effect(() => {
          const canvasSelector = "[data-conversation-content][data-content-phase='active'], [data-files-page], [data-sidebar-right-tab]:has([data-rw-explorer-toolbar])"
          const dotSelector = "[data-sidebar-right-guide], [data-phase='hero']"
          let activeCanvas
          let activeDots
          let canvasRect
          let dotsRect
          const clearCanvas = () => {
            if (!activeCanvas) return
            activeCanvas.removeAttribute('data-qsc-grid-hover')
            activeCanvas.style.removeProperty('--qsc-grid-x')
            activeCanvas.style.removeProperty('--qsc-grid-y')
            activeCanvas = undefined
            canvasRect = undefined
          }
          const clearDots = () => {
            if (!activeDots) return
            activeDots.removeAttribute('data-qsc-dot-hover')
            activeDots.style.removeProperty('--qsc-dot-x')
            activeDots.style.removeProperty('--qsc-dot-y')
            activeDots = undefined
            dotsRect = undefined
          }
          const clear = () => {
            clearCanvas()
            clearDots()
          }
          const measure = () => {
            if (activeCanvas) canvasRect = activeCanvas.getBoundingClientRect()
            if (activeDots) dotsRect = activeDots.getBoundingClientRect()
          }

          // One write per frame; only the last position of a burst matters.
          let pending
          let frame = 0
          const flush = () => {
            frame = 0
            const next = pending
            pending = undefined
            if (!next || !activeCanvas) return
            activeCanvas.style.setProperty('--qsc-grid-x', `${next.x}px`)
            activeCanvas.style.setProperty('--qsc-grid-y', `${next.y}px`)
          }

          const updatePointer = (event) => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
            const target = event.target
            if (!(target instanceof Element)) { clear(); return }

            const dots = target.closest(dotSelector)
            const canvas = dots ? null : target.closest(canvasSelector)

            if (dots) {
              if (dots.matches("[data-phase='hero']") && !gridLightStore.getSnapshot()) { clear(); return }
              clearCanvas()
              if (dots !== activeDots) {
                clearDots()
                activeDots = dots
                activeDots.setAttribute('data-qsc-dot-hover', 'true')
                dotsRect = dots.getBoundingClientRect()
              } else if (!dotsRect) dotsRect = dots.getBoundingClientRect()
              activeDots.style.setProperty('--qsc-dot-x', `${event.clientX - dotsRect.left}px`)
              activeDots.style.setProperty('--qsc-dot-y', `${event.clientY - dotsRect.top}px`)
              return
            }

            if (!canvas) { clear(); return }
            // The glow is optional: with it off the canvas never takes the hover
            // attribute, so the six-layer hover background is never applied and
            // the transcript layer is never re-rasterised by a pointer move.
            if (!gridLightStore.getSnapshot()) { clear(); return }
            clearDots()
            if (canvas !== activeCanvas) {
              // Clear the previous canvas before claiming this one: moving
              // straight from the conversation to the files pane must not leave
              // both lit.
              clearCanvas()
              activeCanvas = canvas
              activeCanvas.setAttribute('data-qsc-grid-hover', 'true')
              canvasRect = canvas.getBoundingClientRect()
            } else if (!canvasRect) canvasRect = canvas.getBoundingClientRect()
            pending = { x: event.clientX - canvasRect.left, y: event.clientY - canvasRect.top }
            if (!frame) frame = requestAnimationFrame(flush)
          }
          document.addEventListener('pointerover', updatePointer, { passive: true })
          document.addEventListener('pointermove', updatePointer, { passive: true })
          document.documentElement.addEventListener('pointerleave', clear)
          window.addEventListener('blur', clear)
          window.addEventListener('scroll', measure, { capture: true, passive: true })
          window.addEventListener('resize', measure, { passive: true })
          // Turning the glow off while the pointer rests over the canvas must
          // take the highlight away immediately, not on the next move.
          const disposeLight = gridLightStore.subscribe(() => {
            if (!gridLightStore.getSnapshot()) {
              clearCanvas()
              if (activeDots?.matches("[data-phase='hero']")) clearDots()
            }
          })
          return () => {
            document.removeEventListener('pointerover', updatePointer)
            document.removeEventListener('pointermove', updatePointer)
            document.documentElement.removeEventListener('pointerleave', clear)
            window.removeEventListener('blur', clear)
            window.removeEventListener('scroll', measure, true)
            window.removeEventListener('resize', measure)
            disposeLight()
            if (frame) cancelAnimationFrame(frame)
            pending = undefined
            clear()
          }
        }, 'retro skeuomorphic: grid pointer light')

        // The scope filter lives outside React: it must keep hiding rows while
        // the sidebar is collapsed and the scope row is unmounted. A remembered
        // scope with nothing left in it falls back to showing everything, so a
        // stale choice can never leave the tree looking empty. Both the
        // Workspace rows and the Session summaries feed it, because a Session's
        // own cwd decides which side it belongs to.
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-dsh-retro-scope', '')
          document.head.append(style)
          const update = () => {
            const items = workspaces.list.getSnapshot()?.items ?? EMPTY_WORKSPACES
            const byId = sessions.list.getSnapshot()?.byId ?? {}
            const scope = scopeStore.getSnapshot()
            const anyInScope = items.some(item => isRemoteWorkspace(item) === (scope === 'remote'))
              || Object.values(byId).some(summary => isRemotePath(summary?.cwd) === (scope === 'remote'))
            if (scope !== 'all' && !anyInScope) {
              scopeStore.set('all')
              return
            }
            style.textContent = buildScopeCss(scope, items, byId)
          }
          update()
          const disposeScope = scopeStore.subscribe(update)
          const disposeWorkspaces = workspaces.list.subscribe(update)
          const disposeSessions = sessions.list.subscribe(update)
          return () => {
            disposeScope()
            disposeWorkspaces()
            disposeSessions()
            style.remove()
          }
        }, 'retro skeuomorphic: workspace scope filter')

        ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({
          name: 'sidebar.session.action',
          id: 'retro-skeuomorphic.scope',
          order: 100,
          locale: LOCALE_NS,
          inject: () => ({
            hooks: { scope: scopeStore, workspaceList: workspaces.list, accent: accentStore, scheme: schemeStore, gridLight: gridLightStore },
            setScope: scopeStore.set,
            setAccent: accentStore.set,
            toggleScheme: schemeStore.toggle,
            setGridLight: gridLightStore.set,
          }),
        }, WorkspaceScopeRow))

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'retro-skeuomorphic.rail-settings',
          order: 100,
          locale: LOCALE_NS,
          inject: () => ({ openSettings }),
        }, RailSettingsAction))
      },
    }
  },
})



