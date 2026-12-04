# Teletext Portal — Design

## Architecture
Single `index.html` + ES modules, no bundler. Three modules:

- `feed.js` — fetch feeds via `https://api.allorigins.win/raw?url=<encoded>`;
  parse with `DOMParser` (XML) into `{ title, description, items[] }`; on any
  failure, resolve the bundled `fallback-feed.json`. 10s timeout via AbortController.
- `teletext.js` — pure rendering core, no DOM events: takes a list of story
  segments and produces pages as 24 arrays of 40 chars plus color hints.
  `wrapTo40(text)` wraps/pads to exactly 40 columns; `paginate()` splits
  wrapped lines across pages of 24 rows; never emits overflow. Truncates
  mid-word only at hard 40-char ceiling as last resort.
- `main.js` — state (current page number), builds page models from feeds
  (index page lists headlines; category pages carry stories), handles input,
  drives the row-by-row reveal animation.

## Page model
Pages: 100 index; 101..1nn world headlines (one headline per row, story pages
follow); 2xx tech; 3xx sports; 4xx business. Fastext footer row 24 shows up to
four colored links + page number top-right of header row 1.

## Styling
CSS Grid of 24 rows × 40 equal cells; each cell colored via teletext control
semantics (new-color applies until changed, like real teletext). Monospace
font, letter-spacing to look CRT-ish; subtle scanline overlay. Palette:
black, red, green, yellow, blue, magenta, cyan, white.

## Property-based testing
`teletext.js` is pure, so tests target it: for arbitrary unicode strings and
arbitrary splits, every page is exactly 24×40, every wrapped line ≤ 40 chars,
concatenated story text is preserved or losslessly truncated at word
boundaries. Run with `node tests/pbt.test.js` (fast-check as dev dependency).

## Risks
- Proxy rate limits → fallback feed + retry once.
- Feeds with HTML in descriptions → strip tags, collapse whitespace, uppercase.
