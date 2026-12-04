// Feed fetcher: live RSS via allorigins CORS proxy, bundled fallback.
const PROXY = 'https://api.allorigins.win/raw?url=';
const TIMEOUT_MS = 10000;

export const FEEDS = [
  { category: 'NEWS',       pageNo: 100, url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { category: 'TECHNOLOGY', pageNo: 200, url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { category: 'SPORT',      pageNo: 300, url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
  { category: 'BUSINESS',   pageNo: 400, url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
];

async function fetchOne(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(PROXY + encodeURIComponent(url), { signal: ctl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally { clearTimeout(t); }
}

function parseXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parseerror')) throw new Error('bad xml');
  const items = [...doc.querySelectorAll('item, entry')].slice(0, 12).map(it => ({
    title: it.querySelector('title')?.textContent ?? '',
    desc: it.querySelector('description, summary')?.textContent ?? '',
  }));
  return items.filter(i => i.title);
}

let fallbackCache = null;
async function loadFallback() {
  if (!fallbackCache) fallbackCache = fetch('./fallback-feed.json').then(r => r.json());
  return fallbackCache;
}

/** Returns { categories: {cat: items}, live: bool }. Never throws. */
export async function loadFeeds() {
  const out = {};
  let anyLive = false;
  await Promise.all(FEEDS.map(async f => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        out[f.category] = parseXml(await fetchOne(f.url));
        anyLive = true;
        return;
      } catch { /* retry once, then fallback */ }
    }
    const fb = await loadFallback().catch(() => ({}));
    out[f.category] = fb[f.category] ?? [];
  }));
  return { categories: out, live: anyLive };
}
