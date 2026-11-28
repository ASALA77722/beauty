import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { Card, Stat, Fresh, Loading, ErrorBox, CoinRow, Badge } from '../ui'
import { fmtUSD, fmtPct, pctClass } from '../utils'

const WIDGETS = [
  { id: 'kpi', label: 'Indicateurs globaux' }, { id: 'perf', label: 'Performances principaux actifs' },
  { id: 'gainers', label: 'Plus fortes hausses' }, { id: 'losers', label: 'Plus fortes baisses' },
  { id: 'popular', label: 'Cryptomonnaies populaires' }, { id: 'new', label: 'Nouveaux actifs' },
  { id: 'news', label: 'Actualités importantes' }, { id: 'heatmap', label: 'Carte thermique' },
  { id: 'trends', label: 'Indicateurs de tendance' }, { id: 'portfolio', label: 'Résumé portefeuille virtuel' },
  { id: 'activity', label: 'Activité récente du marché' },
]
export const DEFAULT_ORDER = WIDGETS.map(w => w.id)

export default function Dashboard({ go, portfolio, lang }) {
  const [order, setOrder] = useState(() => JSON.parse(localStorage.getItem('grito_widgets') || 'null') || DEFAULT_ORDER)
  const [hidden, setHidden] = useState(() => JSON.parse(localStorage.getItem('grito_hidden') || '[]'))
  const [markets, setMarkets] = useState({ data: null, meta: null, loading: true, error: null })
  const [global, setGlobal] = useState({ data: null, meta: null })
  const [fg, setFg] = useState(null)
  const [trending, setTrending] = useState(null)
  const [news, setNews] = useState(null)
  const [customizing, setCustomizing] = useState(false)

  const load = () => {
    setMarkets({ data: null, meta: null, loading: true, error: null })
    api.markets(1, 50).then(r => setMarkets({ data: r.data, meta: r, loading: false })).catch(e => setMarkets({ data: null, meta: null, loading: false, error: e.message }))
    api.global().then(r => setGlobal({ data: r.data, meta: r })).catch(() => {})
    api.fearGreed().then(r => setFg(r.data)).catch(() => {})
    api.trending().then(r => setTrending(r.data)).catch(() => {})
    api.news().then(r => setNews(r.data)).catch(() => setNews([]))
  }
  useEffect(load, [])
  useEffect(() => { localStorage.setItem('grito_widgets', JSON.stringify(order)); localStorage.setItem('grito_hidden', JSON.stringify(hidden)) }, [order, hidden])

  const move = (id, dir) => setOrder(o => { const i = o.indexOf(id), j = i + dir; if (j < 0 || j >= o.length) return o; const n = [...o]; [n[i], n[j]] = [n[j], n[i]]; return n })
  const toggle = id => setHidden(h => h.includes(id) ? h.filter(x => x !== id) : [...h, id])

  const d = markets.data || []
  const sorted24 = [...d].sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0))
  const g = global.data?.data
  const fgVal = fg?.data?.[0]

  const widgets = {
    kpi: <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Capitalisation totale" value={fmtUSD(g?.market_cap?.usd)} sub={<Fresh meta={global.meta} />} />
      <Stat label="Volume global (24 h)" value={fmtUSD(g?.market_cap_change_percentage_24h != null ? g.total_volume?.usd : null)} sub={<Fresh meta={global.meta} />} />
      <Stat label="Actifs suivis (page 1/50)" value={d.length ? `${d.length} actifs · rang max ${Math.max(...d.map(c => c.market_cap_rank || 0))}` : '—'} sub="Catalogue complet : Explorateur (pagination)" />
      <Stat label="Dominance BTC / ETH" value={g ? `${g.market_cap_percentage?.btc?.toFixed(1)} % / ${g.market_cap_percentage?.eth?.toFixed(1)} %` : '—'} sub={<Fresh meta={global.meta} />} />
      <Stat label="Fear & Greed" value={fgVal ? `${fgVal.value} — ${fgVal.value_classification}` : 'Indisponible'} sub="Source : Alternative.me" />
      <Stat label="Actifs en hausse (24 h)" value={d.length ? `${d.filter(c => (c.price_change_percentage_24h || 0) > 0).length} / ${d.length}` : '—'} sub="Sur les 50 premiers par capitalisation" />
      <Stat label="Variation marché (24 h)" value={fmtPct(g?.market_cap_change_percentage_24h)} sub={<Fresh meta={global.meta} />} />
      <Stat label="Tendance" value={g?.market_cap_change_percentage_24h >= 0 ? 'Haussière' : 'Baissière'} sub="Basée sur la variation globale 24 h" />
    </div>,
    perf: <Card title="Performances des principaux actifs" right={<button className="text-xs text-emerald-400 hover:underline" onClick={() => go('explorer')}>Tout voir →</button>}>
      {d.slice(0, 8).map((c, i) => <CoinRow key={c.id} c={c} rank={i + 1} onOpen={x => go('coin', x.id)} />)}
    </Card>,
    gainers: <Card title="Plus fortes hausses (24 h)"><div className="space-y-1">{sorted24.slice(0, 5).map(c => <CoinRow key={c.id} c={c} onOpen={x => go('coin', x.id)} />)}</div></Card>,
    losers: <Card title="Plus fortes baisses (24 h)"><div className="space-y-1">{[...sorted24].reverse().slice(0, 5).map(c => <CoinRow key={c.id} c={c} onOpen={x => go('coin', x.id)} />)}</div></Card>,
    popular: <Card title="Cryptomonnaies populaires (recherche)"><div className="flex flex-wrap gap-2">{trending?.coins?.map(t => <button key={t.item.id} onClick={() => go('coin', t.item.id)} className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-zinc-300 transition hover:border-emerald-500/50 hover:text-white"><img src={t.item.thumb} alt="" className="h-5 w-5 rounded-full" />{t.item.name} <span className="text-xs text-zinc-500">#{t.item.market_cap_rank}</span></button>) || <p className="text-sm text-zinc-500">Indisponible</p>}</div></Card>,
    new: <Card title="Nouveaux actifs détectés"><p className="text-sm text-zinc-400">Les nouveaux listings sont détectés dans le <button className="text-emerald-400 hover:underline" onClick={() => go('radar')}>GRITO Radar</button> (nouveaux tokens / pools). La liste complète des actifs est paginée dans l'Explorateur — aucun catalogue tronqué à 100/500.</p></Card>,
    news: <Card title="Actualités importantes" right={<button className="text-xs text-emerald-400 hover:underline" onClick={() => go('news')}>News Center →</button>}><div className="space-y-3">{(news || []).slice(0, 4).map((n, i) => <a key={i} href={n.link} target="_blank" rel="noreferrer" className="block text-sm text-zinc-300 hover:text-emerald-300">{n.title}<span className="block text-xs text-zinc-600">{n.source} · {new Date(n.pubDate).toLocaleString('fr-FR')}</span></a>)}{news?.length === 0 && <p className="text-sm text-zinc-500">Flux indisponible pour le moment.</p>}</div></Card>,
    heatmap: <Card title="Carte thermique (top 20)"><div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">{d.slice(0, 20).map(c => { const v = c.price_change_percentage_24h || 0; const a = Math.min(Math.abs(v) / 10, 1); return <button key={c.id} onClick={() => go('coin', c.id)} title={`${c.name} ${fmtPct(v)}`} className="rounded-lg p-2 text-left text-[11px] font-medium text-white" style={{ background: v >= 0 ? `rgba(16,185,129,${0.15 + a * 0.6})` : `rgba(244,63,94,${0.15 + a * 0.6})` }}>{c.symbol}<span className="block opacity-80">{fmtPct(v)}</span></button> })}</div></Card>,
    trends: <Card title="Indicateurs de tendance"><p className="text-sm text-zinc-400">Dominance BTC : <b className="text-white">{g?.market_cap_percentage?.btc?.toFixed(2)} %</b> · Dominance ETH : <b className="text-white">{g?.market_cap_percentage?.eth?.toFixed(2)} %</b> · Variation globale 24 h : <span className={pctClass(g?.market_cap_change_percentage_24h)}>{fmtPct(g?.market_cap_change_percentage_24h)}</span></p><p className="mt-2 text-xs text-zinc-500">Détail des indicateurs (RSI, MACD, Bollinger, corrélations) dans GRITO Intelligence.</p></Card>,
    portfolio: <Card title="Résumé du portefeuille virtuel" right={<button className="text-xs text-emerald-400 hover:underline" onClick={() => go('portfolio')}>Ouvrir →</button>}><p className="text-sm text-zinc-400">Solde fictif : <b className="text-white">{fmtUSD(portfolio?.cash ?? 100000)}</b> · Positions : <b className="text-white">{Object.keys(portfolio?.holdings || {}).length}</b></p><p className="mt-1 text-xs text-amber-400">100 % simulation — aucun argent réel.</p></Card>,
    activity: <Card title="Activité récente du marché"><div className="space-y-2 text-sm text-zinc-400">{sorted24.slice(0, 4).map(c => <p key={c.id}><span className="text-white">{c.symbol}</span> <span className={pctClass(c.price_change_percentage_24h)}>{fmtPct(c.price_change_percentage_24h)}</span> sur 24 h · volume {fmtUSD(c.total_volume)}</p>)}</div></Card>,
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-light tracking-tight text-white">Tableau de bord</h1><p className="mt-1 text-sm text-zinc-500">Vue d'ensemble du marché — <Fresh meta={markets.meta} /></p></div>
      <div className="flex gap-2">
        <button onClick={load} className="btn-ghost">Actualiser</button>
        <button onClick={() => setCustomizing(c => !c)} className="btn-ghost">{customizing ? 'Terminer' : 'Personnaliser les widgets'}</button>
      </div>
    </div>
    {customizing && <Card title="Personnalisation — ordre et visibilité"><div className="space-y-2">{order.map((id, i) => <div key={id} className="flex items-center gap-3 rounded-lg border border-white/10 px-3 py-2 text-sm"><span className="text-zinc-500">{i + 1}</span><span className="flex-1 text-zinc-200">{WIDGETS.find(w => w.id === id)?.label}</span><button onClick={() => move(id, -1)} className="px-2 text-zinc-400 hover:text-white">↑</button><button onClick={() => move(id, 1)} className="px-2 text-zinc-400 hover:text-white">↓</button><button onClick={() => toggle(id)} className={`text-xs ${hidden.includes(id) ? 'text-rose-400' : 'text-emerald-400'}`}>{hidden.includes(id) ? 'Masqué' : 'Visible'}</button></div>)}</div></Card>}
    {markets.loading ? <Loading /> : markets.error ? <ErrorBox error={markets.error} retry={load} /> : order.filter(id => !hidden.includes(id)).map(id => <div key={id} className="animate-fade-up">{widgets[id]}</div>)}
  </div>
}
