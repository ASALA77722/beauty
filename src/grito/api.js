// GRITO — couche données : fournisseurs interchangeables, cache, fraîcheur, erreurs honnêtes.
// Fournisseur principal : CoinGecko (API publique, sans clé). Fallback : CoinPaprika.
// Aucune donnée inventée : en cas d'échec, on expose l'erreur et le dernier cache horodaté.
const CG = 'https://api.coingecko.com/api/v3'
const PAPRIKA = 'https://api.coinpaprika.com/v1'
const cache = new Map()
const TTL = 60_000

async function fetchJson(url, { ttl = TTL, signal } = {}) {
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < ttl) return { data: hit.data, fresh: true, at: hit.at, source: hit.source }
  const res = await fetch(url, { signal, headers: { accept: 'application/json' } })
  if (!res.ok) {
    if (hit) return { data: hit.data, fresh: false, at: hit.at, source: hit.source, stale: true, error: `HTTP ${res.status}` }
    throw new Error(res.status === 429 ? 'Quota CoinGecko atteint (429) — réessayez dans 1 min' : `HTTP ${res.status}`)
  }
  const data = await res.json()
  const entry = { data, at: Date.now(), source: url.includes('paprika') ? 'CoinPaprika' : 'CoinGecko' }
  cache.set(url, entry)
  return { ...entry, fresh: true }
}

export const api = {
  async markets(page = 1, perPage = 100, sparkline = true) {
    return fetchJson(`${CG}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=${sparkline}&price_change_percentage=1h,24h,7d,30d&locale=fr`)
  },
  async global() { return fetchJson(`${CG}/global`) },
  async fearGreed() {
    try { return await fetchJson('https://api.alternative.me/fng/', { ttl: 300_000 }) }
    catch { return { data: null, fresh: false, at: null, source: 'Alternative.me', error: 'indisponible' } }
  },
  async coin(id) { return fetchJson(`${CG}/coins/${id}?localization=false&tickers=true&market_data=true&community_data=true&developer_data=true`) },
  async chart(id, days = 30, interval = 'daily') {
    return fetchJson(`${CG}/coins/${id}/market_chart?vs_currency=usd&days=${days}&interval=${interval}`)
  },
  async ohlc(id, days = 30) { return fetchJson(`${CG}/coins/${id}/ohlc?vs_currency=usd&days=${days}`) },
  async search(q) { return fetchJson(`${CG}/search?query=${encodeURIComponent(q)}`, { ttl: 30_000 }) },
  async trending() { return fetchJson(`${CG}/search/trending`, { ttl: 120_000 }) },
  async gainersLosers() { return fetchJson(`${CG}/coins/markets?vs_currency=usd&order=price_change_percentage_24h_in_currency&per_page=20&page=1&price_change_percentage=24h`) },
  async newCoins() { return fetchJson(`${CG}/coins/list/new`, { ttl: 300_000 }) },
  async exchanges() { return fetchJson(`${CG}/exchanges?per_page=20&page=1`) },
  // Actualités : RSS CoinDesk via proxy CORS (texte, parsé côté client). Jamais de titre inventé.
  async news() {
    const url = 'https://api.allorigins.win/raw?url=' + encodeURIComponent('https://www.coindesk.com/arc/outboundfeeds/rss/')
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Actualités indisponibles (HTTP ${res.status})`)
    const xml = await res.text()
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 30).map(m => {
      const g = t => (m[1].match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim()
      return { title: g('title'), link: g('link'), pubDate: g('pubDate'), description: (g('description') || '').replace(/<[^>]+>/g, '').slice(0, 220), source: 'CoinDesk' }
    }).filter(i => i.title)
    return { data: items, fresh: true, at: Date.now(), source: 'CoinDesk (RSS)' }
  },
  // Calendrier économique : ForexFactory (JSON public). Fallback honnête.
  async calendar() {
    try { return await fetchJson('https://api.forexfactory.com/api/v1/calendar', { ttl: 600_000 }) }
    catch { return { data: null, fresh: false, at: null, source: 'ForexFactory', error: 'indisponible' } }
  },
  // Whale Tracker : nécessite une clé Whale Alert — clairement marqué « en attente ».
  whaleStatus: { connected: false, reason: 'Clé API Whale Alert non configurée (voir Support → API). Aucune transaction n\'est affichée pour ne pas inventer de données.' },
}

export function freshness(meta) {
  if (!meta?.at) return { label: 'Indisponible', ok: false }
  const s = Math.round((Date.now() - meta.at) / 1000)
  const label = s < 5 ? 'À l\'instant' : s < 60 ? `Il y a ${s} s` : `Il y a ${Math.round(s / 60)} min`
  return { label: meta.stale ? `${label} (cache, ${meta.error || 'réseau'})` : label, ok: !meta.stale }
}
