import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Card, Stat, Fresh, Loading, ErrorBox, Pending, Badge, CoinRow } from '../ui'
import Chart from '../Chart'
import { fmtUSD, fmtPct, pctClass, correlation, volatility, rsi, sma, downloadCSV, shortAddr } from '../utils'

// ---------- RADAR ----------
export function Radar({ go }) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  const [newCoins, setNewCoins] = useState(null)
  useEffect(() => { api.markets(1, 100).then(r => setState({ data: r.data, meta: r, loading: false })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })); api.newCoins().then(r => setNewCoins(r.data)).catch(() => setNewCoins(null)) }, [])
  const d = state.data || []
  const signals = useMemo(() => {
    const out = []
    d.forEach(c => {
      const v = c.price_change_percentage_24h || 0, ratio = c.market_cap ? (c.total_volume || 0) / c.market_cap : 0
      if (Math.abs(v) >= 10) out.push({ c, type: Math.abs(v) >= 10 ? 'Variation inhabituelle' : '', val: fmtPct(v), cmp: 'seuil ±10 % (24 h)', conf: 'Élevée', time: new Date() })
      if (ratio > 0.5) out.push({ c, type: 'Volume inhabituel', val: `${(ratio * 100).toFixed(0)} % du cap`, cmp: 'volume/cap > 50 %', conf: 'Moyenne', time: new Date() })
      if (Math.abs(c.price_change_percentage_1h || 0) >= 5) out.push({ c, type: 'Mouvement rapide (1 h)', val: fmtPct(c.price_change_percentage_1h), cmp: 'seuil ±5 % (1 h)', conf: 'Élevée', time: new Date() })
    })
    return out.slice(0, 20)
  }, [d])
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">GRITO Radar</h1><p className="mt-1 text-sm text-zinc-500">Signaux calculés sur les données réelles · <Fresh meta={state.meta} /></p></div>
    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">Un signal n'est jamais une recommandation financière. Il décrit une anomalie statistique observée, avec sa source et son niveau de confiance.</p>
    {state.loading ? <Loading /> : state.error ? <ErrorBox error={state.error} retry={() => location.reload()} /> : <>
      <Card title={`Signaux détectés (${signals.length})`}><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase text-zinc-500"><th className="py-2">Heure</th><th>Actif</th><th>Type</th><th>Valeur</th><th>Comparaison</th><th>Source</th><th>Confiance</th></tr></thead><tbody>
        {signals.map((s, i) => <tr key={i} className="border-t border-white/5"><td className="py-2.5 text-zinc-500">{s.time.toLocaleTimeString('fr-FR')}</td><td><button className="text-emerald-300 hover:underline" onClick={() => go('coin', s.c.id)}>{s.c.name}</button></td><td className="text-zinc-300">{s.type}</td><td className={pctClass(s.c.price_change_percentage_24h)}>{s.val}</td><td className="text-zinc-500">{s.cmp}</td><td className="text-zinc-500">CoinGecko</td><td><Badge tone={s.conf === 'Élevée' ? 'emerald' : 'amber'}>{s.conf}</Badge></td></tr>)}
      </tbody></table>{signals.length === 0 && <p className="py-6 text-center text-sm text-zinc-500">Aucun signal au-dessus des seuils sur cette page.</p>}</div></Card>
      <Card title="Nouveaux tokens détectés (CoinGecko)"><div className="flex flex-wrap gap-2">{(newCoins || []).slice(0, 20).map(c => <button key={c.id} onClick={() => go('coin', c.id)} className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-zinc-300 hover:border-emerald-500/50">{c.name} <span className="text-xs uppercase text-zinc-500">{c.symbol}</span></button>)}{!newCoins && <p className="text-sm text-zinc-500">Liste indisponible.</p>}</div></Card>
    </>}
  </div>
}

// ---------- INTELLIGENCE ----------
export function Intelligence({ go }) {
  const [ids, setIds] = useState(['bitcoin', 'ethereum'])
  const [series, setSeries] = useState({})
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('grito_analysis') || '[]'))
  useEffect(() => { ids.forEach(id => api.chart(id, 90).then(r => setSeries(s => ({ ...s, [id]: r.data.prices.map(p => p[1]) }))).catch(() => {})) }, [ids.join(',')])
  const run = () => { const entry = { at: Date.now(), ids, note: 'Analyse générée sur données CoinGecko (90 j)' }; const h = [entry, ...history].slice(0, 20); setHistory(h); localStorage.setItem('grito_analysis', JSON.stringify(h)) }
  const vals = ids.map(id => series[id]).filter(Boolean)
  const corr = vals.length === 2 ? correlation(vals[0], vals[1]) : null
  const lastRsi = vals[0] ? rsi(vals[0]).slice(-1)[0] : null
  const ma = vals[0] ? sma(vals[0], 20).slice(-1)[0] : null
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">GRITO Intelligence</h1><p className="mt-1 text-sm text-zinc-500">Analyses explicables, calculées sur données réelles (CoinGecko, 90 jours). Chaque résultat cite sa source et sa formule.</p></div>
    <Card title="Configuration"><div className="flex flex-wrap gap-2">{['bitcoin', 'ethereum', 'solana', 'binancecoin'].map(id => <button key={id} onClick={() => setIds(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id].slice(-4))} className={`rounded-full px-4 py-1.5 text-sm capitalize ${ids.includes(id) ? 'bg-emerald-500 text-black' : 'border border-white/15 text-zinc-400'}`}>{id}</button>)}<button onClick={run} className="btn-emerald !py-1.5">Lancer l'analyse</button></div></Card>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Volatilité annualisée" value={vals[0] ? `${volatility(vals[0]).toFixed(1)} %` : '—'} sub="Écart-type des rendements log quotidiens × √365" />
      <Stat label="RSI (14) — dernier" value={lastRsi != null ? lastRsi.toFixed(1) : '—'} sub="Formule de Wilder, série 90 j" />
      <Stat label="MM20 — dernier prix vs MM" value={vals[0] && ma ? `${((vals[0].at(-1) / ma - 1) * 100).toFixed(2)} %` : '—'} sub="Moyenne mobile 20 périodes" />
      <Stat label="Corrélation" value={corr != null ? corr.toFixed(3) : '—'} sub={ids.length === 2 ? `${ids[0]} vs ${ids[1]} (Pearson, 90 j)` : 'Sélectionnez 2 actifs'} />
    </div>
    <Card title="Historique des analyses">{history.length ? history.map((h, i) => <p key={i} className="border-b border-white/5 py-2 text-sm text-zinc-400">{new Date(h.at).toLocaleString('fr-FR')} — {h.ids.join(', ')} · {h.note}</p>) : <p className="text-sm text-zinc-500">Aucune analyse lancée.</p>}</Card>
    <p className="text-xs text-zinc-600">Méthodologie : rendements log, RSI de Wilder, MM simple, corrélation de Pearson. Aucune prédiction, aucune recommandation.</p>
  </div>
}

