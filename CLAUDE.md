# CLAUDE.md

Guidance for AI assistants working in this repository.

## Repository overview

This is a **single-page, single-file** Chinese-language educational website about coffee machines (咖啡机百科 — "Coffee Machine Encyclopedia"). The entire site is one static HTML file with inline CSS and JavaScript — no build step, no package manager, no server.

```
erdan/
└── index.html   # The entire site (~2470 lines): HTML + <style> + <script>
```

There is no `package.json`, no bundler, no framework, no test suite, and no server-side code. External dependencies are loaded from public CDNs at runtime:

- Google Fonts: `Noto Sans SC` (body, Chinese) and `Playfair Display` (headings)
- Font Awesome 6.4.0 (icons) from `cdnjs.cloudflare.com`

## How to run and preview

Open `index.html` directly in a browser, or serve it statically:

```bash
python3 -m http.server 8000
# then open http://localhost:8000/
```

Network access is required in the browser to load Google Fonts and Font Awesome CDN. If the CDNs are unreachable, the site still functions but icons render as empty boxes and headings fall back to a system serif.

## File structure inside `index.html`

The file is laid out top-to-bottom as three logical parts:

| Range        | Contents                                                                 |
| ------------ | ------------------------------------------------------------------------ |
| L1–L10       | `<!DOCTYPE>`, `<head>`, font/icon CDN links                              |
| L11–L1258    | Inline `<style>` — all CSS (design tokens, sections, animations, responsive) |
| L1260–L2374  | `<body>` — semantic sections (see below), footer, scroll-to-top          |
| L2376–L2470  | Inline `<script>` — mobile menu, IntersectionObserver, brewing tabs      |

### CSS section markers

CSS is split by banner comments; grep `^/\* ={3,}` to jump between them. Current sections:

- `NAVBAR` (L45), `SECTION BASICS` (L123), `FADE-IN ANIMATION` (L157)
- `HERO` (L191), `HISTORY TIMELINE` (L369), `TYPES SECTION` (L465), `HOW IT WORKS` (L599)
- `COFFEE BEANS` (L708), `BREWING PARAMS` (L853), `BUYING GUIDE` (L962), `MAINTENANCE` (L1064)
- `FOOTER` (L1132), `SCROLL TO TOP` (L1183), `RESPONSIVE` (L1216)

### Content sections in `<body>`

Each `<section id="...">` matches a nav link and a footer link. Keep these in sync when adding or removing a section:

| Section id     | 中文        | Line  |
| -------------- | ----------- | ----- |
| `hero`         | 首屏        | 1282  |
| `history`      | 历史        | 1397  |
| `types`        | 类型        | 1500  |
| `howItWorks`   | 原理        | 1699  |
| `beans`        | 咖啡豆      | 1789  |
| `brewing`      | 冲泡参数    | 1893  |
| `buying`       | 选购指南    | 2159  |
| `maintenance`  | 保养技巧    | 2258  |

## Design system (conventions to preserve)

All design tokens live in `:root` at the top of `<style>` (around L12). **Use these variables** instead of hard-coding colors, shadows, or radii:

- Palette: `--brown-dark`, `--brown-mid`, `--brown-light`, `--cream`, `--cream-light`, `--gold`, `--gold-light`
- Text: `--text-dark`, `--text-mid`, `--text-light`, `--white`
- Effects: `--shadow`, `--shadow-hover`, `--radius`, `--radius-sm`, `--transition`

Typography:

- Body / Chinese text → `'Noto Sans SC', sans-serif` (set on `body`)
- Headings `h1, h2, h3` → `'Playfair Display', serif`

Icons: Font Awesome classes `fas fa-*`. Illustrations in the hero and elsewhere are hand-rolled inline `<svg>` — no external image files.

## JavaScript (all inline at the bottom)

Five small features, all vanilla JS with no dependencies:

1. **Mobile hamburger menu** — `toggleMenu()` toggles `.open` on `#navLinks` and `#hamburger`; nav-link clicks auto-close it.
2. **Fade-in on scroll** — an `IntersectionObserver` adds `.visible` to any `.fade-in`, `.fade-in-left`, `.fade-in-right`, and animates any `.param-bar` inside.
3. **Active nav highlighting** — a second observer toggles `.active` on the nav link whose `href` matches the currently-visible `section[id]`.
4. **Scroll-to-top button** — `#scrollTop` becomes `.visible` after `scrollY > 500`.
5. **Brewing tabs** — `switchBrewing(id)` swaps `.active` between `.brewing-tab` buttons and `#panel-<id>` panels and re-triggers the param-bar animation. Panel ids: `espresso`, `drip`, `frenchpress`, `moka`, `siphon`.

Also: staggered `transitionDelay` is applied in JS to `.types-grid .type-card`, `.maintenance-grid .maint-card`, and `.origins-grid .origin-card` (0.07s–0.10s per index).

## Conventions when editing

- **Keep everything in `index.html`.** Do not introduce a build step, split into partials, or add a framework unless the user explicitly asks. The single-file structure is intentional.
- **Preserve Chinese-language copy.** UI text, section titles, and body copy are in Simplified Chinese; only English section labels (small caps kicker) and code identifiers are in English.
- **Consistency when adding a section:** add the `<section id="...">`, add matching entries to `#navLinks` (L1266–1274) *and* `.footer-links` (L2358–2366), and put a section-scoped CSS banner comment in `<style>`.
- **Consistency when adding a brewing tab:** add a `<button class="brewing-tab" onclick="switchBrewing('X')">` and a `<div class="brewing-panel" id="panel-X">` — the JS derives the panel id from the button arg.
- **Animations opt-in via classes:** apply `.fade-in`, `.fade-in-left`, or `.fade-in-right` on any element that should animate on scroll. The IntersectionObserver already picks them up.
- **Prefer editing existing markup** over creating parallel new blocks — most sections have a repeated card/timeline/param pattern to copy from.
- **Do not add tracking, analytics, or third-party scripts.** The page currently loads only Google Fonts and Font Awesome; keep the surface small.

## Git workflow

- Default branch: `main` (only the initial "Add comprehensive coffee machine educational website" commit lives here so far).
- The web-session workflow creates a feature branch per task (e.g. `claude/claude-md-docs-*`, `claude/coffee-machine-website-*`); commit to that branch and push with `git push -u origin <branch>`.
- Do not open a pull request unless the user asks.

## Quick sanity checks after a change

There is no test suite. Before reporting a change complete:

1. Open `index.html` in a browser at desktop width and at ≤768px width (the `RESPONSIVE` CSS block kicks in there).
2. Click every nav link — the corresponding section should scroll into view and the nav item should highlight.
3. On the `brewing` section, click each tab — the panel should swap and the param bars should re-animate.
4. Scroll past ~500px — the round scroll-to-top button in the corner should appear.
5. Watch the browser console for errors (missing element ids, broken selectors) after any structural edit.
