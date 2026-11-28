import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { Card, Stat, Fresh, Loading, ErrorBox, Badge } from '../ui'
import Chart, { IndicatorPanel } from '../Chart'
import { fmtUSD, fmtNum, fmtPct, pctClass, shortAddr } from '../utils'

const TABS = ['Présentation', 'Graphique', 'Offre & Tokenomics', 'Réseaux & Contrat', 'Écosystème', 'Actualités & Événements', 'Risques & Sources']

export default function CoinDetail({ id, go, onTrade }) {
  const [coin, setCoin] = useState({ data: null, meta: null, loading: true, error: null })
  const [chart, setChart] = useState(null)
  const [ohlc, setOhlc] = useState(null)
  const [days, setDays] = useState(30)
  const [type, setType] = useState('candles')
  const [inds, setInds] = useState(['ma20'])
  const [tab, setTab] = useState('Présentation')

  useEffect(() => { api.coin(id).then(r => setCoin({ data: r.data, meta: r, loading: false })).catch(e => setCoin({ data: null, meta: null, loading: false, error: e.message })) }, [id])
  useEffect(() => { api.chart(id, days, days <= 1 ? 'hourly' : 'daily').then(r => setChart(r.data)).catch(() => setChart(null)); api.ohlc(id, days).then(r => setOhlc(r.data)).catch(() => setOhlc(null)) }, [id, days])

  if (coin.loading) return <Loading />
  if (coin.error) return <ErrorBox error={coin.error} retry={() => location.reload()} />
  const c = coin.data, m = c.market_data || {}
  const prices = chart?.prices || []
  const desc = c.description?.en || c.description?.fr || 'Description non disponible auprès du fournisseur.'
  const links = c.links || {}
  const contracts = Object.entries(c.contract_address || {}).filter(([, v]) => v)

  return <div className="space-y-5">
    <button onClick={() => go('explorer')} className="text-sm text-zinc-400 hover:text-white">← Explorateur</button>
    <div className="flex flex-wrap items-center gap-4">
      {c.image?.large && <img src={c.image.large} alt="" className="h-14 w-14 rounded-2xl" />}
      <div className="flex-1"><h1 className="text-3xl font-light text-white">{c.name} <span className="text-lg uppercase text-zinc-500">{c.symbol}</span></h1>
        <p className="text-sm text-zinc-500">Rang #{c.market_cap_rank} · ID unique : <code className="text-zinc-400">{c.id}</code> · <Fresh meta={coin.meta} /></p></div>
      <div className="text-right"><p className="text-3xl font-light text-white">{fmtUSD(m.current_price?.usd)}</p><p className={pctClass(m.price_change_percentage_24h)}>{fmtPct(m.price_change_percentage_24h)} (24 h)</p></div>
    </div>
    <div className="flex flex-wrap gap-2">{(c.categories || []).map(x => <Badge key={x}>{x}</Badge>)}</div>
    <div className="flex flex-wrap gap-2">
      <button onClick={() => onTrade?.(c, 'buy')} className="btn-emerald">Acheter (simulation)</button>
      <button onClick={() => onTrade?.(c, 'sell')} className="btn-ghost">Vendre (simulation)</button>
      <a href={links.homepage?.[0]} target="_blank" rel="noreferrer" className="btn-ghost">Site officiel</a>
      {links.blockchain_site?.[0] && <a href={links.blockchain_site[0]} target="_blank" rel="noreferrer" className="btn-ghost">Explorateur on-chain</a>}
    </div>

    <div className="flex flex-wrap gap-1 border-b border-white/10">{TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2.5 text-sm transition ${tab === t ? 'border-b-2 border-emerald-400 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>{t}</button>)}</div>

    {tab === 'Présentation' && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Capitalisation" value={fmtUSD(m.market_cap?.usd)} sub={`Rang #${c.market_cap_rank}`} />
      <Stat label="Volume (24 h)" value={fmtUSD(m.total_volume?.usd)} />
      <Stat label="Offre circulante" value={fmtNum(m.circulating_supply)} sub={`Max : ${fmtNum(m.max_supply)}`} />
      <Stat label="Plus haut historique" value={fmtUSD(m.ath?.usd)} sub={m.ath_date ? new Date(m.ath_date).toLocaleDateString('fr-FR') : ''} />
      <Card className="sm:col-span-2 xl:col-span-4"><p className="text-sm leading-relaxed text-zinc-400">{desc.replace(/<[^>]+>/g, '').slice(0, 2000)}</p></Card>
    </div>}

    {tab === 'Graphique' && <Card title="Graphique professionnel" right={<Fresh meta={coin.meta} />}>
      <div className="mb-4 flex flex-wrap gap-2">
        {[1, 7, 30, 90, 365].map(d => <button key={d} onClick={() => setDays(d)} className={`rounded-full px-3 py-1 text-xs ${days === d ? 'bg-emerald-500 text-black' : 'border border-white/15 text-zinc-400'}`}>{d} j</button>)}
        <button onClick={() => setType(t => t === 'candles' ? 'line' : 'candles')} className="btn-ghost !py-1 !text-xs">{type === 'candles' ? 'Chandeliers' : 'Courbe'}</button>
        {['ma20', 'ma50', 'bollinger'].map(i => <button key={i} onClick={() => setInds(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i])} className={`rounded-full px-3 py-1 text-xs ${inds.includes(i) ? 'bg-amber-500 text-black' : 'border border-white/15 text-zinc-400'}`}>{i.toUpperCase()}</button>)}
      </div>
      <Chart ohlc={ohlc} prices={prices} type={type} indicators={inds} />
      <div className="mt-4"><IndicatorPanel prices={prices} /></div>
      <p className="mt-3 text-xs text-zinc-600">Chandeliers : endpoint OHLC CoinGecko. Si indisponible, la courbe (market_chart) est affichée. Aucun indicateur inventé.</p>
    </Card>}

    {tab === 'Offre & Tokenomics' && <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Offre circulante" value={fmtNum(m.circulating_supply)} /><Stat label="Offre totale" value={fmtNum(m.total_supply)} /><Stat label="Offre maximale" value={fmtNum(m.max_supply)} />
      <Stat label="Liquidité (proxy volume/cap)" value={m.market_cap?.usd ? `${((m.total_volume?.usd || 0) / m.market_cap.usd * 100).toFixed(1)} %` : '—'} sub="Ratio volume 24 h / capitalisation (fourni par CoinGecko)" />
      <Stat label="Détenteurs" value="Non exposé par l'API" sub="Voir explorateur on-chain (lien ci-dessus)" />
      <Stat label="Communauté" value={fmtNum(c.community_data?.twitter_followers)} sub="abonnés Twitter (CoinGecko)" />
    </div>}

    {tab === 'Réseaux & Contrat' && <Card title="Contrats par réseau (identité = id + contrat, jamais le symbole seul)">
      {contracts.length ? contracts.map(([net, addr]) => <div key={net} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 py-3 text-sm"><span className="capitalize text-zinc-300">{net}</span><code className="text-xs text-emerald-300">{shortAddr(addr)}</code><a className="text-xs text-zinc-500 hover:text-white" href={links.blockchain_site?.[0]} target="_blank" rel="noreferrer">Vérifier ↗</a></div>) : <p className="text-sm text-zinc-500">Aucun contrat publié par le fournisseur (actif natif ou non renseigné).</p>}
    </Card>}

    {tab === 'Écosystème' && <Card title="Écosystème & plateformes"><p className="text-sm text-zinc-400">Catégories : {(c.categories || []).join(', ') || '—'}</p><p className="mt-2 text-sm text-zinc-400">Plateformes de référencement : voir l'onglet Sources (tickers CoinGecko).</p><div className="mt-3 flex flex-wrap gap-2">{(c.tickers || []).slice(0, 12).map((t, i) => <Badge key={i}>{t.market?.name} · {t.base}/{t.target}</Badge>)}</div></Card>}

    {tab === 'Actualités & Événements' && <Card title="Actualités"><p className="text-sm text-zinc-400">Les actualités par actif ne sont pas exposées par l'API publique CoinGecko. Consultez le <button className="text-emerald-400 hover:underline" onClick={() => go('news')}>News Center</button> (agrégateur international) et le calendrier économique.</p></Card>}

    {tab === 'Risques & Sources' && <Card title="Risques & sources"><p className="text-sm text-zinc-400">Source : CoinGecko (API publique), horodatage : <Fresh meta={coin.meta} />. Les crypto-actifs sont volatils et risqués. GRITO ne fournit aucun conseil financier et ne garantit la sécurité d'aucun token — voir l'outil Scam Signals pour une analyse pédagogique des signaux.</p></Card>}
  </div>
}
