import React, { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { Card, Fresh, Loading, ErrorBox, CoinRow, Badge } from '../ui'
import { fmtUSD } from '../utils'

const NETWORKS = ['Tous réseaux', 'Bitcoin', 'Ethereum', 'Solana', 'BNB Chain', 'Base', 'Polygon', 'Arbitrum', 'Optimism', 'Avalanche', 'TON', 'Tron']
const CATS = ['Tous', 'Layer 1', 'DeFi', 'Gaming', 'Meme', 'IA', 'Gouvernance', 'Infrastructure', 'RWA', 'NFT', 'Stablecoins']

export default function Explorer({ go }) {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [searchRes, setSearchRes] = useState(null)
  const [network, setNetwork] = useState('Tous réseaux')
  const [cat, setCat] = useState('Tous')
  const [minMcap, setMinMcap] = useState('')
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  const timer = useRef()

  const load = p => { setState({ data: null, meta: null, loading: true, error: null }); api.markets(p, 50).then(r => setState({ data: r.data, meta: r, loading: false })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })) }
  useEffect(() => { load(page) }, [page])

  const onSearch = v => { setQ(v); clearTimeout(timer.current); timer.current = setTimeout(() => { if (v.length < 2) { setSearchRes(null); return } api.search(v).then(r => setSearchRes(r.data)).catch(() => setSearchRes(null)) }, 400) }

  let rows = state.data || []
  if (searchRes) rows = searchRes.coins.map(c => ({ id: c.id, name: c.name, symbol: c.symbol, image: c.thumb, market_cap_rank: c.market_cap_rank, current_price: null, price_change_percentage_24h: null, market_cap: null, sparkline_in_7d: null }))
  if (minMcap) rows = rows.filter(c => (c.market_cap || 0) >= Number(minMcap))
  // Le réseau/catégorie n'est pas exposé par l'endpoint liste de CoinGecko : filtre honnête appliqué sur la fiche détaillée.
  const networkNote = network !== 'Tous réseaux' || cat !== 'Tous'

  return <div className="space-y-5">
    <div><h1 className="text-3xl font-light text-white">Explorateur mondial</h1><p className="mt-1 text-sm text-zinc-500">Catalogue paginé sans limite artificielle (50/page, toutes pages accessibles) · <Fresh meta={state.meta} /></p></div>
    <Card>
      <div className="flex flex-col gap-3 lg:flex-row">
        <input value={q} onChange={e => onSearch(e.target.value)} placeholder="Recherche instantanée (nom, symbole, id)…" className="field flex-1" />
        <select value={network} onChange={e => setNetwork(e.target.value)} className="field lg:w-48">{NETWORKS.map(n => <option key={n}>{n}</option>)}</select>
        <select value={cat} onChange={e => setCat(e.target.value)} className="field lg:w-44">{CATS.map(n => <option key={n}>{n}</option>)}</select>
        <input value={minMcap} onChange={e => setMinMcap(e.target.value)} type="number" placeholder="Cap. min (USD)" className="field lg:w-44" />
      </div>
      {networkNote && <p className="mt-3 text-xs text-amber-400">Filtre « {network} / {cat} » : le réseau et la catégorie sont vérifiés sur la fiche détaillée de chaque actif (l'endpoint liste ne les expose pas). Cliquez sur un actif pour voir ses réseaux et contrats.</p>}
      <div className="mt-3 flex flex-wrap gap-2">{['Layer 1', 'DeFi', 'Gaming', 'Meme', 'IA', 'Gouvernance', 'Infrastructure', 'RWA', 'NFT', 'Stablecoins'].map(c => <Badge key={c}>{c}</Badge>)}</div>
    </Card>
    {state.loading ? <Loading /> : state.error ? <ErrorBox error={state.error} retry={() => load(page)} /> : (
      <Card title={searchRes ? `Résultats pour « ${q} » (${rows.length})` : `Page ${page} — ${rows.length} actifs`}>
        <div className="space-y-1">{rows.map((c, i) => <CoinRow key={c.id} c={c} rank={searchRes ? c.market_cap_rank : (page - 1) * 50 + i + 1} onOpen={x => go('coin', x.id)} />)}</div>
        {!searchRes && <div className="mt-5 flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-ghost disabled:opacity-40">← Précédent</button>
          <span className="text-sm text-zinc-500">Page {page}</span>
          <button disabled={rows.length < 50} onClick={() => setPage(p => p + 1)} className="btn-ghost disabled:opacity-40">Suivant →</button>
        </div>}
      </Card>
    )}
  </div>
}
