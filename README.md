# KIROTEXT — Teletext Reborn

> **Kiroween 2026 — Resurrection Category**

KIROTEXT brings back [Ceefax](https://en.wikipedia.org/wiki/Ceefax) — the BBC's teletext service that ran from 1974 to 2012 — as a live news portal in the browser. The authentic 40-column × 24-row character grid, 8-color palette, Fastext navigation, and row-reveal animation are all faithful to the original broadcast format, while the content is pulled live from RSS feeds in 2026.

![KIROTEXT screenshot](docs/screenshot.png)

## The Problem

Modern news is overwhelming — infinite scroll, autoplay video, notification badges, algorithmic feeds designed to maximize engagement over clarity. Teletext solved this 50 years ago: a fixed grid, a fixed palette, headlines that fit in one line, and a simple 3-digit page number to navigate. It was calm, fast, and honest about what it was.

We killed it. KIROTEXT brings it back.

## What It Does

- Fetches live RSS feeds from BBC News (World, Technology, Sport, Business)
- Renders them as authentic teletext pages in a 40×24 character grid
- Navigates by 3-digit page number (type `101`, `201`, `301`, `401`)
- Fastext colored links at the bottom for one-click category jumps
- Arrow keys for sequential page browsing
- Live ticking clock on story pages
- "SEE ALSO" related headlines on every story page
- Fallback bundled feed if the proxy is unreachable — always works offline
- Zero build step, zero frameworks, zero runtime dependencies

## Architecture

```
app/
  index.html          — single entry point
  css/teletext.css    — CRT grid layout, 8-color palette, scanline overlay
  js/
    teletext.js       — pure rendering core (no DOM, no fetch) — PBT target
    feed.js           — RSS fetch via allorigins proxy + fallback
    main.js           — page model, rendering, navigation, input
  fallback-feed.json  — bundled news for offline/proxy-fail mode
tests/
  pbt.test.mjs        — 6 property-based tests (fast-check)
.kiro/
  specs/teletext/     — requirements, design, tasks
  steering/           — hard grid + palette constraints
  hooks/              — format-check on save
```

## Technology Stack

- Vanilla HTML/CSS/ES Modules — no framework, no bundler
- [fast-check](https://github.com/dubzzz/fast-check) — property-based testing
- [Playwright](https://playwright.dev/) — headless browser rendering verification
- [allorigins](https://allorigins.win/) — CORS proxy for RSS feeds
- GitHub Pages — static hosting

## Installation & Running Locally

```bash
git clone https://github.com/roshanreddy118/kirotext.git
cd kirotext
npm install          # installs fast-check + playwright (dev only)
npx http-server app -p 8080
# open http://localhost:8080
```

## Testing

```bash
npm test             # 6 property-based tests on the pure rendering core
node tests/pbt.test.mjs   # same, explicit
```

All 6 properties verified on every run:
- P1: every wrapped line ≤ 40 chars
- P2: every paginated page has exactly 22 content rows
- P3: no line in a paginated page exceeds 40 chars
- P4: paginate is lossless (content round-trips)
- P5: `buildPage` always produces exactly 24 rows × 40 columns
- P6: `clean()` strips HTML tags and uppercases

## Kiro Usage

See [KIRO-USAGE.md](KIRO-USAGE.md) for the full write-up.

## Live Demo

[https://roshanreddy118.github.io/kirotext](https://roshanreddy118.github.io/kirotext)

## Navigation

| Input | Action |
|-------|--------|
| Type `100`–`499` | Jump to page |
| `←` / `→` arrow keys | Prev / next page |
| `ESC` | Return to index (P100) |
| Click Fastext links | Category jump |
| Click story row | Open story |

## Future Roadmap

- Weather page (P400) with live data
- Sports scores subpages
- Search: type a keyword, get matching pages
- Kiro Crew agent that auto-curates top stories each hour

## License

MIT — see [LICENSE](LICENSE)