// ---------- WHALE TRACKER ----------
export function Whales() {
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Whale Tracker</h1><p className="mt-1 text-sm text-zinc-500">Explorateur des grands mouvements publics on-chain.</p></div>
    <Pending title="Fournisseur en attente — aucune donnée affichée" text="Le flux Whale Alert nécessite une clé API (non configurée). Pour ne jamais inventer de transactions, aucun mouvement n'est présenté. Configurez la clé dans Support → API, puis ce module affichera : montants, réseaux, adresses publiques, hash, type de transfert, valeur estimée et horodatage. Aucune identité privée ne sera attribuée à une adresse sans source vérifiable." />
    <Card title="Ce qui sera affiché dès la connexion"><ul className="list-disc space-y-1 pl-5 text-sm text-zinc-400"><li>Transactions importantes avec hash et lien explorateur</li><li>Montants, réseau, type (exchange / wallet / inconnu)</li><li>Historique d'activité par adresse publique</li><li>Source et niveau de confiance par alerte</li></ul></Card>
  </div>
}

// ---------- REPLAY ----------
export function Replay({ go }) {
  const [id, setId] = useState('bitcoin')
  const [prices, setPrices] = useState([])
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => { api.chart(id, 365).then(r => { setPrices(r.data.prices); setIdx(0) }).catch(() => setPrices([])) }, [id])
  useEffect(() => { if (!playing) return; const t = setInterval(() => setIdx(i => (i + speed >= prices.length ? (setPlaying(false), i) : i + speed)), 120); return () => clearInterval(t) }, [playing, speed, prices.length])
  const shown = prices.slice(0, idx + 1)
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Market Replay</h1><p className="mt-1 text-sm text-zinc-500">Lecteur historique — uniquement les données réellement disponibles (CoinGecko, 365 j).</p></div>
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select value={id} onChange={e => setId(e.target.value)} className="field w-44"><option value="bitcoin">Bitcoin</option><option value="ethereum">Ethereum</option><option value="solana">Solana</option><option value="binancecoin">BNB</option></select>
        <button onClick={() => setPlaying(p => !p)} className="btn-emerald !py-2">{playing ? 'Pause' : 'Lecture'}</button>
        <button onClick={() => setIdx(i => Math.max(0, i - 10))} className="btn-ghost !py-2">−10</button>
        <button onClick={() => setIdx(i => Math.min(prices.length - 1, i + 10))} className="btn-ghost !py-2">+10</button>
        <select value={speed} onChange={e => setSpeed(Number(e.target.value))} className="field w-28"><option value={1}>×1</option><option value={3}>×3</option><option value={7}>×7</option><option value={20}>×20</option></select>
        <span className="text-sm text-zinc-400">{shown.length ? new Date(shown.at(-1)[0]).toLocaleDateString('fr-FR') : '—'} · {fmtUSD(shown.at(-1)?.[1])}</span>
      </div>
      <input type="range" min={0} max={Math.max(prices.length - 1, 0)} value={idx} onChange={e => setIdx(Number(e.target.value))} className="w-full accent-emerald-500" />
      <Chart prices={shown} type="line" height={360} />
      <p className="mt-2 text-xs text-zinc-600">Timeline : {prices.length} points. Les actualités de la période sont dans le News Center (classement chronologique).</p>
    </Card></div>
}

