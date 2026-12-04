# Teletext Portal — Requirements

## Problem
Teletext (Ceefax/Oracle, 1974–2012) was broadcast information delivered as 40×24 character
pages, navigated by 3-digit page numbers. It is dead. Modern news feeds are alive but
noisy. Resurrect teletext as a browser portal that renders today's live RSS news in an
authentic teletext presentation.

## In Scope
- Single-page web app, vanilla HTML/CSS/JS, no build step.
- Fetches live RSS/Atom feeds through the allorigins CORS proxy, with a bundled
  JSON fallback feed when the network/proxy fails.
- Authentic teletext constraints: 40 columns × 24 rows character grid, classic
  8-color palette, blocky monospace rendering, uppercase text.
- Page structure: 100 index page, 1xx world news, 2xx technology, 3xx sports,
  4xx business. Footer Fastext links (colored 4-6 char labels) navigate pages.
- Story pagination: any headline/article is wrapped and split across 40×24
  pages without ever overflowing the grid.
- Page-change "roll" animation revealing rows top-to-bottom, like real teletext.
- Keyboard: digits type a page number, Enter navigates.

## Out of Scope
- User accounts, backend persistence, subpages (e.g. 101/1), TV hardware.
- Multi-language.

## Success Criteria
1. Loads and renders live news with no console errors (or clean fallback).
2. Every rendered page is exactly 24 rows × 40 columns — verified by property.
3. Navigation works via Fastext links, digits+Enter, and prev/next page.
4. Deployed to GitHub Pages, public repo, MIT license, `/.kiro` committed.
