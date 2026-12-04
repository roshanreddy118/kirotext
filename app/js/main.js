import { buildPage, wrapTo40, clean, COLS, CONTENT_ROWS } from './teletext.js';
import { loadFeeds, FEEDS } from './feed.js';

const grid       = document.getElementById('grid');
const statusLine = document.getElementById('status');

const state = { pages: new Map(), current: 100, live: false, typed: '', clockTimer: null };

const CAT_BASE  = { NEWS: 101, TECHNOLOGY: 201, SPORT: 301, BUSINESS: 401 };
const CAT_COLOR = { NEWS: 'green', TECHNOLOGY: 'yellow', SPORT: 'cyan', BUSINESS: 'magenta' };
const CAT_LABEL = { NEWS: 'NEWS', TECHNOLOGY: 'TECH', SPORT: 'SPORT', BUSINESS: 'BSNS' };

// ── Helpers ───────────────────────────────────────────────────────────────

function truncateWords(text, maxCols) {
  const s = clean(text);
  if (s.length <= maxCols) return s;
  const cut = s.slice(0, maxCols);
  const last = cut.lastIndexOf(' ');
  return last > 0 ? cut.slice(0, last) : cut;
}

function timeString() {
  return new Date().toTimeString().slice(0, 8); // HH:MM:SS
}

function rule() {
  return { type: 'divider', text: ('─'.repeat(COLS)) };
}

function blank() {
  return { type: 'blank', text: ''.padEnd(COLS, ' ') };
}

// ── Index page ────────────────────────────────────────────────────────────

function buildIndexLines(data) {
  const lines = [];
  for (const f of FEEDS) {
    const items = data.categories[f.category] ?? [];
    const base  = CAT_BASE[f.category];
    lines.push(blank());
    lines.push({ type: 'cat', text: f.category.padEnd(COLS, ' '), color: CAT_COLOR[f.category] });
    items.slice(0, 3).forEach((it, i) => {
      const pg  = String(base + i).padStart(3, '0');
      const hl  = truncateWords(it.title, COLS - 5);
      lines.push({ type: 'story', text: `${pg} ${hl}`.padEnd(COLS, ' '), page: base + i });
    });
  }
  while (lines.length < CONTENT_ROWS) lines.push(blank());
  return lines.slice(0, CONTENT_ROWS);
}

// ── Story page ────────────────────────────────────────────────────────────

function storyRichLines(title, desc) {
  const titleLines = wrapTo40(title).map(l => ({ type: 'title', text: l.padEnd(COLS, ' ') }));
  const descLines  = wrapTo40(desc).map(l  => ({ type: 'body',  text: l.padEnd(COLS, ' ') }));
  return [...titleLines, blank(), ...descLines];
}

// Fill remaining rows with clock + related headlines
function fillStoryPage(chunk, category, allData, currentPage) {
  const filled = [...chunk];
  const pad = CONTENT_ROWS - filled.length;
  if (pad <= 0) return filled.slice(0, CONTENT_ROWS);

  filled.push(blank());
  filled.push(rule());

  // Live clock row (updated via DOM after render)
  filled.push({ type: 'clock', text: `TIME: ${timeString()}  KIROTEXT SERVICE`.padEnd(COLS, ' '), id: 'tt-clock' });

  // Related headlines from same category
  const items = allData.categories[category] ?? [];
  const related = items.filter((_, i) => (CAT_BASE[category] + i) !== currentPage).slice(0, 3);
  if (related.length) {
    filled.push(blank());
    filled.push({ type: 'meta', text: 'SEE ALSO:'.padEnd(COLS, ' ') });
    related.forEach((it, i) => {
      const pg = String(CAT_BASE[category] + items.indexOf(it)).padStart(3, '0');
      const hl = truncateWords(it.title, COLS - 5);
      filled.push({ type: 'related', text: `${pg} ${hl}`.padEnd(COLS, ' '), page: CAT_BASE[category] + items.indexOf(it) });
    });
  }

  while (filled.length < CONTENT_ROWS) filled.push(blank());
  return filled.slice(0, CONTENT_ROWS);
}

