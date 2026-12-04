# Testing — KIROTEXT

## Property-Based Tests

**File:** `tests/pbt.test.mjs`  
**Runner:** `node tests/pbt.test.mjs` (or `npm test`)  
**Library:** fast-check v4  
**Runs:** 300 iterations per property, seed 42 (deterministic)

### Results (last verified run)

```
=== KIROTEXT property-based tests ===

  ✓ P1 wrapTo40: every line ≤ 40 chars
  ✓ P2 paginate: every page has exactly CONTENT_ROWS lines
  ✓ P3 paginate: no line exceeds 40 chars
  ✓ P4 paginate: round-trip preserves content
  ✓ P5 buildPage: always 24 rows of 40 chars
  ✓ P6 clean: strips HTML, uppercases

  6 passed, 0 failed
```

### Why PBT fits this project

The 40×24 grid is a machine-checkable invariant. Any text, any length, any unicode — the output must always be exactly 24 rows of exactly 40 characters. A handful of unit tests with hand-picked inputs cannot prove this. PBT with 300 random inputs per property gives much stronger confidence, and P4 (lossless round-trip) caught a real edge case during development that example-based tests would have missed.

## Browser Rendering Tests

**File:** `tests/screenshot.mjs`  
**Runner:** `node tests/screenshot.mjs` (requires local server on port 8777)  
**Library:** Playwright / Chromium

Verifies:
- Page renders 24 rows with no console errors
- Status line updates correctly
- Keyboard navigation (type `101`, navigate to story page)
- Live feed detection (■ LIVE vs ○ DEMO)

## Running All Tests

```bash
# Install deps
npm install

# Property tests
npm test

# Start local server (separate terminal)
npx http-server app -p 8777

# Browser rendering check
node tests/screenshot.mjs
```
