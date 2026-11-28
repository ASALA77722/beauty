import React, { useEffect, useMemo, useState } from 'react'
import { LayoutDashboard, Compass, CandlestickChart, Radar as RadarIcon, BrainCircuit, Fish, History, Newspaper, Map as MapIcon, Dna, ShieldAlert, Wallet, CalendarDays, LifeBuoy, User, Settings as SettingsIcon, ShieldCheck, Search, Menu, X, Zap } from 'lucide-react'
import Dashboard from './grito/pages/Dashboard'
import Explorer from './grito/pages/Explorer'
import CoinDetail from './grito/pages/CoinDetail'
import { Radar, Intelligence, Whales, Replay, News, MarketMap, DNA, Scam, Calendar } from './grito/pages/Tools'
import Portfolio from './grito/pages/Portfolio'
import { Support, Account, Admin, Settings } from './grito/pages/System'
import { t, LANGS } from './grito/i18n'
import { api } from './grito/api'
import { fmtUSD, fmtPct, pctClass } from './grito/utils'

const NAV = [
  { id: 'dashboard', icon: LayoutDashboard }, { id: 'explorer', icon: Compass }, { id: 'charts', icon: CandlestickChart },
  { id: 'radar', icon: RadarIcon }, { id: 'intelligence', icon: BrainCircuit }, { id: 'whales', icon: Fish },
  { id: 'replay', icon: History }, { id: 'news', icon: Newspaper }, { id: 'marketmap', icon: MapIcon },
  { id: 'dna', icon: Dna }, { id: 'scam', icon: ShieldAlert }, { id: 'portfolio', icon: Wallet },
  { id: 'calendar', icon: CalendarDays }, { id: 'support', icon: LifeBuoy }, { id: 'account', icon: User },
  { id: 'admin', icon: ShieldCheck }, { id: 'settings', icon: SettingsIcon },
]