// ── Build all pages ───────────────────────────────────────────────────────

function buildAllPages(data) {
  const pages   = new Map();
  const dateStr = new Date().toDateString().toUpperCase();

  pages.set(100, buildRichPage(100, buildIndexLines(data), [
    { label: 'INDEX', color: 'red',     target: 100 },
    { label: 'NEWS',  color: 'green',   target: 101 },
    { label: 'TECH',  color: 'yellow',  target: 201 },
    { label: 'BSNS',  color: 'magenta', target: 401 },
  ], dateStr, 'KIROTEXT'));

  for (const f of FEEDS) {
    const items = data.categories[f.category] ?? [];
    const base  = CAT_BASE[f.category];

    items.forEach((it, i) => {
      const pageNo = base + i;
      const prevNo = i === 0 ? 100 : base + i - 1;
      const nextNo = i === items.length - 1 ? 100 : base + i + 1;

      const allRich = storyRichLines(it.title, it.desc);
      const rawChunks = [];
      for (let s = 0; s < allRich.length; s += CONTENT_ROWS) rawChunks.push(allRich.slice(s, s + CONTENT_ROWS));
      if (!rawChunks.length) rawChunks.push([]);

      rawChunks.forEach((chunk, p) => {
        const isLast = p === rawChunks.length - 1;
        const richChunk = isLast
          ? fillStoryPage(chunk, f.category, data, pageNo)
          : [...chunk, ...Array(Math.max(0, CONTENT_ROWS - chunk.length)).fill(blank())].slice(0, CONTENT_ROWS);

        const pNo = p === 0 ? pageNo : pageNo * 100 + p;
        const fastext = [
          { label: 'INDEX', color: 'red',    target: 100 },
          { label: CAT_LABEL[f.category], color: CAT_COLOR[f.category], target: base },
          { label: p > 0 ? 'PREV' : (i > 0 ? 'PREV' : 'INDEX'), color: 'yellow', target: p > 0 ? pageNo : prevNo },
          { label: isLast ? 'NEXT' : 'MORE', color: 'cyan', target: isLast ? nextNo : pageNo * 100 + p + 1 },
        ];
        pages.set(pNo, buildRichPage(pNo, richChunk, fastext, dateStr, f.category));
      });
    });
  }
  return pages;
}

function buildRichPage(pageNo, richLines, fastext, dateStr, name) {
  const plainRows = richLines.map(l => l.text.slice(0, COLS).padEnd(COLS, ' '));
  const page = buildPage(pageNo, plainRows, fastext, dateStr, name);
  page.richLines = richLines;
  page.fastext   = fastext;
  return page;
}

// ── Rendering ─────────────────────────────────────────────────────────────

const TYPE_CLASS = {
  cat:     'c-yellow',
  story:   'c-white',
  related: 'c-white',
  title:   'c-yellow',
  body:    'c-cyan',
  blank:   'c-cyan',
  divider: 'c-blue',
  meta:    'c-magenta',
  clock:   'c-green',
};

