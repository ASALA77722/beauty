import React, { useEffect, useRef } from 'react'
import { createChart } from 'lightweight-charts'
import { sma, bollinger, macd, rsi } from './utils'

// Graphique professionnel : chandeliers (OHLC réel) ou courbe, MA, Bollinger, RSI, MACD.
export default function Chart({ ohlc, prices, type = 'candles', indicators = [], height = 420 }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current) return
    const chart = createChart(ref.current, { layout: { background: { color: 'transparent' }, textColor: '#a1a1aa', fontFamily: 'Inter, system-ui' }, grid: { vertLines: { color: 'rgba(255,255,255,.05)' }, horzLines: { color: 'rgba(255,255,255,.05)' } }, rightPriceScale: { borderColor: 'rgba(255,255,255,.1)' }, timeScale: { borderColor: 'rgba(255,255,255,.1)', timeVisible: true }, height, autoSize: true })
    const toTime = ts => Math.floor(ts / 1000)
    if (type === 'candles' && ohlc?.length) {
      const s = chart.addCandlestickSeries({ upColor: '#10b981', downColor: '#f43f5e', wickUpColor: '#10b981', wickDownColor: '#f43f5e', borderVisible: false })
      const seen = new Set()
      s.setData(ohlc.filter(d => { const t = toTime(d[0]); if (seen.has(t)) return false; seen.add(t); return true }).map(d => ({ time: toTime(d[0]), open: d[1], high: d[2], low: d[3], close: d[4] })))
    } else if (prices?.length) {
      const s = chart.addLineSeries({ color: '#10b981', lineWidth: 2, priceFormat: { type: 'price', precision: 2, minMove: 0.01 } })
      const seen = new Set()
      s.setData(prices.filter(p => { const t = toTime(p[0]); if (seen.has(t)) return false; seen.add(t); return true }).map(p => ({ time: toTime(p[0]), value: p[1] })))
    }
    const vals = prices?.map(p => p[1]) || ohlc?.map(d => d[4]) || []
    const times = (prices || ohlc || []).map(p => toTime(p[0]))
    const addLine = (series, color, width = 1) => { const s = chart.addLineSeries({ color, lineWidth: width, priceLineVisible: false, lastValueVisible: false }); s.setData(series.map((v, i) => ({ time: times[i], value: v })).filter(d => d.value != null)); return s }
    if (indicators.includes('ma20') && vals.length > 20) addLine(sma(vals, 20), '#f59e0b')
    if (indicators.includes('ma50') && vals.length > 50) addLine(sma(vals, 50), '#38bdf8')
    if (indicators.includes('bollinger') && vals.length > 20) { const b = bollinger(vals); addLine(b.upper, 'rgba(167,139,250,.7)'); addLine(b.lower, 'rgba(167,139,250,.7)') }
    chart.timeScale().fitContent()
    const ro = new ResizeObserver(() => chart.applyOptions({ width: ref.current.clientWidth })); ro.observe(ref.current)
    return () => { ro.disconnect(); chart.remove() }
  }, [ohlc, prices, type, indicators, height])
  return <div ref={ref} className="w-full" style={{ height }} />
}

export function IndicatorPanel({ prices }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current || !prices?.length) return
    const vals = prices.map(p => p[1]); const times = prices.map(p => Math.floor(p[0] / 1000))
    const chart = createChart(ref.current, { layout: { background: { color: 'transparent' }, textColor: '#a1a1aa' }, grid: { vertLines: { color: 'rgba(255,255,255,.05)' }, horzLines: { color: 'rgba(255,255,255,.05)' } }, height: 180, autoSize: true })
    const r = rsi(vals); const s = chart.addLineSeries({ color: '#f59e0b', lineWidth: 1, priceLineVisible: false })
    s.setData(r.map((v, i) => ({ time: times[i + 14], value: v })).filter(d => d.time))
    const m = macd(vals); const ms = chart.addLineSeries({ color: '#38bdf8', lineWidth: 1, priceLineVisible: false })
    ms.setData(m.line.map((v, i) => ({ time: times[i], value: v })))
    chart.timeScale().fitContent()
    return () => chart.remove()
  }, [prices])
  return <div><p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-zinc-500">RSI (14) · MACD (12,26,9) — formules standard, calculées sur les données affichées</p><div ref={ref} style={{ height: 180 }} /></div>
}