// ---------- NEWS ----------
export function News() {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  const [q, setQ] = useState(''); const [cat, setCat] = useState('Toutes'); const [favs, setFavs] = useState(() => JSON.parse(localStorage.getItem('grito_favs') || '[]'))
  const load = () => { setState({ data: null, meta: null, loading: true, error: null }); api.news().then(r => setState({ data: r.data, meta: r, loading: false })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })) }
  useEffect(load, [])
  const CATS = ['Toutes', 'Crypto', 'Bitcoin', 'Ethereum', 'DeFi', 'Blockchain', 'Économie', 'Finance', 'Banques centrales', 'Inflation', 'Réglementation', 'Technologie', 'Cybersécurité']
  const guessCat = n => { const s = (n.title + n.description).toLowerCase(); if (s.includes('bitcoin') || s.includes('btc')) return 'Bitcoin'; if (s.includes('ethereum') || s.includes('eth')) return 'Ethereum'; if (s.includes('defi')) return 'DeFi'; if (s.includes('inflation')) return 'Inflation'; if (s.includes('regulation') || s.includes('sec')) return 'Réglementation'; if (s.includes('hack') || s.includes('cyber')) return 'Cybersécurité'; return 'Crypto' }
  let items = (state.data || []).map(n => ({ ...n, cat: guessCat(n) }))
  if (cat !== 'Toutes') items = items.filter(n => n.cat === cat)
  if (q) items = items.filter(n => (n.title + n.description).toLowerCase().includes(q.toLowerCase()))
  const toggleFav = link => { const f = favs.includes(link) ? favs.filter(x => x !== link) : [...favs, link]; setFavs(f); localStorage.setItem('grito_favs', JSON.stringify(f)) }
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">News Center</h1><p className="mt-1 text-sm text-zinc-500">Agrégateur international — titres, sources et dates réels uniquement · <Fresh meta={state.meta} /></p></div>
    <div className="flex flex-col gap-3 sm:flex-row"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher dans les actualités…" className="field flex-1" /><select value={cat} onChange={e => setCat(e.target.value)} className="field sm:w-52">{CATS.map(c => <option key={c}>{c}</option>)}</select><button onClick={load} className="btn-ghost">Actualiser</button></div>
    {state.loading ? <Loading /> : state.error ? <ErrorBox error={state.error} retry={load} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((n, i) => <article key={i} className="group rounded-2xl border border-white/10 bg-zinc-900/70 p-5 transition hover:border-emerald-500/40">
        <div className="mb-3 flex items-center justify-between"><Badge tone="emerald">{n.cat}</Badge><button onClick={() => toggleFav(n.link)} className={favs.includes(n.link) ? 'text-amber-400' : 'text-zinc-600 hover:text-amber-400'}>★</button></div>
        <a href={n.link} target="_blank" rel="noreferrer" className="font-medium leading-snug text-white group-hover:text-emerald-300">{n.title}</a>
        <p className="mt-2 line-clamp-3 text-sm text-zinc-500">{n.description}</p>
        <p className="mt-3 text-xs text-zinc-600">{n.source} · {new Date(n.pubDate).toLocaleString('fr-FR')} · <a className="hover:underline" href={n.link} target="_blank" rel="noreferrer">Article original ↗</a></p>
      </article>)}
      {items.length === 0 && <p className="text-sm text-zinc-500">Aucune actualité ne correspond aux filtres.</p>}
    </div>}
    <Card title="NEWS IMPACT — corrélation temporelle (sans causalité)"><p className="text-sm text-zinc-400">Comparez l'heure de publication d'une actualité avec le mouvement du marché sur la même période dans le Market Replay. GRITO ne prétend jamais démontrer qu'une actualité a causé un mouvement.</p></Card>
  </div>
}