function Logo({ size = 40 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-label="GRITO"><rect width="64" height="64" rx="14" fill="#09090b" stroke="#27272a" /><path d="M14 44V20h6l12 16 12-16h6v24h-6V30L32 44 20 30v14z" fill="#fff" /><path d="M14 50h36" stroke="#10b981" strokeWidth="3" strokeLinecap="round" /></svg>
}

export default function App() {
  const [boot, setBoot] = useState(true)
  const [route, setRoute] = useState(() => location.hash.replace('#/', '') || 'dashboard')
  const [coinId, setCoinId] = useState(null)
  const [lang, setLang] = useState(() => localStorage.getItem('grito_lang') || 'fr')
  const [prefs, setPrefs] = useState(() => JSON.parse(localStorage.getItem('grito_prefs') || '{"reduceMotion":false,"contrast":false,"strongAccent":false}'))
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('grito_session') || 'null'))
  const [portfolio, setPortfolioState] = useState(() => JSON.parse(localStorage.getItem('grito_portfolio') || '{"cash":100000,"holdings":{}}'))
  const [menu, setMenu] = useState(false)
  const [ticker, setTicker] = useState([])
  const [trade, setTrade] = useState(null)

  useEffect(() => { const t = setTimeout(() => setBoot(false), 1100); return () => clearTimeout(t) }, [])
  useEffect(() => { localStorage.setItem('grito_lang', lang); document.documentElement.lang = lang; document.documentElement.dir = LANGS.find(l => l.code === lang)?.rtl ? 'rtl' : 'ltr' }, [lang])
  useEffect(() => { localStorage.setItem('grito_prefs', JSON.stringify(prefs)) }, [prefs])
  useEffect(() => { localStorage.setItem('grito_session', JSON.stringify(user)) }, [user])
  useEffect(() => { localStorage.setItem('grito_portfolio', JSON.stringify(portfolio)) }, [portfolio])
  useEffect(() => { api.markets(1, 15).then(r => setTicker(r.data)).catch(() => {}) }, [])
  useEffect(() => { const h = () => setRoute(location.hash.replace('#/', '') || 'dashboard'); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])

  const go = (r, id) => { if (id) setCoinId(id); location.hash = '/' + r; setRoute(r); setMenu(false); scrollTo({ top: 0 }) }
  const setPortfolio = p => setPortfolioState(p)
  const onTrade = (coin, side) => { setTrade({ coin, side }); go('portfolio') }

  const page = useMemo(() => {
    switch (route) {
      case 'explorer': return <Explorer go={go} />
      case 'coin': return coinId ? <CoinDetail id={coinId} go={go} onTrade={onTrade} /> : <Explorer go={go} />
      case 'charts': return <CoinDetail id={coinId || 'bitcoin'} go={go} onTrade={onTrade} />
      case 'radar': return <Radar go={go} />
      case 'intelligence': return <Intelligence go={go} />
      case 'whales': return <Whales />
      case 'replay': return <Replay go={go} />
      case 'news': return <News />
      case 'marketmap': return <MarketMap go={go} />
      case 'dna': return <DNA go={go} />
      case 'scam': return <Scam go={go} />
      case 'portfolio': return <Portfolio portfolio={portfolio} setPortfolio={setPortfolio} go={go} />
      case 'calendar': return <Calendar />
      case 'support': return <Support />
      case 'account': return <Account user={user} setUser={setUser} go={go} />
      case 'admin': return <Admin />
      case 'settings': return <Settings lang={lang} setLang={setLang} prefs={prefs} setPrefs={setPrefs} />
      default: return <Dashboard go={go} portfolio={portfolio} lang={lang} />
    }
  }, [route, coinId, portfolio, user, lang, prefs])

  if (boot) return <div className="grid min-h-screen place-items-center bg-zinc-950"><div className="flex flex-col items-center gap-5"><Logo size={72} /><p className="text-2xl font-light tracking-[0.4em] text-white">GRITO</p><div className="h-1 w-48 overflow-hidden rounded-full bg-zinc-800"><div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-500" /></div><p className="text-xs text-zinc-500">Chargement des marchés…</p></div></div>

  return <div className={`min-h-screen bg-zinc-950 text-zinc-200 ${prefs.reduceMotion ? 'reduce-motion' : ''} ${prefs.contrast ? 'contrast-boost' : ''}`}>
    <style>{`.btn-emerald{display:inline-flex;align-items:center;gap:.5rem;background:#10b981;color:#000;font-weight:600;padding:.65rem 1.4rem;border-radius:999px;font-size:.8rem;transition:.2s}.btn-emerald:hover{background:#34d399;transform:translateY(-1px)}.btn-emerald:active{transform:scale(.97)}.btn-ghost{display:inline-flex;align-items:center;gap:.5rem;border:1px solid rgba(255,255,255,.15);color:#d4d4d8;padding:.65rem 1.4rem;border-radius:999px;font-size:.8rem;transition:.2s}.btn-ghost:hover{border-color:#10b981;color:#fff}.btn-ghost:active{transform:scale(.97)}.field{background:#18181b;border:1px solid rgba(255,255,255,.12);border-radius:.75rem;padding:.65rem 1rem;font-size:.875rem;color:#fff;outline:none}.field:focus{border-color:#10b981}.reduce-motion *{animation-duration:.01ms!important;transition-duration:.01ms!important}.contrast-boost{--tw-text-opacity:1}.contrast-boost .text-zinc-500{color:#a1a1aa!important}.contrast-boost .text-zinc-400{color:#d4d4d8!important}@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.animate-fade-up{animation:fadeUp .5s cubic-bezier(.22,1,.36,1) both}`}</style>

    {/* Bandeau simulation */}
    <div className="bg-emerald-500 px-4 py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-black">{t(lang, 'simulation')}</div>

    {/* Ticker */}
    <div className="overflow-hidden border-b border-white/10 bg-black/60 py-2"><div className="flex w-max animate-[marquee_40s_linear_infinite] gap-8 whitespace-nowrap px-4" style={{ animation: prefs.reduceMotion ? 'none' : undefined }}>
      {ticker.map(c => <button key={c.id} onClick={() => go('coin', c.id)} className="text-xs text-zinc-400 hover:text-white">{c.symbol.toUpperCase()} <span className="text-white">{fmtUSD(c.current_price)}</span> <span className={pctClass(c.price_change_percentage_24h)}>{fmtPct(c.price_change_percentage_24h)}</span></button>)}
      {ticker.length === 0 && <span className="text-xs text-zinc-600">Connexion aux marchés…</span>}
    </div><style>{`@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style></div>

    <div className="flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-zinc-950/95 p-4 backdrop-blur transition-transform lg:static lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center gap-3 px-2"><Logo /><div><p className="text-lg font-light tracking-[0.3em] text-white">GRITO</p><p className="text-[10px] uppercase tracking-widest text-zinc-600">Financial Intelligence</p></div><button className="ml-auto lg:hidden" onClick={() => setMenu(false)}><X size={20} /></button></div>
        <nav className="space-y-1">{NAV.map(n => { const Icon = n.icon; const active = route === n.id || (n.id === 'charts' && route === 'coin'); return <button key={n.id} onClick={() => go(n.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? 'bg-emerald-500/15 text-emerald-300' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}><Icon size={18} className="shrink-0" />{t(lang, n.id)}</button> })}</nav>
        <div className="mt-6 rounded-xl border border-white/10 p-3 text-[11px] leading-relaxed text-zinc-500">{t(lang, 'disclaimer')}<br /><span className="text-emerald-400">{t(lang, 'live')}</span></div>
      </aside>
      {menu && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMenu(false)} />}

      {/* Main */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex items-center gap-3">
          <button className="lg:hidden" onClick={() => setMenu(true)}><Menu size={22} /></button>
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" /><input placeholder={t(lang, 'search')} className="field w-full !pl-9" onKeyDown={e => { if (e.key === 'Enter') { go('explorer') } }} /></div>
          <select value={lang} onChange={e => setLang(e.target.value)} className="field !w-auto">{LANGS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
          <button onClick={() => go('account')} className="btn-ghost !px-3"><User size={16} />{user ? user.name : 'Compte'}</button>
        </header>
        <div key={route} className="animate-fade-up">{page}</div>
        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-zinc-600">
          <p className="mb-2 flex items-center justify-center gap-2"><Zap size={14} className="text-emerald-500" /> GRITO — plateforme d'information et de simulation. Aucun conseil financier.</p>
          <p>Sources : CoinGecko · Alternative.me · CoinDesk · ForexFactory — chaque donnée affiche sa source et sa fraîcheur.</p>
        </footer>
      </main>
    </div>
  </div>
}
