// GRITO — utilitaires : formatage, indicateurs techniques (formules standard, jamais inventés).
export const fmtUSD = (n, d = 2) => n == null || isNaN(n) ? '—' : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: Math.abs(n) < 1 ? 6 : d }).format(n)
export const fmtNum = n => n == null || isNaN(n) ? '—' : new Intl.NumberFormat('fr-FR', { notation: n >= 1e9 ? 'compact' : 'standard', maximumFractionDigits: 2 }).format(n)
export const fmtPct = n => n == null || isNaN(n) ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(2)} %`
export const pctClass = n => n == null ? 'text-zinc-400' : n >= 0 ? 'text-emerald-400' : 'text-rose-400'
export const timeAgo = ts => { const s = (Date.now() - ts) / 1000; if (s < 60) return 'à l\'instant'; if (s < 3600) return `il y a ${Math.floor(s / 60)} min`; if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`; return `il y a ${Math.floor(s / 86400)} j` }
export const shortAddr = a => a ? `${a.slice(0, 8)}…${a.slice(-6)}` : '—'

export function sma(values, period) {
  if (values.length < period) return []
  return values.map((_, i) => i < period - 1 ? null : values.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period)
}
export function rsi(values, period = 14) {
  if (values.length < period + 1) return []
  const out = []
  for (let i = period; i < values.length; i++) {
    let g = 0, l = 0
    for (let j = i - period + 1; j <= i; j++) { const d = values[j] - values[j - 1]; d >= 0 ? g += d : l -= d }
    const rs = l === 0 ? 100 : g / l
    out.push(100 - 100 / (1 + rs))
  }
  return out
}
export function macd(values, fast = 12, slow = 26, signal = 9) {
  const ema = (arr, p) => { const k = 2 / (p + 1); const o = []; let prev = arr.slice(0, p).reduce((a, b) => a + b, 0) / p; arr.forEach((v, i) => { prev = i === 0 ? v : v * k + prev * (1 - k); o.push(prev) }); return o }
  const f = ema(values, fast), s = ema(values, slow)
  const line = values.map((_, i) => f[i] - s[i])
  const sig = ema(line, signal)
  return { line, signal: sig, hist: line.map((v, i) => v - sig[i]) }
}
export function bollinger(values, period = 20, mult = 2) {
  const mid = sma(values, period)
  const upper = [], lower = []
  values.forEach((_, i) => {
    if (i < period - 1) { upper.push(null); lower.push(null); return }
    const slice = values.slice(i - period + 1, i + 1)
    const sd = Math.sqrt(slice.reduce((a, b) => a + (b - mid[i]) ** 2, 0) / period)
    upper.push(mid[i] + mult * sd); lower.push(mid[i] - mult * sd)
  })
  return { mid, upper, lower }
}
export function correlation(a, b) {
  const n = Math.min(a.length, b.length); if (n < 10) return null
  const x = a.slice(-n), y = b.slice(-n)
  const mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n
  let num = 0, dx = 0, dy = 0
  for (let i = 0; i < n; i++) { num += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2 }
  return dx && dy ? num / Math.sqrt(dx * dy) : null
}
export function volatility(values) {
  if (values.length < 2) return null
  const rets = []
  for (let i = 1; i < values.length; i++) if (values[i - 1]) rets.push(Math.log(values[i] / values[i - 1]))
  const m = rets.reduce((s, v) => s + v, 0) / rets.length
  return Math.sqrt(rets.reduce((s, v) => s + (v - m) ** 2, 0) / rets.length) * Math.sqrt(365) * 100
}
export function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16) }
export function downloadCSV(name, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = name; a.click()
}