// ---------- MARKET MAP ----------
export function MarketMap({ go }) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  const [mode, setMode] = useState('mcap')
  useEffect(() => { api.markets(1, 100).then(r => setState({ data: r.data, meta: r, loading: false })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })) }, [])
  const d = state.data || []
  const size = c => mode === 'mcap' ? c.market_cap : c.total_volume
  const max = Math.max(...d.map(size), 1)
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Market Map</h1><p className="mt-1 text-sm text-zinc-500">Carte thermique pondérée par {mode === 'mcap' ? 'capitalisation' : 'volume'} · <Fresh meta={state.meta} /></p></div>
    <div className="flex gap-2"><button onClick={() => setMode('mcap')} className={`rounded-full px-4 py-1.5 text-sm ${mode === 'mcap' ? 'bg-emerald-500 text-black' : 'border border-white/15 text-zinc-400'}`}>Par capitalisation</button><button onClick={() => setMode('vol')} className={`rounded-full px-4 py-1.5 text-sm ${mode === 'vol' ? 'bg-emerald-500 text-black' : 'border border-white/15 text-zinc-400'}`}>Par volume</button></div>
    {state.loading ? <Loading /> : state.error ? <ErrorBox error={state.error} retry={() => location.reload()} /> : <div className="flex flex-wrap gap-1.5">
      {d.map(c => { const v = c.price_change_percentage_24h || 0; const a = Math.min(Math.abs(v) / 12, 1); const w = 60 + (size(c) / max) * 220; return <button key={c.id} onClick={() => go('coin', c.id)} title={`${c.name} · ${fmtUSD(c.current_price)} · ${fmtPct(v)}`} className="rounded-xl p-3 text-left text-white transition hover:scale-[1.03]" style={{ width: w, background: v >= 0 ? `rgba(16,185,129,${0.12 + a * 0.65})` : `rgba(244,63,94,${0.12 + a * 0.65})` }}><span className="block truncate font-semibold">{c.symbol}</span><span className="block text-xs opacity-80">{fmtPct(v)}</span><span className="block text-[11px] opacity-70">{fmtUSD(mode === 'mcap' ? c.market_cap : c.total_volume)}</span></button> })}
    </div>}
  </div>
}

// ---------- DNA + SCAM ----------
export function DNA({ go }) {
  const [id, setId] = useState('bitcoin'); const [coin, setCoin] = useState(null)
  useEffect(() => { api.coin(id).then(r => setCoin(r.data)).catch(() => setCoin(null)) }, [id])
  const c = coin || {}
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Crypto DNA</h1><p className="mt-1 text-sm text-zinc-500">Analyse détaillée des projets — uniquement les faits publiés par le fournisseur.</p></div>
    <select value={id} onChange={e => setId(e.target.value)} className="field w-52"><option value="bitcoin">Bitcoin</option><option value="ethereum">Ethereum</option><option value="solana">Solana</option><option value="chainlink">Chainlink</option><option value="uniswap">Uniswap</option></select>
    {coin ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Stat label="Origine / lancement" value={c.genesis_date || 'Non renseignée'} sub="Date de genèse (CoinGecko)" />
      <Stat label="Catégories" value={(c.categories || []).slice(0, 3).join(', ') || '—'} sub="Classification fournisseur" />
      <Stat label="Développeurs" value={fmtNum(c.developer_data?.forks)} sub="forks GitHub (CoinGecko)" />
      <Stat label="Communauté" value={fmtNum(c.community_data?.twitter_followers)} sub="abonnés Twitter" />
      <Stat label="Documentation" value={c.links?.homepage?.[0] ? 'Site officiel ↗' : '—'} sub={c.links?.homepage?.[0] || ''} />
      <Stat label="Audits" value="Non vérifiés ici" sub="Aucun audit n'est affirmé sans source — vérifiez les liens officiels" />
      <Card className="sm:col-span-2 xl:col-span-3"><p className="text-sm leading-relaxed text-zinc-400">{(c.description?.en || 'Description indisponible.').replace(/<[^>]+>/g, '').slice(0, 1500)}</p></Card>
    </div> : <Loading />}
  </div>
}

