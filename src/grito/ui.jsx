import React, { useEffect, useRef, useState } from 'react'
import { fmtUSD, fmtPct, pctClass } from './utils'
import { freshness } from './api'

export const Card = ({ title, right, children, className = '' }) => (
  <section className={`rounded-2xl border border-white/10 bg-zinc-900/70 backdrop-blur p-5 shadow-[0_20px_60px_-30px_rgba(0,0,0,.8)] ${className}`}>
    {title && <header className="mb-4 flex items-center justify-between gap-3"><h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-400">{title}</h3>{right}</header>}
    {children}
  </section>
)
export const Stat = ({ label, value, sub, className = '' }) => (
  <div className={`rounded-2xl border border-white/10 bg-zinc-900/70 p-5 ${className}`}>
    <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">{label}</p>
    <p className="mt-2 text-2xl font-light tracking-tight text-white">{value}</p>
    {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
  </div>
)
export const Fresh = ({ meta }) => { const f = freshness(meta); return <span className={`inline-flex items-center gap-1.5 text-[11px] ${f.ok ? 'text-emerald-400' : 'text-amber-400'}`}><span className={`h-1.5 w-1.5 rounded-full ${f.ok ? 'bg-emerald-400' : 'bg-amber-400'}`} />{f.label}{meta?.source ? ` · ${meta.source}` : ''}</span> }
export const Loading = ({ label = 'Chargement…' }) => <div className="flex flex-col items-center justify-center gap-4 py-20"><div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-500/20 border-t-emerald-400" /><p className="text-sm text-zinc-500">{label}</p></div>
export const ErrorBox = ({ error, retry }) => (
  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
    <p className="font-medium text-rose-300">Données indisponibles</p><p className="mt-1 text-sm text-zinc-400">{error}</p>
    <p className="mt-2 text-xs text-zinc-500">Aucune valeur n'est inventée. Vérifiez votre connexion ou le quota du fournisseur.</p>
    {retry && <button onClick={retry} className="btn-emerald mt-4">Réessayer</button>}
  </div>
)
export const Pending = ({ title, text }) => (
  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6">
    <p className="font-medium text-amber-300">{title}</p><p className="mt-1 text-sm text-zinc-400">{text}</p>
  </div>
)
export const CoinRow = ({ c, onOpen, rank }) => (
  <button onClick={() => onOpen?.(c)} className="group grid w-full grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/5 sm:grid-cols-[2.5rem_2fr_1fr_1fr_1fr_1fr]">
    <span className="text-sm text-zinc-500">{rank ?? c.market_cap_rank ?? '—'}</span>
    <span className="flex min-w-0 items-center gap-3">
      {c.image ? <img src={c.image} alt="" className="h-8 w-8 rounded-full" loading="lazy" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-zinc-800 text-xs font-bold text-emerald-400">{(c.symbol || '?')[0].toUpperCase()}</span>}
      <span className="min-w-0"><span className="block truncate font-medium text-white group-hover:text-emerald-300">{c.name}</span><span className="block text-xs uppercase text-zinc-500">{c.symbol}</span></span>
    </span>
    <span className="hidden text-right text-sm text-white sm:block">{fmtUSD(c.current_price)}</span>
    <span className={`hidden text-right text-sm sm:block ${pctClass(c.price_change_percentage_24h)}`}>{fmtPct(c.price_change_percentage_24h)}</span>
    <span className="hidden text-right text-sm text-zinc-400 sm:block">{fmtUSD(c.market_cap)}</span>
    <span className="text-right"><Spark data={c.sparkline_in_7d?.price} /></span>
  </button>
)
export function Spark({ data, w = 90, h = 28 }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current; if (!cv || !data?.length) return
    const ctx = cv.getContext('2d'); const min = Math.min(...data), max = Math.max(...data), rng = max - min || 1
    ctx.clearRect(0, 0, w, h); ctx.beginPath()
    data.forEach((v, i) => { const x = (i / (data.length - 1)) * w, y = h - ((v - min) / rng) * (h - 4) - 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
    ctx.strokeStyle = data[data.length - 1] >= data[0] ? '#34d399' : '#fb7185'; ctx.lineWidth = 1.5; ctx.stroke()
  }, [data])
  return data?.length ? <canvas ref={ref} width={w} height={h} className="ml-auto" /> : <span className="text-xs text-zinc-600">—</span>
}
export const useAsync = (fn, deps = []) => {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null })
  const load = () => { setState(s => ({ ...s, loading: true, error: null })); fn().then(r => setState({ data: r.data, meta: r, loading: false, error: null })).catch(e => setState({ data: null, meta: null, loading: false, error: e.message })) }
  useEffect(load, deps)
  return { ...state, retry: load }
}
export const Badge = ({ children, tone = 'zinc' }) => <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${tone === 'emerald' ? 'border-emerald-500/40 text-emerald-300' : tone === 'rose' ? 'border-rose-500/40 text-rose-300' : tone === 'amber' ? 'border-amber-500/40 text-amber-300' : 'border-white/15 text-zinc-400'}`}>{children}</span>
