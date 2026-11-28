import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { Card, Stat, Loading, Badge } from '../ui'
import Chart from '../Chart'
import { fmtUSD, downloadCSV } from '../utils'

export default function Portfolio({ portfolio, setPortfolio, go }) {
  const [prices, setPrices] = useState([])
  const [fees, setFees] = useState(() => Number(localStorage.getItem('grito_fees') || 0.1))
  const [amount, setAmount] = useState('1000')
  const [selected, setSelected] = useState('bitcoin')
  const [msg, setMsg] = useState('')
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('grito_history') || '[]'))

  useEffect(() => { api.chart('bitcoin', 90).then(r => setPrices(r.data.prices)).catch(() => {}) }, [])
  useEffect(() => { localStorage.setItem('grito_fees', String(fees)) }, [fees])

  const holdings = portfolio.holdings || {}
  const totalValue = Object.values(holdings).reduce((s, h) => s + h.qty * (h.price || 0), 0)
  const equity = portfolio.cash + totalValue

  const trade = async side => {
    try {
      const r = await api.coin(selected); const price = r.data.market_data.current_price.usd
      const amt = Number(amount); if (!amt || amt <= 0) return setMsg('Montant invalide')
      const fee = amt * fees / 100
      if (side === 'buy') {
        if (amt + fee > portfolio.cash) return setMsg('Solde fictif insuffisant')
        const qty = (amt - fee) / price
        const h = holdings[selected] || { qty: 0, price, name: r.data.name, symbol: r.data.symbol }
        const newQty = h.qty + qty
        const avg = (h.qty * h.price + qty * price) / newQty
        setPortfolio({ cash: portfolio.cash - amt, holdings: { ...holdings, [selected]: { qty: newQty, price: avg, name: r.data.name, symbol: r.data.symbol } } })
        pushHistory(`Achat simulé ${qty.toFixed(6)} ${r.data.symbol} @ ${fmtUSD(price)}`)
      } else {
        const h = holdings[selected]; if (!h || h.qty * price < amt) return setMsg('Position insuffisante')
        const qty = amt / price; const newQty = h.qty - qty
        const nh = { ...holdings }; newQty <= 0.0000001 ? delete nh[selected] : nh[selected] = { ...h, qty: newQty }
        setPortfolio({ cash: portfolio.cash + amt - fee, holdings: nh })
        pushHistory(`Vente simulée ${qty.toFixed(6)} ${h.symbol} @ ${fmtUSD(price)}`)
      }
      setMsg('Opération simulée enregistrée ✓')
    } catch (e) { setMsg('Prix indisponible : ' + e.message) }
  }
  const pushHistory = label => { const h = [{ at: Date.now(), label }, ...history].slice(0, 100); setHistory(h); localStorage.setItem('grito_history', JSON.stringify(h)) }
  const reset = () => { setPortfolio({ cash: 100000, holdings: {} }); setHistory([]); localStorage.removeItem('grito_history'); setMsg('Portefeuille réinitialisé (100 000 $ fictifs)') }
  const exportCSV = () => downloadCSV('grito-portefeuille.csv', [['Date', 'Opération'], ...history.map(h => [new Date(h.at).toLocaleString('fr-FR'), h.label])])

  return <div className="space-y-5">
    <div><h1 className="text-3xl font-light text-white">Portefeuille virtuel</h1><p className="mt-1 text-sm text-amber-400">100 % simulation — solde fictif de 100 000 $, aucun argent réel, aucun transfert de crypto-actifs.</p></div>
    <div className="grid gap-4 sm:grid-cols-3"><Stat label="Solde fictif disponible" value={fmtUSD(portfolio.cash)} /><Stat label="Valeur des positions" value={fmtUSD(totalValue)} /><Stat label="Patrimoine fictif total" value={fmtUSD(equity)} /></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Opération simulée">
        <div className="flex flex-col gap-3">
          <select value={selected} onChange={e => setSelected(e.target.value)} className="field"><option value="bitcoin">Bitcoin (BTC)</option><option value="ethereum">Ethereum (ETH)</option><option value="solana">Solana (SOL)</option><option value="binancecoin">BNB</option><option value="dogecoin">Dogecoin (DOGE)</option></select>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="field" placeholder="Montant en USD fictifs" />
          <label className="text-xs text-zinc-500">Frais fictifs (%) <input type="number" step="0.01" value={fees} onChange={e => setFees(Number(e.target.value))} className="field mt-1" /></label>
          <div className="flex gap-2"><button onClick={() => trade('buy')} className="btn-emerald flex-1">Acheter (simu)</button><button onClick={() => trade('sell')} className="btn-ghost flex-1">Vendre (simu)</button></div>
          {msg && <p className="text-sm text-emerald-300">{msg}</p>}
        </div>
      </Card>
      <Card title="Positions"><div className="space-y-2">{Object.entries(holdings).map(([id, h]) => <div key={id} className="flex justify-between border-b border-white/5 py-2 text-sm"><button className="text-emerald-300 hover:underline" onClick={() => go('coin', id)}>{h.name}</button><span className="text-zinc-400">{h.qty.toFixed(6)} {h.symbol} · {fmtUSD(h.qty * h.price)}</span></div>)}{Object.keys(holdings).length === 0 && <p className="text-sm text-zinc-500">Aucune position. Effectuez un achat simulé.</p>}</div>
        <div className="mt-4 flex gap-2"><button onClick={exportCSV} className="btn-ghost !text-xs">Export CSV</button><button onClick={reset} className="btn-ghost !text-xs !border-rose-500/40 !text-rose-300">Réinitialiser</button></div>
      </Card>
    </div>
    <Card title="Courbe de référence — Bitcoin (90 j, données réelles)"><Chart prices={prices} type="line" height={260} /></Card>
    <Card title="Historique des opérations simulées">{history.map((h, i) => <p key={i} className="border-b border-white/5 py-2 text-sm text-zinc-400">{new Date(h.at).toLocaleString('fr-FR')} — {h.label}</p>)}{history.length === 0 && <p className="text-sm text-zinc-500">Aucune opération.</p>}</Card>
  </div>
}