export function Scam({ go }) {
  const [id, setId] = useState('bitcoin'); const [coin, setCoin] = useState(null)
  useEffect(() => { api.coin(id).then(r => setCoin(r.data)).catch(() => setCoin(null)) }, [id])
  const c = coin; const m = c?.market_data || {}
  const contracts = Object.entries(c?.contract_address || {}).filter(([, v]) => v)
  const ratio = m.market_cap?.usd ? (m.total_volume?.usd || 0) / m.market_cap.usd : null
  const checks = [
    { label: 'Contrat publié par le fournisseur', status: contracts.length ? 'Vérifié (présent)' : 'Incertain — aucun contrat publié', tone: contracts.length ? 'emerald' : 'amber' },
    { label: 'Création de nouveaux tokens (mint)', status: 'Non vérifiable via cette API — consultez l\'explorateur on-chain', tone: 'amber' },
    { label: 'Gel des transferts (freeze)', status: 'Non vérifiable via cette API', tone: 'amber' },
    { label: 'Concentration des détenteurs', status: 'Non exposée par CoinGecko — explorateur on-chain requis', tone: 'amber' },
    { label: 'Liquidité (volume/cap)', status: ratio != null ? `${(ratio * 100).toFixed(1)} % — ${ratio > 0.05 ? 'liquidité apparente correcte' : 'liquidité faible, prudence'}` : 'Inconnue', tone: ratio != null && ratio > 0.05 ? 'emerald' : 'amber' },
    { label: 'Historique du contrat', status: c?.genesis_date ? `Genèse : ${c.genesis_date}` : 'Non renseigné', tone: 'zinc' },
    { label: 'Informations du projet', status: c?.links?.homepage?.[0] ? 'Site officiel présent' : 'Site officiel absent — signal de risque', tone: c?.links?.homepage?.[0] ? 'emerald' : 'rose' },
  ]
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Scam Signals</h1><p className="mt-1 text-sm text-zinc-500">Outil pédagogique — distingue faits vérifiés et signaux incertains. GRITO ne garantit jamais qu'un token est sans danger.</p></div>
    <select value={id} onChange={e => setId(e.target.value)} className="field w-52"><option value="bitcoin">Bitcoin</option><option value="ethereum">Ethereum</option><option value="solana">Solana</option><option value="pepe">Pepe</option><option value="dogecoin">Dogecoin</option></select>
    {coin ? <Card title={`Vérifications — ${c.name} (${c.symbol})`}><div className="space-y-3">{checks.map((k, i) => <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3"><span className="text-sm text-zinc-300">{k.label}</span><Badge tone={k.tone}>{k.status}</Badge></div>)}</div>
      <p className="mt-4 text-xs text-zinc-600">Sources : CoinGecko (contrats, site, genèse, volume). Les vérifications on-chain (mint, freeze, détenteurs) exigent un explorateur de blockchain — liens depuis la fiche actif.</p></Card> : <Loading />}
  </div>
}

// ---------- CALENDAR ----------
export function Calendar() {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  useEffect(() => { api.calendar().then(r => setState({ data: r.data, meta: r, loading: false })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })) }, [])
  const evts = Array.isArray(state.data) ? state.data : state.data?.thisweek || []
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Calendrier économique</h1><p className="mt-1 text-sm text-zinc-500">Événements mondiaux — jamais inventés · <Fresh meta={state.meta} /></p></div>
    {state.loading ? <Loading /> : !evts.length ? <Pending title="Calendrier indisponible" text="Le flux ForexFactory n'a pas répondu. Aucun événement n'est affiché plutôt que d'en inventer. Réessayez plus tard." /> : <Card title="Événements de la semaine"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase text-zinc-500"><th className="py-2">Date</th><th>Devise</th><th>Événement</th><th>Impact</th><th>Prévision</th><th>Réel</th></tr></thead><tbody>
      {evts.slice(0, 40).map((e, i) => <tr key={i} className="border-t border-white/5"><td className="py-2.5 text-zinc-500">{e.date || e.time || '—'}</td><td className="text-zinc-300">{e.currency || e.country || '—'}</td><td className="text-zinc-200">{e.title || e.event || '—'}</td><td><Badge tone={e.impact === 'High' ? 'rose' : e.impact === 'Medium' ? 'amber' : 'zinc'}>{e.impact || '—'}</Badge></td><td className="text-zinc-500">{e.forecast || '—'}</td><td className="text-zinc-300">{e.actual || '—'}</td></tr>)}
    </tbody></table></div></Card>}
  </div>
}
