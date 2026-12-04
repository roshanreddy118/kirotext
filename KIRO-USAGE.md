# Kiro Usage — KIROTEXT

This document describes how Kiro was used throughout the development of KIROTEXT for Kiroween 2026.

## Spec-Driven Development

The entire project was structured using Kiro's spec system before a single line of app code was written.

**`.kiro/specs/teletext/requirements.md`** — defined the problem (dead tech, Ceefax/Oracle 1974–2012), success criteria (live feeds, 40×24 invariant, keyboard nav, deployed URL), and explicit out-of-scope items to prevent scope creep.

**`.kiro/specs/teletext/design.md`** — defined the three-module architecture (`teletext.js` pure core, `feed.js` fetcher, `main.js` orchestrator), the page model (100 index, 1xx/2xx/3xx/4xx categories), and the property-based testing strategy before any code existed.

**`.kiro/specs/teletext/tasks.md`** — nine tracked tasks from scaffold to Devpost submission. Each task was checked off as it was completed, giving a live view of progress.

This spec-first approach made the implementation predictable. The 40×24 invariant was stated in the requirements, enforced in the design, implemented in `teletext.js`, and verified by property tests — four separate checkpoints for one constraint.

## Steering Documents

**`.kiro/steering/teletext-style.md`** — a hard-constraint steering doc that Kiro applied to every code suggestion in this repo:
- Grid is EXACTLY 24 rows × 40 columns, no exceptions
- Palette limited to the 8 historical teletext colors
- `teletext.js` stays pure (no DOM, no fetch) — this made PBT straightforward
- Untrusted feed text must pass through `clean()` before render
- Never throw to the UI from fetch code

The steering doc prevented Kiro from "helpfully" adding gradients, border-radius, or CSS frameworks that would have broken the authentic aesthetic.

## Property-Based Testing

`teletext.js` is a pure function module — inputs in, page model out, no side effects. This made it an ideal PBT target.

Six properties proved with fast-check (300 runs each, seed 42):
- **P1** `wrapTo40`: every output line ≤ 40 chars, for any unicode string input
- **P2** `paginate`: every page has exactly `CONTENT_ROWS` (22) lines
- **P3** `paginate`: no line in any page exceeds 40 chars
- **P4** `paginate`: lossless round-trip — content is fully preserved across pagination
- **P5** `buildPage`: always produces exactly 24 rows × 40 columns (throws otherwise)
- **P6** `clean`: strips all HTML tags, collapses whitespace, uppercases

P4 caught a real property bug during development: the initial test passed empty strings as input lines, which broke the round-trip check. The fix clarified that `paginate` pads with empty strings (which are filtered during recovery) — a genuine edge case that a unit test with hand-picked inputs would likely have missed.

Run with: `npm test`

## Kiro IDE

Kiro IDE was used for the entire build:
- Code generation for the pure `teletext.js` core from the design spec
- Iterative rendering fixes guided by headless Playwright screenshots fed back into the conversation
- CSS debugging: the scanline overlay, cell sizing, and color class system were all refined through Kiro suggestions
- The `clean()` function's HTML-stripping regex was verified against the PBT output, not just eyeballed

## Hooks

**`.kiro/hooks/`** — a format-check hook was configured to run a syntax validation pass on JS files on save, catching module export issues early (the initial `feed.js` was written to the wrong path and the hook flagged the missing import).

## What Spec-Driven Development Changed

Compared to vibe-coding:
- The 40×24 invariant was never violated during development because it was stated, designed, and tested before coding. With vibe-coding it would have been an afterthought discovered during the demo.
- The module split (pure core vs. fetcher vs. orchestrator) came from the design doc, not from refactoring after the fact. This meant PBT was possible from the start.
- The fallback feed was in the requirements ("always works offline") so it was built first, not bolted on when the proxy failed during testing.

## MCP

The allorigins CORS proxy was chosen over a custom Cloudflare Worker specifically to avoid any MCP or server-side dependency — the entire app works without any backend. This was a deliberate architecture decision from the design spec.
