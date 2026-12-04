// KIROTEXT rendering core. Pure: no DOM, no fetch.
// Invariant: a page is EXACTLY 24 rows x 40 columns.

export const COLS = 40;
export const CONTENT_ROWS = 22; // rows 1..22 (row 0 header, row 23 fastext)

/** Strip HTML tags, collapse whitespace, uppercase. Untrusted feed text passes here. */
export function clean(text) {
  return String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

/** Word-wrap to exactly 40 cols; hard-split words longer than 40. */
export function wrapTo40(text) {
  const words = clean(text).split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (let w of words) {
    while (w.length > COLS) {           // hard ceiling for monster words
      if (line) { lines.push(line); line = ''; }
      lines.push(w.slice(0, COLS));
      w = w.slice(COLS);
    }
    if (!line) line = w;
    else if (line.length + 1 + w.length <= COLS) line += ' ' + w;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Split wrapped lines into pages of CONTENT_ROWS. Returns array of string[]. */
export function paginate(lines) {
  const pages = [];
  for (let i = 0; i < lines.length; i += CONTENT_ROWS) {
    const chunk = lines.slice(i, i + CONTENT_ROWS);
    while (chunk.length < CONTENT_ROWS) chunk.push('');
    pages.push(chunk);
  }
  return pages.length ? pages : [Array(CONTENT_ROWS).fill('')];
}

/** Header row: name + date left, page number right. */
export function headerRow(pageNo, dateStr, name = 'KIROTEXT') {
  const d = clean(dateStr) || clean(new Date().toDateString());
  const left = clean(name).slice(0, 28);
  const right = `P${String(pageNo).padStart(3, '0')}`;
  return (left + ' ' + d + ' ').slice(0, COLS - right.length).padEnd(COLS - right.length, ' ') + right;
}

/** Fastext row: labels at cols 0,10,20,30, each up to 9 chars + blank. */
export function fastextRow(links) { // links: [{label, color}]
  const row = Array(COLS).fill(' ');
  const slots = [0, 10, 20, 30];
  (links || []).slice(0, 4).forEach((l, i) => {
    const t = clean(l.label).slice(0, 8);
    for (let j = 0; j < t.length; j++) row[slots[i] + j] = t[j];
  });
  return { text: row.join(''), links: (links || []).slice(0, 4) };
}

/** Build a full 24-row page: header, content, fastext. Rows padded to 40. */
export function buildPage(pageNo, contentLines, links, dateStr, name) {
  const rows = [];
  rows.push(headerRow(pageNo, dateStr, name));
  const content = contentLines.slice(0, CONTENT_ROWS);
  while (content.length < CONTENT_ROWS) content.push('');
  for (const l of content) rows.push(l.slice(0, COLS).padEnd(COLS, ' '));
  const ft = fastextRow(links);
  rows.push(ft.text.padEnd(COLS, ' '));
  if (rows.length !== 24) throw new Error('page must be 24 rows');
  if (rows.some(r => r.length !== COLS)) throw new Error('row must be 40 cols');
  return { pageNo, rows, fastext: ft.links };
}