function render() {
  if (state.clockTimer) { clearInterval(state.clockTimer); state.clockTimer = null; }

  const page = state.pages.get(Number(state.current)) ?? state.pages.get(100);
  state.current = page.pageNo;
  grid.innerHTML = '';

  page.rows.forEach((rowText, r) => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'tt-row';
    rowDiv.dataset.row = r;

    if (r === 0) {
      rowDiv.classList.add('tt-head');
      const pageNum = rowText.slice(-4);
      const rest    = rowText.slice(0, -4);
      const spaceAt = rest.indexOf(' ');
      appendSpan(rowDiv, rest.slice(0, spaceAt),  'c-yellow tt-head-brand');
      appendSpan(rowDiv, rest.slice(spaceAt),      'c-white');
      appendSpan(rowDiv, pageNum,                  'c-cyan');

    } else if (r === 23) {
      renderFastext(rowDiv, page.fastext);

    } else {
      const rich = page.richLines?.[r - 1];

      if (rich?.type === 'story' || rich?.type === 'related') {
        const pg   = rowText.slice(0, 3);
        const rest = rowText.slice(3);
        appendSpan(rowDiv, pg,   'c-cyan');
        appendSpan(rowDiv, rest, 'c-white');
        rowDiv.style.cursor   = 'pointer';
        rowDiv.dataset.target = rich.page;

      } else if (rich?.type === 'clock') {
        const span = appendSpan(rowDiv, rowText, 'c-green');
        span.id = 'tt-clock';

      } else if (rich?.type === 'cat') {
        appendSpan(rowDiv, rowText, 'c-yellow tt-cat');

      } else {
        appendSpan(rowDiv, rowText, TYPE_CLASS[rich?.type] ?? 'c-cyan');
      }
    }

    grid.appendChild(rowDiv);
    rowDiv.style.opacity = '0';
    setTimeout(() => { rowDiv.style.opacity = '1'; }, r * 30);
  });

  // Tick the clock every second
  const clockEl = document.getElementById('tt-clock');
  if (clockEl) {
    state.clockTimer = setInterval(() => {
      const t = `TIME: ${timeString()}  KIROTEXT SERVICE`.padEnd(COLS, ' ').slice(0, COLS);
      clockEl.textContent = t;
    }, 1000);
  }

  const liveLabel = state.live ? '■ LIVE' : '○ DEMO';
  statusLine.textContent =
    `P${String(state.current).padStart(3, '0')}  ${liveLabel}` +
    (state.typed ? `   DIAL: ${state.typed}${'_'.repeat(3 - state.typed.length)}` : '');
}

function appendSpan(parent, text, cls) {
  const s = document.createElement('span');
  s.className   = cls ?? '';
  s.textContent = text;
  parent.appendChild(s);
  return s;
}

function renderFastext(rowDiv, links) {
  const colorMap = { red:'c-red', green:'c-green', yellow:'c-yellow', cyan:'c-cyan', magenta:'c-magenta' };
  (links ?? []).forEach(l => {
    const span = document.createElement('span');
    span.className     = colorMap[l.color] ?? 'c-cyan';
    span.textContent   = l.label.slice(0, 9).padEnd(9, ' ');
    span.dataset.target = l.target;
    rowDiv.appendChild(span);
  });
}

// ── Navigation ────────────────────────────────────────────────────────────

function sortedKeys() { return [...state.pages.keys()].sort((a, b) => a - b); }

function go(pageNo) {
  state.typed = '';
  const n    = Number(pageNo);
  const keys = sortedKeys();
  const target = state.pages.has(n) ? n
    : keys.reduce((best, k) => Math.abs(k - n) < Math.abs(best - n) ? k : best, keys[0]);
  state.current = target;
  render();
}

function nextPage() { const k = sortedKeys(); go(k[Math.min(k.indexOf(Number(state.current)) + 1, k.length - 1)]); }
function prevPage() { const k = sortedKeys(); go(k[Math.max(k.indexOf(Number(state.current)) - 1, 0)]); }

// ── Input ─────────────────────────────────────────────────────────────────

document.addEventListener('keydown', e => {
  if (/^[0-9]$/.test(e.key)) {
    if (state.typed.length < 3) {
      state.typed += e.key;
      statusLine.textContent = `DIAL: ${state.typed}${'_'.repeat(3 - state.typed.length)}`;
      if (state.typed.length === 3) go(state.typed);
    }
  } else if (e.key === 'Enter' && state.typed) {
    go(state.typed);
  } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault(); nextPage();
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault(); prevPage();
  } else if (e.key === 'Escape') {
    state.typed = ''; go(100);
  }
});

grid.addEventListener('click', e => {
  const t = e.target.closest('[data-target]')?.dataset?.target;
  if (t !== undefined) go(t);
});

// ── Boot ──────────────────────────────────────────────────────────────────

async function boot() {
  statusLine.textContent = 'LOADING…';
  try {
    const data  = await loadFeeds();
    state.live  = data.live;
    state.pages = buildAllPages(data);
    render();
  } catch (err) {
    statusLine.textContent = 'ERROR: ' + String(err.message).slice(0, 60);
  }
}

boot();
