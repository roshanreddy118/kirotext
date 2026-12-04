/**
 * Property-based tests for teletext.js (pure core).
 * Run: node tests/pbt.test.mjs
 *
 * Properties proved:
 *  P1: wrapTo40 — every line ≤ 40 chars.
 *  P2: paginate — every page has exactly CONTENT_ROWS lines.
 *  P3: every line in a paginated page is ≤ 40 chars.
 *  P4: paginate is lossless (round-trip: joined chunk lines ≅ original lines).
 *  P5: buildPage — always produces exactly 24 rows of exactly 40 chars.
 *  P6: clean — output has no HTML tags and is uppercase.
 */

import * as fcA from 'fast-check';
import { wrapTo40, paginate, buildPage, clean, COLS, CONTENT_ROWS } from '../app/js/teletext.js';

let passed = 0, failed = 0;
function run(name, prop) {
  try {
    fcA.assert(prop, { numRuns: 300, seed: 42 });
    console.log('  ✓', name);
    passed++;
  } catch (e) {
    console.error('  ✗', name, '\n   ', e.message.split('\n')[0]);
    failed++;
  }
}

console.log('\n=== KIROTEXT property-based tests ===\n');

// P1 – wrap lines ≤ 40 chars
run('P1 wrapTo40: every line ≤ 40 chars', fcA.property(
  fcA.string({ minLength: 0, maxLength: 500 }),
  (s) => wrapTo40(s).every(l => l.length <= COLS)
));

// P2 – paginate produces pages of exactly CONTENT_ROWS
run('P2 paginate: every page has exactly CONTENT_ROWS lines', fcA.property(
  fcA.array(fcA.string({ minLength: 0, maxLength: 40 }), { minLength: 0, maxLength: 100 }),
  (lines) => paginate(lines).every(p => p.length === CONTENT_ROWS)
));

// P3 – paginate lines still ≤ 40
run('P3 paginate: no line exceeds 40 chars', fcA.property(
  fcA.array(fcA.string({ minLength: 0, maxLength: 40 }), { minLength: 0, maxLength: 100 }),
  (lines) => paginate(lines).every(p => p.every(l => l.length <= COLS))
));

// P4 – lossless round-trip: wrapped lines survive pagination
run('P4 paginate: round-trip preserves content', fcA.property(
  fcA.array(fcA.string({ minLength: 1, maxLength: 200 }), { minLength: 1, maxLength: 30 }),
  (texts) => {
    const lines = texts.flatMap(t => wrapTo40(t)); // never contains ''
    const pages = paginate(lines);
    const recovered = pages.flat().filter(l => l !== '');
    return lines.length === recovered.length &&
           lines.every((l, i) => l === recovered[i]);
  }
));

// P5 – buildPage: 24 rows × 40 cols always
run('P5 buildPage: always 24 rows of 40 chars', fcA.property(
  fcA.integer({ min: 100, max: 899 }),
  fcA.array(fcA.string({ minLength: 0, maxLength: 40 }), { minLength: 0, maxLength: CONTENT_ROWS }),
  (pageNo, content) => {
    const page = buildPage(pageNo, content, [], '1 JAN 2026');
    return page.rows.length === 24 && page.rows.every(r => r.length === COLS);
  }
));

// P6 – clean: no tags, uppercase
run('P6 clean: strips HTML, uppercases', fcA.property(
  fcA.string(),
  (s) => {
    const c = clean(s);
    return !/<[^>]*>/.test(c) && c === c.toUpperCase();
  }
));

console.log(`\n  ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
