/**
 * Observatory edition. Palette tokens, paper draft, session file drawer,
 * floating instrument rail and local/SSH filtering are disposed with the plugin.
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
      'station.title': '工作台', 'station.time': '本地时间', 'station.locale': 'zh-CN',
      'desk.files': '文件',
      'desk.empty': '工作区',
      'desk.ssh': '打开 SSH 文件',
      'desk.choose': '选择工作区后即可浏览文件',
      'desk.full': '打开完整文件面板',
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
      'light.solid': '当前：纯色背景，点击切换到格子背景',
      'light.grid': '当前：格子背景，点击切换到格子背景＋光效',
      'light.glow': '当前：格子背景＋光效，点击切换到纯色背景',
    }
    const LOCALE_EN = {
      'station.title': 'Workbench', 'station.time': 'Local time', 'station.locale': 'en-US',
      'desk.files': 'Files',
      'desk.empty': 'Workspace',
      'desk.ssh': 'Open SSH files',
      'desk.choose': 'Choose a workspace to browse files',
      'desk.full': 'Open full file browser',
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
      'light.solid': 'Solid background · Switch to grid',
      'light.grid': 'Grid background · Switch to grid with glow',
      'light.glow': 'Grid with glow · Switch to solid background',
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

    const NEXT_CANVAS = { solid: 'grid', grid: 'glow', glow: 'solid' }
    function createGridLightStore() {
      let mode = 'glow'
      try {
        const saved = window.localStorage.getItem(GRID_LIGHT_STORAGE_KEY)
        if (saved === 'off') mode = 'grid' // Legacy off kept the static grid.
        else if (Object.hasOwn(NEXT_CANVAS, saved)) mode = saved
      } catch { /* private mode / storage disabled */ }
      const listeners = new Set()
      return {
        getSnapshot: () => mode,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (!Object.hasOwn(NEXT_CANVAS, next) || next === mode) return
          mode = next
          try { window.localStorage.setItem(GRID_LIGHT_STORAGE_KEY, mode) } catch { /* ignore */ }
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
        if (groupRemote) rules.push(`[data-row-key="${CSS.escape(key)}"] { --qsc-remote: 'SSH'; }`)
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

    function ScopeButton({ active, label, text, onClick, children }) {
      return React.createElement('button', {
        type: 'button',
        className: 'qsc-scope-button',
        'data-active': active ? 'true' : undefined,
        'aria-pressed': active,
        title: label,
        'aria-label': label,
        onClick,
      }, children, React.createElement('span', null, text))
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

    /** The ring represents the pointer-lit grid. */
    function LightGlyph() {
      return React.createElement('svg', {
        viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
        'aria-hidden': true,
      },
      React.createElement('circle', { cx: 8, cy: 8, r: 2.4, fill: 'currentColor', stroke: 'none' }),
      React.createElement('circle', { cx: 8, cy: 8, r: 5.6 }))
    }

    function LightButton({ mode, label, onClick }) {
      const h = React.createElement
      const icon = mode === 'glow' ? h(LightGlyph) : h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', stroke: 'currentColor', strokeWidth: 1.2, fill: 'none', 'aria-hidden': true,
      }, h('rect', { x: 2, y: 2, width: 12, height: 12, rx: 2 }),
      mode === 'grid' && h('path', { d: 'M6 2v12M10 2v12M2 6h12M2 10h12' }))
      return h('button', {
        type: 'button', className: 'qsc-accent-button qsc-light-button', 'data-mode': mode,
        title: label, 'aria-label': label, onClick,
      }, icon)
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
            active: scope === 'local', text: t('scope.local'),
            label: `${t('scope.local')} (${localCount})`,
            onClick: () => { toggle('local') },
          }, React.createElement(MonitorGlyph)),
          React.createElement(ScopeButton, {
            active: scope === 'remote', text: 'SSH',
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
            mode: gridLight,
            label: t('light.' + gridLight),
            onClick: () => { setGridLight(NEXT_CANVAS[gridLight]) },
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
      '--dsw-alias-bg-base': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#131919' },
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
      '--dsw-alias-bg-module-platform': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#1d2423' },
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
      '--dsw-specific-input-major': { light: 'var(--dsw-static-neutral-bluish-00)', dark: '#232c2a' },
      '--dsw-specific-login-input': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#171a18' },
      '--dsw-specific-menu': { light: 'var(--dsw-menu-surface-fill)', dark: 'rgb(33 36 34 / 97%)' },
      '--dsw-specific-selector': { light: 'var(--dsw-static-neutral-bluish-60)', dark: '#242624' },
      '--dsw-specific-sidebar-fill': { light: 'var(--dsw-static-neutral-bluish-50)', dark: '#1d2423' },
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

    /** Balance the charcoal canvas and key surfaces with the ink of each print. */
    const VIOLET_REPLACEMENTS = {
      '#131919': '#17161d', '#1d2423': '#22212a', '#232c2a': '#292633',
      '#1e211f': '#211f29', '#242624': '#292631', '#2a2d2b': '#34303d',
      '#aab4ac': '#c3bdce', '#8b958e': '#a59eb3', '#e9eeea': '#f0eaf4',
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

    // Occupy only the Files key: Terminal still owns its shell picker, and the
    // guide keeps its pinned extensions, More menu and native shortcuts.
    // An original two-ink landscape. Generate it once per palette, not per render.
    function observatory(violet) {
      const [ink, shade, pine, lake, air, dawn] = violet
        ? ['#120f23', '#261b3e', '#483059', '#805580', '#df9394', '#f7bd88']
        : ['#081922', '#0e3235', '#1e4b48', '#48766b', '#aabc93', '#f7c47c']
      const gold = '#f3ca85'
      const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
      let seed = 1973
      const rnd = n => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n)
      const drawing = `
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="192" viewBox="0 0 800 192" preserveAspectRatio="none">
<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${ink}"/><stop offset=".32" stop-color="${pine}"/><stop offset=".66" stop-color="${air}"/><stop offset=".88" stop-color="${dawn}"/></linearGradient>
  <linearGradient id="veil"><stop stop-color="${ink}"/><stop offset=".26" stop-color="${shade}" stop-opacity=".97"/><stop offset=".51" stop-color="${shade}" stop-opacity="0"/></linearGradient>
  <linearGradient id="moon" x2="0" y2="1"><stop stop-color="#fff3c4"/><stop offset="1" stop-color="${dawn}"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="${gold}" stop-opacity=".8"/><stop offset="1" stop-color="${dawn}" stop-opacity="0"/></radialGradient>
  <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V4" stroke="${ink}" stroke-width="1.5"/></pattern>
  <pattern id="etch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3" stroke="${ink}" stroke-width=".8"/></pattern>
  <path id="fir" d="M0 0l-4 13 2-1-5 10 4-1-7 12 5-2-8 12 11-2v6h4v-6l11 2-8-12 5 2-7-12 4 1-5-10 2 1Z"/>
  <path id="spark" d="M0-7L1-1 6 0 1 1 0 7-1 1-6 0-1-1Z"/>
  <path id="ridge" d="M0 160L260 138 310 102 325 106 361 76 378 91 389 89 417 110 438 116 450 126 474 114 493 124 513 118 559 84 595 122 661 108 734 63 783 108 800 104V192H0Z"/>
</defs>
<path fill="url(#sky)" d="M0 0H800V192H0Z"/>
<circle cx="511" cy="95" r="130" fill="url(#sun)"/>
<g fill="none" stroke="${gold}" stroke-width=".68">
  <path opacity=".32" d="M241 132Q509-130 790 117M230 145Q525-95 788 152M252 29Q500 138 789 11" stroke-dasharray="2 3"/>
  <g transform="translate(511 90)">
    <circle r="62" opacity=".85"/><circle r="65" opacity=".45"/><circle r="84" opacity=".46"/>
    <circle r="97" stroke-dasharray="1 4" opacity=".7"/><circle r="143" opacity=".35"/>
    <path opacity=".62" d="${repeat(120, i => {
      const a = i * Math.PI / 60
      const p = r => [(Math.cos(a) * r).toFixed(1), (Math.sin(a) * r).toFixed(1)].join(' ')
      return `M${p(67)}L${p(i % 5 ? 70 : 79)}`
    })}"/>
  </g>
</g>
<circle cx="511" cy="90" r="51" fill="url(#moon)"/>
<path d="M447 94h85l-47 2h-72m118 5h40l22-3h-37m-106 8h109l-16 2h-85" fill="${dawn}" opacity=".85"/>
<path d="M292 87l55-2 21-4 43 1 20 4h39l-5 2zm349-10 70-5 7-4 17 1 12 4 53 3zM474 113h110l-46 3h-74z" fill="#ffe4a7" opacity=".65"/>
<use href="#ridge" fill="${lake}"/><use href="#ridge" fill="url(#hatch)" opacity=".48"/>
<path fill="${air}" d="M361 76l-12 25 12-9 2 9 3-11 8 11-2-6 13 11-8-14zM389 89l12 15-9-6 4 10-12-12zM559 84l-11 25 11-7 4 6 6-4 9 6zM734 63l-29 36 16-11-7 15 20-26 3 13 6-8 16 16z"/>
<path fill="${pine}" d="M0 176L300 109 321 121 338 112 371 141 390 131 428 138 445 145 465 139 495 148 522 141 570 120 601 141 739 97 752 104 800 73V192H0Z"/>
<path fill="url(#etch)" opacity=".65" d="M300 109L348 131 371 141 390 131 446 146 466 140 522 154H300z"/>
<path d="M305 152Q444 146 602 151L590 192H330Z" fill="${air}"/>
<path d="${repeat(38, i => `M${419 + rnd(136)} ${151 + rnd(36)}h${rnd(43) + 2}`)}" stroke="${pine}" opacity=".7"/>
<path d="M472 152h58m-49 4h34m-28 4h47m-62 3h38m-18 5h49m-88 4h70m-56 4h16" stroke="${gold}" stroke-width="1.6"/>
<path fill="${shade}" d="M0 133L279 111 318 120 327 113 359 133 402 140 413 153 475 157 423 161 452 173 483 182 504 192H0Z"/>
<path d="M0 0H800V192H0Z" fill="url(#veil)"/>
<g fill="${gold}">
  <path d="${repeat(148, () => `M${rnd(800)} ${rnd(70)}h.1`)}" stroke="${gold}" stroke-linecap="round" stroke-width="1.25" opacity=".64"/>
  <path d="M263 82L296 57 334 64 358 38 385 29 394 43 361 56 358 38M676 32L711 47 742 26 765 42" fill="none" stroke="${gold}" stroke-width=".68" opacity=".65"/>
  ${[[263,82],[296,57],[334,64],[358,38],[385,29],[394,43],[361,56],[676,32],[711,47],[742,26],[765,42]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="1.9"/>`).join('')}
  <use href="#spark" x="296" y="57"/><use href="#spark" x="742" y="26"/><use href="#spark" x="385" y="29"/>
</g>
<!-- Copper dome, cutaway shutter, telescope and lantern windows. -->
<g transform="translate(632 101)" stroke="${ink}" stroke-linejoin="round" stroke-width="2">
  <path fill="${pine}" d="M-83 46V24L-54 13H48L80 27V50Z"/>
  <path fill="${ink}" d="M-91 25L-61 9H55L86 25ZM-79 36H72V50H-79Z"/>
  <path stroke="${gold}" stroke-width="4" stroke-dasharray="4 5" d="M-78 31H76"/>
  <path fill="${ink}" d="M-45 45V-8H45V45Z"/>
  <path fill="${lake}" d="M-44 39V0H-6V39Z"/><path fill="url(#hatch)" d="M-44 39V0H-6V39Z"/>
  <path stroke="${gold}" stroke-width="1" d="M-43 3v33m-1-30h84"/>
  ${repeat(7, i => `<path fill="${i % 3 ? dawn : pine}" d="M${i * 12 - 40} 29V16a4 4 0 0 1 8 0V29Z"/>`)}
  <path fill="${pine}" d="M-50-5A50 50 0 0 1 50-5Z"/>
  <path fill="${air}" d="M-50-5A50 50 0 0 1 0-55Q-20-51-20-5Z"/>
  <path fill="url(#hatch)" d="M-50-5A50 50 0 0 1 50-5Z"/>
  <path fill="${ink}" d="M-27-5Q-25-49-4-55H10Q-5-42-4-5ZM27-5Q24-44 8-54Q44-49 50-5Z"/>
  <path fill="none" stroke="${gold}" stroke-width="1.4" d="M-48-5Q-44-45-8-52M-28-6Q-24-48-5-54M-4-6Q-6-43 10-54M20-5Q19-44 6-52"/>
  <path fill="${ink}" d="M-54 0v-7H54V0Z"/><path stroke="${gold}" stroke-width="1.2" d="M-53-5H45"/>
  <g transform="translate(-16 -34) rotate(32)">
    <path fill="${ink}" d="M-66-6H9V6H-66Z"/><path stroke="${gold}" d="M-66-4H-6"/>
    <path fill="${dawn}" d="M-72-10H-62V10H-72ZM-45-8H-41V8H-45Z"/>
  </g>
</g>
<g fill="${ink}">
  <path d="M0 158L244 148 355 165 389 180 462 187 498 192H0ZM467 192L512 178 550 162 571 152 574 142 671 139 712 148 813 112V192Z"/>
  ${repeat(37, i => {
    const x = i < 16 ? 180 + i * 14 : 690 + (i - 16) * 6
    const h = 17 + rnd(27) + (x > 700 ? (x - 700) * .5 : 0)
    return `<use href="#fir" transform="translate(${x} ${x < 500 ? 149 + i * 2 - h : 148 - h}) scale(${(h / 44).toFixed(2)})"/>`
  })}
</g>
<path stroke="${lake}" fill="none" d="M498 188l51-18 22-13-5 10 16-16h67m-109 37 32-16-7 9 21-18 20-11m-27 33 37-27 43-9m-35 13 18-6 33-2m16 14 34-19"/>
<path stroke="${gold}" stroke-width=".9" opacity=".75" d="M550 164l20-13 6-7h36m-62 25 11-5m12-13 15-2m-65 28 15-5"/>
</svg>`
      return `url("data:image/svg+xml,${encodeURIComponent(drawing)}")`
    }

    // Mean synodic approximation, not an ephemeris. No network or location needed.
    function moonPhase(now, zh) {
      const cycles = (now.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / (86400000 * 29.530588853)
      const fraction = cycles - Math.floor(cycles)
      const cos = Math.cos(fraction * 2 * Math.PI)
      const waxing = fraction < .5
      const light = Math.round((1 - cos) * 50)
      const index = Math.round(fraction * 8) % 8
      const names = zh ? ['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
        : ['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']
      const label = `${names[index]} · ${zh ? `亮面约 ${light}%` : `~${light}% illuminated`}`
      const limb = waxing ? 1 : 0
      const edge = cos < 0 ? limb : 1 - limb
      const path = `M0 -17A17 17 0 0 ${limb} 0 17A${(17*Math.abs(cos)).toFixed(3)} 17 0 0 ${edge} 0 -17Z`
      return { path, label }
    }

    // Only the almanac ticks. Its neighbouring navigator never re-renders on a timer.
    function StationClock({ t }) {
      const h = React.createElement
      const [now, setNow] = React.useState(() => new Date())
      React.useEffect(() => {
        let timer
        const tick = () => {
          clearTimeout(timer)
          if (document.hidden) return
          setNow(new Date())
          timer = setTimeout(tick, 60025 - Date.now() % 60000)
        }
        document.addEventListener('visibilitychange', tick)
        tick()
        return () => {
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', tick)
        }
      }, [])
      const pad = n => String(n).padStart(2, '0')
      const hr = now.getHours(), min = now.getMinutes()
      const time = `${pad(hr)}:${pad(min)}`
      const date = now.toLocaleDateString(t('station.locale') === 'zh-CN' ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', weekday: 'short' })
      const moon = moonPhase(now, t('station.locale') === 'zh-CN')
      return h('div', { className: 'qsc-station', role: 'group', 'aria-label': t('station.title') },
        h('div', { className: 'qsc-almanac' },
          h('time', { dateTime: time, title: t('station.time') }, time), h('span', null, date)),
        h('div', { className: 'qsc-moon', role: 'img', title: moon.label, 'aria-label': moon.label },
          h('svg', { viewBox: '-50 -38 100 76', 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: .7 },
            h('circle', { r: 36, opacity: .32 }),
            h('circle', { r: 31, strokeWidth: 4, strokeDasharray: '.6 3.458', opacity: .68 }),
            h('circle', { r: 26, opacity: .8 }),
            h('path', { d: 'M-48 0h23M25 0h23M0-38v13M0 25v13' }),
            h('circle', { r: 17, fill: '#121522' }),
            h('path', { d: moon.path, fill: '#ffe3a9', stroke: 'none' }),
            h('path', { d: 'M-39-24l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM38 14l1 4 4 1-4 1-1 4-1-4-4-1 4-1z', fill: 'currentColor' }))))
    }

    function DeskFiles({ title, kind, sessionId, useSessions, useTabInfo, renderFactorySlot, t }) {
      const h = React.createElement
      const { panel, tab } = useTabInfo()
      const keyRef = React.useRef(null)
      React.useLayoutEffect(() => {
        const guide = keyRef.current?.closest('[data-sidebar-right-guide]')
        if (!guide) return
        // Count visible entry cells only; the native remote explorer is folded into Files.
        const layout = () => {
          const cells = [...guide.children].filter(el => el.matches('[class*="_entryCell"],[class*="_moreAnchor"]') && getComputedStyle(el).display !== 'none')
          const n = Math.max(1, cells.length)
          const max = Math.max(1, Math.floor((guide.clientWidth - 16) / 82))
          const rows = Math.ceil(n / max)
          guide.style.setProperty('--qsc-cols', Math.ceil(n / rows))
          guide.style.setProperty('--qsc-rows', rows)
        }
        const size = new ResizeObserver(layout)
        const list = new MutationObserver(layout)
        size.observe(guide)
        list.observe(guide, { childList: true })
        layout()
        return () => {
          size.disconnect()
          list.disconnect()
          guide.style.removeProperty('--qsc-cols')
          guide.style.removeProperty('--qsc-rows')
        }
      }, [])
      const cwd = useSessions(state => state.projectionsBySession?.[sessionId]?.values?.workingDirectory
        ?? state.byId?.[sessionId]?.projectionValues?.workingDirectory ?? state.byId?.[sessionId]?.cwd)
      const remote = isRemotePath(cwd)
      const label = typeof cwd === 'string' && cwd ? cwd.split(/[\\/]/).filter(Boolean).pop() || cwd : t('desk.empty')
      const onOpen = React.useCallback(address => {
        if (panel.isFloating) tab.actions.openResource(address)
        else tab.actions.openResource(address, { paneId: panel.id })
      }, [panel.id, panel.isFloating, tab.actions])
      const full = () => {
        tab.actions.openTab(kind, { replaceTab: true })
        tab.actions.close()
      }
      const icon = (d, size = 17) => h('svg', { width: size, height: size, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true }, h('path', { d }))
      const openFiles = h('button', { type: 'button', className: 'qsc-open-files', onClick: full },
        remote ? t('desk.ssh') : title, icon('M5 12h14m-6-6 6 6-6 6', 14))
      // Do not scan an SSH mirror as if it were the authoritative remote tree.
      const tree = tab.visible === false ? null : remote ? openFiles : !cwd ? h('span', { className: 'qsc-empty' }, t('desk.choose'))
        : renderFactorySlot('sidebar.files.navigator', { useTabInfo, page: true, onOpen }, { fallback: openFiles })
      return h(React.Fragment, null,
        tab.visible !== false && h(StationClock, { t }),
        h('button', { type: 'button', 'data-sidebar-right-guide-entry': kind, ref: keyRef, className: 'qsc-file-key',
          title, 'aria-label': title, onClick: full },
          icon('M2 19V5q0-1 1-1h6l2.5 3H21q1 0 1 1v11q0 1-1 1H3q-1 0-1-1M2 10h20'), t('desk.files')),
        h('div', { className: 'qsc-drawer' },
          h('div', { className: 'qsc-drawer-heading' },
            h('strong', { title: cwd }, label),
            h('button', { type: 'button', title: t('desk.full'), 'aria-label': t('desk.full'), onClick: full },
              icon('M4 5h7M4 5v7M20 19h-7m7 0v-7M4 5l6 6m10 8-6-6', 15))),
          h('div', { className: 'qsc-drawer-tree' }, tree),
          cwd && h('div', { className: 'qsc-drawer-foot' },
            icon(remote ? 'M3 4h18v6H3zM3 14h18v6H3zM6 7h1M6 17h1' : 'M2 4h20v13H2zM8 21h8M12 17v4', 14), remote ? t('scope.remote') : t('scope.local'),
            h('span', { title: cwd }, cwd))))
    }

    // Engraved compass rose. Static artwork, no new slot, timers or pointer targets.
    const compassRose = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 64">
  <circle r="31" fill="#47311d" stroke="#fff0b8"/><circle r="28.6" fill="#ffdf9c" stroke="#c08a4e" stroke-width="2"/>
  <circle r="25.2" fill="#f9e8bf" stroke="#75522c" stroke-width="1.2"/><circle r="23" fill="none" stroke="#916338" stroke-width="3" stroke-dasharray=".75 2.2607"/>
  <circle r="17" fill="none" stroke="#b4915e" stroke-width=".7"/>
  <path fill="#ae814e" d="M-14-14 0-5 14-14 5 0 14 14 0 5-14 14-5 0Z"/>
  <path fill="#243839" d="M0-22 5-5 22 0 5 5 0 22-5 5-22 0-5-5Z"/>
  <path fill="#bf4930" d="M0-24 5-5 0 0-5-5Z"/><path fill="#fff2c6" d="M0-22V0L-4-5ZM0 0 20 0 5-4ZM0 0 0 20 4 5ZM0 0-20 0-5 4Z"/>
  <circle r="3.5" fill="#bb8038" stroke="#422815"/><circle r="1.5" fill="#fff4c1"/>
</svg>`)

    // Fixed-size engraved vignettes stay anchored to the right, independent of the digits.
    const plate = art => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="82" viewBox="0 0 180 82">${art}</svg>`)}")`
    const dawnPlate = plate(`
<defs>
  <linearGradient id="disc" x2="0" y2="1"><stop stop-color="#ffda79"/><stop offset="1" stop-color="#e48035"/></linearGradient>
  <g id="ray"><path d="M0 -21V-39M2.8 -21l1.1 -8"/><path fill="#b9742f" stroke="none" d="M0-24l1-4-1-6-1 6z"/></g>
</defs>
<g transform="translate(118 38)" stroke="#af6825" fill="none" stroke-width=".65">
  ${Array.from({ length: 24 }, (_,i) => `<use href="#ray" transform="rotate(${i*15})"/>`).join('')}
  <circle r="18" fill="url(#disc)"/><circle r="20"/><circle r="32" opacity=".58" stroke-dasharray="1 3"/>
</g>
<g fill="#fff9e6" stroke="#b87d43" stroke-width=".85" stroke-linejoin="round">
  <path d="M0 46h48q2-7 10-6c6-15 20-15 26-3q7-2 12 5 9-2 13 5h21l5 2H0M10 53h71m5 0h11m-29 4h45"/>
  <path d="M128 31h17q1-6 9-5c4-12 19-12 23-1l6-2v11h-49zM147 38h30"/>
  <path d="M85 63h24q4-6 11-5 5-9 16-7 7-14 18-3 6-3 12 6h16v11H85m17 4h53m4 0h9"/>
</g>
<g fill="none" stroke="#9c5f28" stroke-width="1.2"><path d="M33 22q5-2 9 2 2-6 8-6m6 9q4-2 7 1 1-4 5-5"/></g>`)
    const mistPlate = plate(`
<defs>
  <pattern id="striations" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0v3" stroke="#394348" stroke-width=".7"/></pattern>
  <path id="ridge" d="M0 54L32 40 45 45 74 22 82 29 90 26 101 34 125 11 141 29 147 26 155 35 181 21V67H0Z"/>
  <path id="fir" d="M0 0l-3 9 2-1-4 8 3-1-5 9 6-2v5h2v-5l6 2-5-9 3 1-4-8 2 1Z"/>
</defs>
<circle cx="94" cy="27" r="14" fill="#fffae9"/>
<path d="M0 35l32-9 18 5 28-19 28 24 46-22 28 10v44H0Z" fill="#b4b7b4" opacity=".7"/>
<use href="#ridge" fill="#899399"/><use href="#ridge" fill="url(#striations)" opacity=".7"/>
<path d="M125 11l-19 20 14-8-2 9 8-11 4 4-1-5 8 5ZM74 22L57 38l15-9-3 7 8-9 5 2Z" fill="#f4f3ea"/>
<path d="M12 44l46-4 23-3 43 4-59 3 27 2 32-1 56-5v25H0Z" fill="#f3f0e8" opacity=".8"/>
<path d="M0 54l52-9 15 6 19-2 15 4 38-17 14 4 28-11v35H0Z" fill="#69787b"/>
<path d="M0 52l75 3 75-8-43 8 73-1v29H0Z" fill="#e2e2dc"/>
<path d="M12 68h67m6 0h21m-46 4h78m-42-9h72m-58-4h58m-91 18h58" stroke="#848d8a" stroke-width=".8"/>
<g fill="#354448"><path d="M0 53l54 7 36 4-27 2-63-2zM96 81l19-5 21-8 11-2-12-3 21-6 25-10v36H96Z"/>
  ${[16,28,20,32,23,28,39,24,46].map((h,i)=>`<use href="#fir" transform="translate(${133+i*6} ${66-i*1.55-h}) scale(${h/26})"/>`).join('')}
</g>
<path d="M52 16q4-2 7 1 2-5 6-5m-24 10q4-1 6 2 2-4 6-4" stroke="#40484b" fill="none"/>`)
    const nightPlate = plate(`
<g transform="translate(-112 0) scale(.95)"><g fill="none" stroke="#f2cf91" stroke-width=".65" opacity=".38"><path d="M54 110Q183 -32 316 16M119 -5Q238 98 310 53" stroke-dasharray="2 4"/><path d="M106 24L139 35 166 15 188 23M138 65L161 52 174 61 194 58 203 76"/></g>
<g fill="#ffdc99"><circle cx="106" cy="24" r="1.2"/><circle cx="139" cy="35" r="1.2"/><circle cx="166" cy="15" r="1.2"/><circle cx="188" cy="23" r="1.2"/><circle cx="138" cy="65" r="1.2"/><circle cx="161" cy="52" r="1.2"/><circle cx="174" cy="61" r="1.2"/><circle cx="194" cy="58" r="1.2"/><circle cx="203" cy="76" r="1.2"/><path d="M139 30l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
  ${Array.from({ length: 62 }, (_, i) => `<circle cx="${92 + i * 37 % 204}" cy="${(i * 53 + i * i) % 89}" r="${i % 3 ? .55 : .88}" opacity=".62"/>`).join('')}
</g></g>
    `)

    // Shared palette and surfaces; native editor, code and terminal fonts remain under host control.
    const STYLES = `
html body {
  --qsc-serif: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif;
  --dsw-font-family: var(--qsc-serif) !important;
  font-family: var(--qsc-serif) !important;
  font-variant-numeric: lining-nums;
  --dsw-radius-xs: 3px; --dsw-radius-sm: 4px; --dsw-radius-md: 5px;
  --dsw-radius-lg: 6px; --dsw-radius-xl: 7px; --dsw-radius-panel: 6px;
}
body [data-row-key], body .qsc-drawer-tree { font-weight: 500; }
body [data-row-key] [class$="_time"] { font-variant-numeric: tabular-nums lining-nums; }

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
  --qsc-pointer-core: rgb(203 184 217 / 95%);
  --qsc-pointer-mid: rgb(179 155 189 / 46%);
  --qsc-grid-line: rgb(112 98 120 / 10%);
  --qsc-grid-lit: rgb(190 170 202 / 10%);
}

/* Light schemes share the same white / pale-grey canvas. Accent colors are
   darker than their dark-scheme counterparts to remain legible on white. */
body:not([data-ds-dark-theme]) {
  background-color: var(--dsw-alias-bg-base);
  --qsc-accent-strong: #3d8050;
  --qsc-accent: #3d8050;
  --qsc-selection: rgb(77 156 97 / 22%);
  --qsc-elevation: rgb(98 125 106 / 14%);
  --qsc-pointer-core: rgb(63 133 82 / 88%);
  --qsc-pointer-mid: rgb(77 156 97 / 38%);
  /* Thin paper ruling stays behind the text; the pointer reveals a second ink. */
  --qsc-grid-line: rgb(146 166 152 / 14%);
  --qsc-grid-lit: rgb(96 132 106 / 14%);
  --dsw-elevation-stroke-color: var(--qsc-elevation);
  --dsw-focus-ring-color: var(--qsc-accent, #3d8050);
}

html[data-retro-accent='violet'] body:not([data-ds-dark-theme]) {
  --qsc-accent-strong: #715173;
  --qsc-accent: #715173;
  --qsc-selection: rgb(150 120 159 / 22%);
  --qsc-elevation: rgb(113 81 115 / 12%);
  --qsc-pointer-core: rgb(113 81 115 / 88%);
  --qsc-pointer-mid: rgb(150 120 159 / 38%);
  --qsc-grid-line: rgb(148 138 152 / 14%);
  --qsc-grid-lit: rgb(120 104 128 / 14%);
}
/* A cooler ruling on the grey parchment. */
html[data-retro-scheme='mist'] body:not([data-ds-dark-theme]) {
  --qsc-grid-line: rgb(88 110 96 / 13%);
  --qsc-grid-lit: rgb(64 96 74 / 16%);
}

html[data-retro-scheme='mist'][data-retro-accent='violet'] body:not([data-ds-dark-theme]) {
  --qsc-grid-line: rgb(100 88 106 / 13%);
  --qsc-grid-lit: rgb(74 62 80 / 16%);
}

/* Two staggered grain pitches break up the horizontal brush marks.
   The broad reflection stays static behind the task text. */
html[data-retro-scheme='light'] body [data-testid='todo-panel'] {
  --qsc-metal-base: var(--dsw-alias-bg-base);
  --qsc-metal-grain: rgb(53 61 65 / 3%);
  --qsc-metal-glint: rgb(255 255 255 / 42%);
  --qsc-metal-shade: rgb(71 81 87 / 10%);
  --qsc-metal-shine: rgb(255 255 255 / 65%);
  --qsc-metal-edge: rgb(64 73 78 / 20%);
  --qsc-metal-shadow: rgb(32 39 43 / 10%);
}

html[data-retro-scheme='dark'] body [data-testid='todo-panel'] {
  --qsc-metal-base: var(--dsw-specific-input-major);
  --qsc-metal-grain: rgb(0 0 0 / 10%);
  --qsc-metal-glint: rgb(255 255 255 / 2%);
  --qsc-metal-shade: rgb(0 0 0 / 21%);
  --qsc-metal-shine: rgb(235 242 240 / 6%);
  --qsc-metal-edge: rgb(0 0 0 / 54%);
  --qsc-metal-shadow: rgb(0 0 0 / 26%);
}

html:is([data-retro-scheme='light'], [data-retro-scheme='dark']) body [data-testid='todo-panel'] {
  background:
    repeating-linear-gradient(0deg, var(--qsc-metal-grain) 0 1px, transparent 1px 4px, var(--qsc-metal-glint) 4px 5px, transparent 5px 9px),
    repeating-linear-gradient(0deg, transparent 0 2px, var(--qsc-metal-glint) 2px 3px, transparent 3px 7px),
    linear-gradient(108deg, var(--qsc-metal-shade), var(--qsc-metal-shine) 24%, var(--qsc-metal-shade) 57%, transparent 80%, var(--qsc-metal-shade)),
    var(--qsc-metal-base);
  box-shadow:
    inset 0 1px 0 var(--qsc-metal-shine),
    inset 0 -1px 0 var(--qsc-metal-shade),
    0 0 0 1px var(--qsc-metal-edge),
    0 4px 12px var(--qsc-metal-shadow);
  backdrop-filter: none;
}

/* Mist keeps its grey parchment rather than the metal finish. */
html[data-retro-scheme='mist'] body [data-testid='todo-panel'] {
  background:
    radial-gradient(ellipse 80% 60% at 18% 10%, rgb(245 243 237 / 55%), transparent 62%),
    radial-gradient(ellipse 72% 80% at 92% 96%, rgb(110 106 96 / 10%), transparent 68%),
    repeating-linear-gradient(0deg, rgb(70 68 62 / 2.5%) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, rgb(70 68 62 / 1.5%) 0 1px, transparent 1px 6px),
    linear-gradient(135deg, #e5e2da 0%, #dcd8cf 48%, #d2cec4 100%);
  border: 1px solid rgb(80 78 72 / 24%);
  box-shadow:
    inset 0 1px 0 rgb(248 246 240 / 65%),
    inset 0 0 28px rgb(84 78 68 / 9%),
    0 5px 16px rgb(48 46 42 / 13%);
  backdrop-filter: none;
}

body[data-ds-dark-theme] {
  background-color: var(--dsw-alias-bg-base);
  --qsc-accent-strong: #4d9c61;
  --qsc-accent: #6fbd86;
  --qsc-selection: rgb(77 156 97 / 34%);
  --qsc-elevation: rgb(126 156 137 / 18%);
  --qsc-pointer-core: rgb(143 211 164 / 95%);
  --qsc-pointer-mid: rgb(111 189 134 / 45%);
  /* Leave more negative space around dense transcripts. */
  --qsc-grid-line: rgb(98 124 106 / 9%);
  --qsc-grid-lit: rgb(150 186 162 / 10%);
  --dsw-elevation-stroke-color: var(--qsc-elevation);
  --dsw-focus-ring-color: var(--qsc-accent, #6fbd86);
}

/* The cover only paints the stock empty-session headline, never a workflow takeover. */
body {
  --qsc-hairline: color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent);
  --qsc-sheet: color-mix(in srgb, var(--dsw-specific-input-major, var(--dsw-alias-bg-base)) 88%, #f6e6c1);
  --qsc-drawer: color-mix(in srgb, var(--dsw-alias-bg-base) 92%, #8d8060);
  --qsc-sheet-shadow: rgb(46 34 18 / 17%); --qsc-brass: #94642f;
  --qsc-keycap: linear-gradient(#fff1,transparent 67%,#190e0108),var(--qsc-sheet);
  --qsc-key-depth: inset 0 1px #fff3,0 2px 0 var(--qsc-hairline),0 3px 3px #12080521;
  --qsc-heading: '新会话'; --qsc-night: #102d30; --qsc-pine: #255651;
  --qsc-metal: linear-gradient(95deg,#95663c,#f7dca2 12%,#c29153 34%,#ffecb7 54%,#bd8341 76%,#eecd8d 92%,#936334);
}
html[data-retro-accent='violet'] body { --qsc-night: #251c39; --qsc-pine: #513b64; }
body[data-ds-dark-theme] {
  --qsc-sheet: var(--dsw-specific-input-major, var(--dsw-alias-bg-base)); --qsc-brass: #e0bd85;
  --qsc-drawer: color-mix(in srgb, var(--dsw-alias-bg-base) 93%, var(--qsc-pine));
  --qsc-sheet-shadow: rgb(0 0 0 / 40%);
}
body:lang(en) { --qsc-heading: 'New session'; }
body [data-conversation-content][data-content-phase='hero'] [data-conversation-scroll] { justify-content: safe center; }
body [data-content-phase='hero'] [data-composer-seat] { container: retro-draft / inline-size; padding-block: 32px; }
body [data-content-phase='hero'] [class*='_composerHero'] {
  position: relative; box-sizing: border-box; --qsc-inset: 20px;
  --dsh-composer-side-clearance: 0px; --dsh-composer-card-max-width: 100%;
  width: min(832px, calc(100% - 68px)); gap: 0; margin-inline: auto; padding: 0 8px 7px;
  border: 1px solid var(--qsc-hairline); border-radius: 7px;
  background: var(--qsc-sheet);
  box-shadow: inset 0 1px rgb(255 255 255 / 8%),
    0 8px 0 -4px var(--qsc-sheet), 0 8px 0 -3px var(--qsc-hairline),
    0 15px 0 -7px var(--qsc-sheet), 0 15px 0 -6px var(--qsc-hairline),
    0 25px 50px -14px var(--qsc-sheet-shadow), 0 3px 7px var(--qsc-sheet-shadow);
  transition: border-color 180ms ease;
}
body [data-content-phase='hero'] [class*='_composerHero']:focus-within { border-color: color-mix(in srgb, var(--qsc-brass) 68%, var(--qsc-hairline)); }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) {
  --qsc-landscape: ${observatory(false)};
  display: flex; position: relative; flex: none; box-sizing: border-box; height: auto; aspect-ratio: 800/192;
  align-self: stretch; justify-content: flex-start; margin: -1px -9px 0; padding: 0; overflow: hidden;
  background: var(--qsc-landscape) center / 100% 100% no-repeat var(--qsc-night);
  border-radius: 6px 6px 0 0; color: #ffefce; box-shadow: inset 0 3px 14px #09070144;
}
html[data-retro-accent='violet'] body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) { --qsc-landscape: ${observatory(true)}; }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge'])::before {
  content: ''; position: absolute; inset: 8px; pointer-events: none; border-radius: 5px 5px 0 0;
  border: 1px solid #f6d29385;
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge'])::after { content: ''; position: absolute; inset: auto 0 0; height: 2px; background: var(--qsc-metal); }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack'] {
  position: relative; display: flex; flex-direction: column; gap: 0; align-items: flex-start;
  width: auto; margin-left: 6%; text-shadow: 0 2px 6px #0005; pointer-events: none;
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::before {
  content: 'MOUNTAIN  OBSERVATORY'; white-space: pre; color: #f0ce94;
  font: 500 clamp(9px,1.15cqi,10px)/1.4 Georgia,serif; letter-spacing: .19em;
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline'] { display: block; font: inherit; color: inherit; }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline'] > * { position:absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline']::before {
  content: var(--qsc-heading); display: block; white-space: nowrap; margin: .14em 0 .22em;
  font: 500 clamp(22px,4.8cqi,41px)/1.22 var(--qsc-serif); letter-spacing: -.02em;
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']):lang(zh) [class*='_headline']::before { font-weight: 600; letter-spacing: .15em; font-size: clamp(25px,5.1cqi,46px); }
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::after {
  content: '✦'; color: #f1c885; width: clamp(96px,17cqi,148px); font: 16px/16px Georgia,serif; text-align: center;
  background: linear-gradient(to right,#e5be7999 42%,transparent 42% 58%,#e5be7999 58%) center / 100% 1px no-repeat;
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_body'] { position: absolute; height: 0; width: 0; }
@media (prefers-reduced-motion: no-preference) {
  @keyframes qsc-transit { 0% {opacity: 0; transform: translate(56px,-25px)} 28% {opacity: .94} 100% {opacity: 0; transform: translate(-64px,30px)} }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']):hover [class*='_body']::after {
    content: ''; position: absolute; left: min(39cqi,340px); top: 0; width: 80px; height: 1px;
    background: linear-gradient(90deg,#fff7ce,transparent); rotate: -25deg; opacity: 0; animation: qsc-transit 1.2s ease-out;
  }
}
body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:not(:has([class*='_previewBadge'])) { height: auto; padding-block: 16px; }
body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroWorkspaceRow'] {
  box-sizing: border-box; flex-wrap: wrap; min-height: 53px; gap: 4px;
  margin: 0 calc(var(--qsc-inset) - 8px); padding: 9px 0; border-bottom: 1px solid var(--qsc-hairline);
}
body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroWorkspaceRow'] > button { max-width: min(55%, 340px); padding-inline: 7px; background-color: color-mix(in srgb,var(--qsc-accent) 9%,transparent); }
body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroWorkspaceRow'] > button:is(:hover,[aria-expanded='true']) { background-color: var(--qsc-selection); }
body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroOptions'] { margin-left: auto; }
body [data-content-phase='hero'] [class*='_composerHero'] [data-composer-card] { background: transparent; box-shadow: none; padding-top: 15px; gap: 10px; }
body [data-content-phase='hero'] [class*='_composerHero'] [data-input-scroll] { min-height: clamp(54px, 10vh, 92px); font-size: max(15px, var(--dsh-content-font-size, 14px)); }
body [data-content-phase='hero'] [class*='_composerHero'] [data-composer-card] button[class*='_primary'] { border-radius: 50%; box-shadow: 0 2px 3px var(--qsc-sheet-shadow); }
@container retro-draft (max-width: 640px) {
  body [data-content-phase='hero'] [class*='_composerHero'] { width: calc(100% - 32px); --qsc-inset: 13px; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) { aspect-ratio: 4 / 1; }
  body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroWorkspaceRow'] { min-height: 46px; padding-block: 6px; }
}
@container retro-draft (max-width: 500px) {
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) { aspect-ratio: 3.55 / 1; background-size: 114% 100%; background-position: 78% center; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::before { font-size: 8px; letter-spacing: .09em; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::after { display: none; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline']::before { margin-bottom: 0; }
}
@container retro-draft (max-width: 376px) {
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::before { display:none; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) { min-height: 65px; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline']::before { font-size: 18px; }
}
@media (max-height: 530px) {
  body [data-content-phase='hero'] [data-composer-seat] { padding-block: 12px 20px; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) { max-height: 92px;
    background-image: linear-gradient(90deg,var(--qsc-night),transparent 35%),var(--qsc-landscape);
    background-size: min(100%,383.33px) 100%, auto 100%; background-position: right; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) > [class*='_stack']::after { display:none; }
  body [data-content-phase='hero'] [class*='_composerHero'] > :first-child:has([class*='_previewBadge']) [class*='_headline']::before { font-size: 25px !important; }
  body [data-content-phase='hero'] [class*='_composerHero'] [data-input-scroll] { min-height: 36px; }
  body [data-content-phase='hero'] [class*='_composerHero'] [class*='_heroWorkspaceRow'] { min-height: 40px; padding-block: 4px; }
}

/* Graph paper is shared by the blank draft and the active transcript.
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
/* The pointer highlight lives on the canvas element, but its coordinates are
   registered as NON-INHERITING. That registration is the whole performance fix:
   an ordinary custom property inherits, so writing it on the conversation
   container invalidated style for every descendant — the entire transcript, with
   its code blocks and tool cards — on each pointermove. With inherits set to false, the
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

body [data-conversation-content]:is([data-content-phase='active'], [data-content-phase='hero']) {
  position: relative;
  background-image:
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 24px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 24px);
  background-size: 100% 100%, 24px 24px, 24px 24px;
  background-repeat: no-repeat, repeat, repeat;
  /* Keep the bottom of the composer and the transcript on the same ruling. */
  background-position: 0 100%, 0 100%, 0 100%;
}

body [data-conversation-content]:is([data-content-phase='active'], [data-content-phase='hero'])[data-qsc-grid-hover='true'] {
  background-image:
    /* 1. top/bottom falloff */
    linear-gradient(180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 0%,
      transparent 16%, transparent 84%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent) 100%),
    /* 2. resting lattice, above the pointer mask */
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 24px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 24px),
    /* 3. pointer mask: clear inside the circle, canvas outside it */
    radial-gradient(circle 150px at var(--qsc-grid-x, 50%) var(--qsc-grid-y, 40%),
      transparent 0%, transparent 26%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent) 52%,
      color-mix(in srgb, var(--dsw-alias-bg-base) 88%, transparent) 74%,
      var(--dsw-alias-bg-base) 92%),
    /* 4. brighter lattice, visible only through the clear centre above */
    linear-gradient(to right, var(--qsc-grid-lit) 0 1px, transparent 1px 24px),
    linear-gradient(to bottom, var(--qsc-grid-lit) 0 1px, transparent 1px 24px);
  background-size: 100% 100%, 24px 24px, 24px 24px, 100% 100%, 24px 24px, 24px 24px;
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
    linear-gradient(to right, var(--qsc-grid-line) 0 1px, transparent 1px 24px),
    linear-gradient(to bottom, var(--qsc-grid-line) 0 1px, transparent 1px 24px),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px,
      var(--dsw-alias-bg-base) 36px
    );
  background-size: 100% 100%, 24px 24px, 24px 24px, 100% 100%;
  background-position: 0 100%, 0 100%, 0 100%, 0 0;
  background-repeat: no-repeat, repeat, repeat, no-repeat;
}

html[data-qsc-canvas='solid'] body [data-conversation-content]:is([data-content-phase='active'], [data-content-phase='hero']) {
  background: var(--dsw-alias-bg-base);
}
html[data-qsc-canvas='solid'] body [data-conversation-content][data-content-phase='active'] [data-composer-seat] {
  background-image: linear-gradient(180deg,transparent,var(--dsw-alias-bg-base) 36px);
  background-size: 100% 100%; background-position: 0 0; background-repeat: no-repeat;
}

/* A small brass north star on the docked card. Keep the host's overlay,
   toolbar, focus ring and all text/attachment geometry intact. */
body [data-content-phase='active'] [data-composer-seat] [data-composer-card] {
  background: linear-gradient(115deg,#fff1,transparent 30%),var(--qsc-sheet);
  outline: 1px solid var(--qsc-hairline); border-radius: 6px;
  box-shadow: inset 0 1px #ffffff14,0 4px 13px color-mix(in srgb,var(--qsc-sheet-shadow) 65%,transparent);
}
body [data-content-phase='active'] [data-composer-seat] [data-composer-card]:focus-within {
  outline-color: color-mix(in srgb,var(--qsc-brass) 68%,var(--qsc-hairline));
}
body [data-content-phase='active'] [data-composer-seat] [data-composer-card]::before {
  content: ''; position: absolute; pointer-events: none;
  inset: -6px 0 auto; width: min(162px, 90%); height: 13px; margin-inline: auto;
  background: linear-gradient(90deg, transparent, var(--qsc-brass) 40% 60%, transparent);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 224 13'%3E%3Cpath d='M0 6h94v1H0zM130 6h94v1h-94zM112 0Q113 5.5 118.5 6.5Q113 7.5 112 13Q111 7.5 105.5 6.5Q111 5.5 112 0Z'/%3E%3Ccircle cx='99.5' cy='6.5' r='1.25'/%3E%3Ccircle cx='124.5' cy='6.5' r='1.25'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
  opacity: .62;
}
body [data-content-phase='active'] [data-composer-seat] [data-composer-card]:focus-within::before {
  opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
  body [data-content-phase='active'] [data-composer-seat] [data-composer-card]::before { transition: opacity 180ms ease; }
}

/* Neutral right surfaces leave the grid to the conversation. */
body [data-files-page], body [data-sidebar-right-tab]:has([data-rw-explorer-toolbar]),
body [data-sidebar-right-tab]:has([data-sidebar-terminal]) { background-color: var(--qsc-drawer); }
body [data-files-page] [data-files-navigator]:not([data-files-navigator-mode]) { background-color: transparent; }

body ::selection { background: var(--qsc-selection); }

body [data-message-bubble] {
  border-radius: var(--dsw-radius-md);
  box-shadow: inset 0 0 0 1px color-mix(in srgb,var(--qsc-accent) 18%,transparent);
}

/* Give small serif titles and timestamps a little more space than the original tree. */
[data-row-key^='session:'] > [class*='title'] {
  font-size: 13.5px;
  line-height: 19px;
}

[data-row-key^='session:'] [class*='meta'] {
  font-size: 11px;
  line-height: 18px;
}

[data-row-key^='session:'] [class*='time'] {
  font-size: 10.5px;
  line-height: 15px;
}

/* Keep the native spinner and action states separate from the remote marker. */
[data-row-key^='workspace:'] { font-weight: 600; }
[data-row-key^='workspace:'] [class$='_folder'] { color: var(--qsc-accent); }
[data-row-key^='workspace:'] [class$='_projectText'] { display: flex; flex-flow: row; align-items: center; min-width: 0; gap: 5px; }
[data-row-key^='workspace:'] [class$='_projectText']::after {
  content: var(--qsc-remote); flex: none; padding: 0 4px; font: 600 10px/15px var(--dsw-font-family); letter-spacing: .06em;
  border: 1px solid color-mix(in srgb,var(--qsc-brass) 45%,transparent); color: var(--qsc-brass); border-radius: 3px;
}
[data-row-key^='session:'] { color: var(--dsw-alias-label-secondary); }
[data-row-key^='session:'][class$='_selected'], [data-row-key^='session:'][class*='_selected '] {
  color: var(--dsw-alias-label-primary); box-shadow: inset 2px 0 var(--qsc-brass);
  background: color-mix(in srgb,var(--qsc-accent) 13%,transparent) !important;
}
[data-row-key^='session:'] [data-state='done']::after { color: var(--qsc-accent); transform: rotate(45deg); border-radius: 1px; }
[data-row-key^='session:'] [data-state='ongoing'] { color: var(--qsc-accent); }
[data-row-key^='session:'] [data-dsh-remote-mark] > span[aria-hidden='true'] {
  width: 10px !important; height: 10px !important; border-radius: 0 !important; box-shadow: none !important;
  background: var(--qsc-brass) !important; clip-path: polygon(14% 0,100% 0,100% 86%,83% 86%,83% 30%,12% 100%,0 88%,70% 17%,14% 17%);
}
@media (prefers-reduced-motion: no-preference) {
  [data-row-key], .qsc-scope-button, .qsc-accent-button, button[class$='_newSession'] { transition: background-color .15s, color .15s, filter .15s, box-shadow .15s; }
  [data-dsh-remote-mark] > span { transition: transform .17s; }
  [data-row-key]:hover [data-dsh-remote-mark] > span { transform: translate(1px,-1px); }
}

/* Both rows use the same gutters. Keep the native toggle outside the brand action. */
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) { --qsc-left-inset: 3px; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] {
  height: 44px !important; margin: 5px var(--qsc-left-inset) 0 !important; padding: 0 3px !important;
  color: var(--dsw-alias-label-primary);
}
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] > :has(> [class*='_brandIdentity']) { container: retro-badge / inline-size; height: 100%; padding: 0 !important; color: inherit; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] > :has(> [class*='_brandIdentity']):focus-visible { outline: 2px solid #fff2a8; outline-offset: -5px; }
html:not([data-windows-titlebar]) div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] [data-sidebar-toggle] { color: var(--dsw-alias-label-primary); }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] [class*='_brandIdentity'] { width: 100%; height: auto; gap: 6px; transform: none !important; justify-content: flex-start; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] [class*='_brandIdentity']::before {
  content: ''; flex: none; width: 26px; aspect-ratio: 1; margin-right: 3px;
  background: url("data:image/svg+xml,${compassRose}") center / contain no-repeat; filter: drop-shadow(0 1px 1px #11080044); transition: transform 320ms ease;
}
@media (hover:hover) and (prefers-reduced-motion:no-preference) {
  div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] button:hover [class*='_brandIdentity']::before { transform: rotate(22.5deg); }
}
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] [class*='_brandName'] { min-width: 0; max-width: 156px; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_logoRow'] [class*='_brandName'] svg { max-width: 100%; height: auto; }
@container retro-badge (width < 198px) {
  [class*='_logoRow'] [class*='_brandMark'] { display: none; }
}
@container retro-badge (width < 142px) {
  [class*='_logoRow'] [class*='_brandIdentity']::before { display: none; }
}
@container retro-badge (width < 104px) {
  [class*='_logoRow'] [class*='_brandName'] { display: none; }
  [class*='_logoRow'] [class*='_brandMark'] { display: inline-flex; }
}

/* The native button keeps its shortcut, accessible label and focus handling. */
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] { margin: 5px var(--qsc-left-inset) 3px !important; flex-wrap: wrap !important; row-gap: 8px !important; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] > [data-slot='sidebar.session.action'] { display: contents !important; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] button[class*='_newSession'] {
  height: 36px; padding: 4px 9px; justify-content: center; border: 1px solid #be995e99;
  color: #ffedcc; font: 600 14px/20px var(--qsc-serif); letter-spacing: .08em;
  background: linear-gradient(115deg,var(--qsc-pine),var(--qsc-night)) !important;
  box-shadow: inset 0 1px #fff2,0 2px 3px #160c021a;
}
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] button[class*='_newSession']:hover { filter: brightness(1.16); border-color: #d9b579; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] button[class*='_newSession']:active { box-shadow: inset 0 2px 5px #0004; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] span[class*='_newSessionContent'] { justify-content: center; gap: 9px; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] span[class*='_newSessionContent'] > svg { color: #ffd99a; }
div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] span[class*='_newSessionShortcut'] { font-size: 11px; color: #ffe6b7; }
@container (max-width: 166px) {
  div[class*='_root']:has(> div [data-sidebar-toggle]):not([class*='_collapsed']) > [class*='_newSessionRow'] span[class*='_newSessionShortcut'] { display: none; }
}

.qsc-scope-row {
  box-sizing: border-box; flex: 0 0 100%; min-width: 0; display: flex; align-items: center; justify-content: space-between;
  padding: 0 0 6px; border-bottom: 1px solid var(--qsc-hairline);
  container: retro-switches / inline-size;
}
.qsc-scope-group, .qsc-accent-group { display: flex; gap: 3px; align-items: center; }
.qsc-tool-divider { flex: 1; }
.qsc-scope-button, .qsc-accent-button {
  display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
  margin: 0; padding: 0; height: 27px; width: 28px; border: 1px solid transparent; border-radius: 5px;
  color: var(--dsw-alias-label-secondary); background: transparent; cursor: pointer;
}
.qsc-scope-button:hover, .qsc-accent-button:hover { background: var(--qsc-hairline); color: var(--dsw-alias-label-primary); }
.qsc-scope-button { width: auto; padding: 0 4px; gap: 5px; font: 600 11px/1 var(--dsw-font-family); }
@container retro-switches (max-width: 195px) { .qsc-scope-button span { display: none; } .qsc-scope-button { width: 27px; padding: 0; } }
.qsc-scope-button[data-active='true'] {
  color: var(--qsc-brass); background: color-mix(in srgb,var(--qsc-brass) 11%,transparent); border-color: color-mix(in srgb,var(--qsc-brass) 36%,transparent);
}
.qsc-scope-button:focus-visible, .qsc-accent-button:focus-visible { outline: 2px solid var(--qsc-brass); outline-offset: -2px; }
.qsc-light-button[data-mode='glow'] { color: var(--qsc-accent-strong,var(--qsc-brass)); }
.qsc-accent-swatch { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--qsc-hairline); }
.qsc-accent-swatch[data-accent='sage'] { background: #6fbd86; }
.qsc-accent-swatch[data-accent='violet'] { background: #b39bbd; }
@container retro-switches (max-width: 162px) {
  .qsc-scope-button, .qsc-accent-button { width: min(26px,18cqw); }
  .qsc-tool-divider { margin: 0 2px; }
}

/* The instrument cluster and the native keys share a frame. The drawer
   always takes the remaining space, even with extra pinned providers. */
body [data-sidebar-right-guide]:has(.qsc-file-key) {
  --qsc-key: color-mix(in srgb, var(--qsc-accent) 15%, var(--qsc-drawer));
  display: grid; grid-template-columns: repeat(var(--qsc-cols, 3), minmax(0, 1fr));
  grid-template-rows: auto repeat(var(--qsc-rows, 2), 50px) minmax(150px, 1fr);
  gap: 8px !important; align-items: stretch; align-content: start; min-height: 0; min-width: 0;
  padding: 12px; container: retro-tools / inline-size; background: var(--qsc-drawer);
}
body .qsc-station {
  box-sizing: border-box; grid-area: 1 / 1 / 2 / -1; position: relative; display: flex; align-items: center;
  overflow: hidden; height: 82px; padding: 0 13px 0 17px; border-radius: 6px; color: #ffedcb;
  border: 1px solid #26161180; outline: 1px solid #eac48b55; outline-offset: -5px;
  --plate: ${nightPlate}; --sky: var(--qsc-night); --haze: var(--qsc-pine);
  background: radial-gradient(ellipse at 85% 100%,var(--haze),transparent 83%),var(--sky);
  box-shadow: inset 0 2px 6px #0003,0 1px 1px #fff2;
  isolation: isolate;
}
body .qsc-station::before {
  content: ""; pointer-events: none; position: absolute; inset: 0 0 0 auto; width: min(62%,178px); z-index: -1;
  background: var(--plate) right center / auto 100% no-repeat; mask-image: linear-gradient(90deg,transparent,#000 32%);
}
html[data-retro-scheme='light'] .qsc-station {
  --plate: ${dawnPlate}; --sky: #fff9eb; --haze: #f5d595; color: #5c371d;
  border-color: #c69657; outline-color: #b478324d; box-shadow: inset 0 1px #fff,0 2px 3px #40210014;
}
html[data-retro-scheme='mist'] .qsc-station {
  --plate: ${mistPlate}; --sky: #efeee8; --haze: #bac0c1; color: #26373a;
  border-color: #808683; outline-color: #53615e55; box-shadow: inset 0 1px #fff,0 2px 3px #302f2814;
}
html:not([data-retro-scheme='dark']) .qsc-moon { display: none; }
body .qsc-almanac { display: grid; gap: 5px; min-width: 0; }
body .qsc-almanac span { font: 500 12px/16px var(--qsc-serif); letter-spacing: .035em; opacity: .93; white-space: nowrap; }
body .qsc-station time { font: 32px/1 var(--qsc-serif); font-variant-numeric: lining-nums tabular-nums; letter-spacing: .025em; }
@media (prefers-reduced-motion: no-preference) {
  body .qsc-station::before { transition: transform .5s ease-out; transform-origin: 75% 50%; }
  html:not([data-retro-scheme='dark']) .qsc-station:hover::before { transform: scale(1.055); }
}
body .qsc-moon { margin-left: auto; width: 86px; flex: none; color: #edc98d; cursor: help; }
body .qsc-moon svg { display: block; width: 100%; filter: drop-shadow(0 0 8px #ffe5af30); }
@media (prefers-reduced-motion: no-preference) {
  body .qsc-moon svg { transition: transform .4s, filter .4s; }
  body .qsc-moon:hover svg { transform: scale(1.08); filter: drop-shadow(0 0 9px #ffdd925c); }
}
@container retro-tools (max-width: 224px) { body .qsc-moon { width: 64px; } body .qsc-station time { font-size: 26px; } }
@container retro-tools (max-width: 184px) { body .qsc-moon { display: none; } body .qsc-station { height: 68px; padding-inline: 12px; } }
@media (max-height: 580px) {
  body .qsc-station { height: 44px; } body .qsc-station .qsc-almanac span { display: none; }
  body .qsc-station time { font-size: 22px; } body .qsc-moon { width: 44px; }
}
@container retro-tools (max-width: 224px) { body .qsc-station::before { width: 54%; } }
@container retro-tools (max-width: 184px) { body .qsc-station::before { opacity: .55; width: 44%; } }

body [data-sidebar-right-guide]:has(.qsc-file-key)::after,
body [data-sidebar-right-guide]:has(.qsc-file-key) > [class*='_hero'],
body [data-sidebar-right-guide] > [class*='_entryCell']:has([data-sidebar-right-guide-entry='dsh-remote/explorer']) { display: none; }
body [data-sidebar-right-guide] > [class*='_entryCell']:has(.qsc-file-key) { display: contents; }
body [data-sidebar-right-guide]:has(.qsc-file-key) > :is([class*='_entryCell'],[class*='_moreAnchor']) { width: 100%; min-width: 0; }
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor'] button[aria-haspopup='menu']) {
  position: relative; box-sizing: border-box; display: flex; flex-flow: column; justify-content: center; align-items: center;
  width: 100%; min-width: 0; max-width: 100%; height: 48px; min-height: 0; padding: 4px 2px; gap: 4px;
  color: var(--dsw-alias-label-secondary); background: var(--qsc-keycap);
  border: 1px solid var(--qsc-hairline); border-radius: 4px;
  box-shadow: var(--qsc-key-depth);
  font: 12px/15px var(--dsw-font-family); cursor: pointer; text-align: center;
  transition: background-color 110ms, box-shadow 110ms;
}
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor'] button):hover { color: var(--qsc-brass); background: var(--qsc-key); border-color: var(--qsc-brass); }
body [data-sidebar-right-guide]:has(.qsc-file-key) :is(.qsc-file-key, [data-sidebar-right-guide-entry]:active, [class*='_moreAnchor'] button[aria-expanded='true']) {
  color: #ffe8b7; background: linear-gradient(155deg,var(--qsc-pine),var(--qsc-night)); border-color: #956c3b;
  box-shadow: inset 0 1px #ffdf9340,0 2px 0 #815f35,0 3px 4px #12080533;
}
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor'] button) > :is([class*='_entryIcon'], [class*='_icon']) {
  width: 17px; height: 17px; color: inherit;
}
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor']) > :is([class*='_entryIcon'], [class*='_icon']) svg,
body [data-sidebar-right-guide]:has(.qsc-file-key) [class*='_moreAnchor'] [class*='_entryIcon'] svg { width: 17px; height: 17px; filter: grayscale(1); }
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor'] button) > :is([class*='_entryText'], [class*='_text']) {
  flex: none; align-items: center; max-width: 100%; height: 15px; gap: 0;
}
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([class*='_entryTitle'], [data-sidebar-right-guide-entry='terminal'] [class$='_title']) {
  max-width: 100%; font: 12px/15px var(--dsw-font-family); color: inherit;
}
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor']) :is([class*='_entryDescription'], [class*='_description'], [class*='_shortcut'], kbd),
body [data-sidebar-right-guide]:has(.qsc-file-key) button[data-sidebar-right-guide-entry] > :nth-child(n+3) { display: none; }
body [data-sidebar-right-guide] [data-sidebar-right-guide-entry='terminal'] [class*='_titleRow'] { gap: 0; height: 15px; max-width: 100%; }
body [data-sidebar-right-guide] [data-sidebar-right-guide-entry='terminal'] [class*='_trigger'] { width: 14px; height: 16px; min-width: 0; padding: 0; }
body [data-sidebar-right-guide] [data-sidebar-right-guide-entry='terminal'] [class*='_main'] { background: transparent; }
body:lang(zh) [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry='terminal'] [class$='_title'], [class*='_moreAnchor'] [class*='_entryTitle']) { font-size: 0; }
body:lang(zh) [data-sidebar-right-guide]:has(.qsc-file-key) [data-sidebar-right-guide-entry='terminal'] [class$='_title']::after { content: '终端'; font-size: 12px; }
body:lang(zh) [data-sidebar-right-guide]:has(.qsc-file-key) [class*='_moreAnchor'] [class*='_entryTitle']::after { content: '更多'; font-size: 12px; }
body [data-sidebar-right-guide]:has(.qsc-file-key) :is([data-sidebar-right-guide-entry], [class*='_moreAnchor'] button[aria-haspopup='menu']):active { translate: 0 2px; box-shadow: inset 0 2px 4px #0003; }
body .qsc-drawer {
  grid-area: -2 / 1 / -1 / -1; display: flex; flex-direction: column; min-height: 0; min-width: 0;
  margin-top: 4px; background: var(--qsc-sheet); border: 1px solid var(--qsc-hairline); border-radius: 5px;
  box-shadow: 0 2px 5px color-mix(in srgb,var(--qsc-sheet-shadow) 45%,transparent);
}
body .qsc-drawer-heading, body .qsc-drawer-foot { display: flex; align-items: center; gap: 8px; flex: none; padding: 0 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
body .qsc-drawer-heading { height: 36px; background: color-mix(in srgb,var(--qsc-brass) 6%,transparent); border-radius: 4px 4px 0 0; border-bottom: 1px solid var(--qsc-hairline); }
body .qsc-drawer-heading::before { content: ''; width: 15px; height: 12px; background: var(--qsc-metal); clip-path: polygon(0 0,40% 0,55% 21%,100% 21%,100% 100%,0 100%); flex: none; }
body .qsc-drawer-heading strong, body .qsc-drawer-foot span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
body .qsc-drawer-heading strong { font-size: 14px; color: var(--dsw-alias-label-primary); }

body .qsc-drawer-heading button, body .qsc-open-files { display: inline-flex; align-items: center; justify-content: center; gap: 6px; background: transparent; border: 0; color: inherit; padding: 5px; cursor: pointer; border-radius: 4px; }
body .qsc-drawer-heading button { margin-left: auto; }
body .qsc-drawer-heading button:hover, body .qsc-open-files:hover { background: var(--qsc-key); color: var(--qsc-accent); }
body .qsc-drawer-tree { display: flex; position: relative; min-height: 0; min-width: 0; overflow: auto; flex: 1 1 auto; margin: 3px 2px; }
body .qsc-drawer-tree [data-files-navigator] { width: 100%; border: none; background: transparent; }
body .qsc-drawer-tree :is(.qsc-empty, .qsc-open-files) { margin: auto; color: var(--dsw-alias-label-secondary); font-size: 13px; }
body .qsc-drawer-foot { border-top: 1px solid var(--qsc-hairline); height: 35px; white-space: nowrap; }
body .qsc-drawer-foot svg { flex: none; color: var(--qsc-accent); }
body .qsc-drawer-foot span { margin-left: auto; direction: rtl; unicode-bidi: plaintext; font: 11px/16px var(--ds-font-family-code, monospace); }
body :is(.qsc-drawer, [data-files-page]) [data-files-entry] > div:has(> button[aria-current='true']) {
  background: color-mix(in srgb, var(--qsc-accent) 13%, transparent); box-shadow: inset 2px 0 var(--qsc-accent); border-radius: 4px;
}
@container retro-tools (max-width: 214px) {
  body [data-sidebar-right-guide]:has(.qsc-file-key) .qsc-file-key[data-sidebar-right-guide-entry] { line-height: 0; gap: 0; }
  body [data-sidebar-right-guide]:has(.qsc-file-key) button [class*='_entryText'] { display: none; }
  body [data-sidebar-right-guide] .qsc-file-key, body [data-sidebar-right-guide] [class*='_entryTitle'] { font-size: 0 !important; }
  body [data-sidebar-right-guide] [class*='_entryTitle']::after { display: none; }
  body [data-sidebar-right-guide] [data-sidebar-right-guide-entry='terminal'] [class$='_title'] { display: none; }
}

/* Navigation lives on ONE compact floating instrument rail beside the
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
  --qsc-edge-shadow: rgb(0 0 0 / 20%);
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
  border: 1px solid #d4b77d69; border-radius: 6px;
  background: linear-gradient(100deg,#ffffff0c,transparent 34%,#09061733),linear-gradient(180deg,var(--qsc-pine),var(--qsc-night) 70%);
  box-shadow: 0 4px 12px var(--qsc-sheet-shadow);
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
  border-radius: 6px;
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
  border-radius: 6px;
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
  width: 18px;
  height: 1px;
  transform: translateX(-50%);
  background: #efcc8b55;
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

div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button[class*='_trigger']:hover { background: #ffdc8d1c !important; }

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


.qsc-rail-action:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.qsc-rail-action svg {
  width: 16px;
  height: 16px;
}

/* One continuous surface, with a locator only on the current panel. */
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelEntry'] { background: transparent; }
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow'],
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button.qsc-rail-action { color: #e3e6db !important; background: transparent !important; box-shadow: none; }
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow']:hover,
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button.qsc-rail-action:hover { color: #fff5d7 !important; background: #ffffff10 !important; }
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow']:is([aria-current='page'],[aria-expanded='true']) { color: #ffd48c !important; background: linear-gradient(#efc17c 0 0) left center / 2px 14px no-repeat !important; }
div[class*='_root']:has(> div [data-sidebar-toggle]) nav[class*='_panelList'] [class*='_panelRow']:focus-visible,
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button.qsc-rail-action:focus-visible,
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button[class*='_trigger']:focus-visible { outline: 2px solid #ffdf97; outline-offset: -1px; }
div[class*='_root']:has(> div [data-sidebar-toggle]) > div[class*='_footArea'] button[class*='_trigger'] [class*='avatar'] { box-shadow: 0 0 0 1px #d8af76aa !important; }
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

        ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({
          name: 'sidebar.right.tab.guide.entry',
          key: '@deepseek-ai/dsh-client-ui-sidebar-files',
          locale: LOCALE_NS,
        }, DeskFiles))

        // The instrument rail is a pseudo-element, so it cannot own pointer events.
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

        // One graph-paper surface at a time, including the empty draft.
        //
        // Two things keep this cheap. The coordinates are non-inheriting
        // registered properties, so a move invalidates style for the element
        // that paints them and nothing below it. And geometry is measured on
        // claim, scroll, resize and size change rather than per event:
        // getBoundingClientRect forces a synchronous layout, and a streaming
        // conversation dirties layout constantly, so reading it on every
        // pointermove was forcing a full relayout several times per frame.
        ctx.effect(() => {
          const canvasSelector = "[data-conversation-content]:is([data-content-phase='active'],[data-content-phase='hero'])"
          let activeCanvas
          let canvasRect
          const clearCanvas = () => {
            if (!activeCanvas) return
            activeCanvas.removeAttribute('data-qsc-grid-hover')
            activeCanvas.style.removeProperty('--qsc-grid-x')
            activeCanvas.style.removeProperty('--qsc-grid-y')
            activeCanvas = undefined
            canvasRect = undefined
          }
          const clear = clearCanvas
          const measure = () => {
            if (activeCanvas) canvasRect = activeCanvas.getBoundingClientRect()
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

            if (gridLightStore.getSnapshot() !== 'glow') { clear(); return }
            const canvas = target.closest(canvasSelector)
            if (!canvas) { clear(); return }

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
          const syncCanvas = () => {
            const mode = gridLightStore.getSnapshot()
            document.documentElement.setAttribute('data-qsc-canvas', mode)
            if (mode !== 'glow') clearCanvas()
          }
          syncCanvas()
          const disposeLight = gridLightStore.subscribe(syncCanvas)
          return () => {
            document.removeEventListener('pointerover', updatePointer)
            document.removeEventListener('pointermove', updatePointer)
            document.documentElement.removeEventListener('pointerleave', clear)
            window.removeEventListener('blur', clear)
            window.removeEventListener('scroll', measure, true)
            window.removeEventListener('resize', measure)
            disposeLight()
            document.documentElement.removeAttribute('data-qsc-canvas')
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


