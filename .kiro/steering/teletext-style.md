# Steering: Teletext Constraints

These are hard rules for all code in this repo. Kiro must not relax them.

## Grid
- The visible page is EXACTLY 24 rows × 40 columns. No exceptions, no scroll.
- `teletext.js` may never emit a row longer than 40 chars or more than 24 rows.

## Visual
- Palette limited to: #000000, #ff0000, #00ff00, #ffff00, #0000ff, #ff00ff,
  #00ffff, #ffffff. No gradients, no shadows on grid text, no border radius.
- Text rendered in uppercase monospace; double-height allowed on headers only.
- Page number always top-right of row 0, formatted `P{ddd}`.
- Footer row 23 (0-indexed) reserved for Fastext links; red/green/yellow/cyan.

## Code
- Vanilla ES modules, no frameworks, no build step. Dependencies only under
  `devDependencies` (tests). `teletext.js` stays pure: no DOM, no fetch.
- Untrusted feed text is stripped of HTML and whitespace-collapsed before render.
- All fetches go through the proxy helper in `feed.js` with a timeout; on
  failure fall back to `fallback-feed.json`. Never throw to the UI.

## Tone
- Index page header shows the service name "KIROTEXT" and current date.
- News copy is verbatim from feeds (truncated), never AI-rewritten.
