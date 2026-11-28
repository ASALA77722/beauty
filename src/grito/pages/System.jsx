import React, { useEffect, useState } from 'react'
import { Card, Stat, Badge, Pending } from '../ui'
import { LANGS } from '../i18n'
import { hashStr, downloadCSV } from '../utils'
import { api } from '../api'

// ---------- SUPPORT ----------
const FAQ = [
  { q: 'GRITO est-il une plateforme de trading ?', a: 'Non. GRITO est une plateforme d\'information, d\'analyse et de simulation. Aucun dépôt, retrait, achat ou vente réel n\'est possible.' },
  { q: 'D\'où viennent les données ?', a: 'CoinGecko (API publique), Alternative.me (Fear & Greed), CoinDesk (RSS), ForexFactory (calendrier). Chaque donnée affiche sa source et sa fraîcheur.' },
  { q: 'Les signaux du Radar sont-ils des conseils ?', a: 'Jamais. Ce sont des anomalies statistiques décrites avec leur source et leur niveau de confiance.' },
  { q: 'Comment fonctionne le portefeuille virtuel ?', a: 'Solde fictif de 100 000 $, achats/ventes simulés aux prix réels du marché, frais fictifs configurables, export CSV.' },
  { q: 'Que faire si les données sont indisponibles ?', a: 'GRITO affiche l\'erreur et la dernière valeur en cache horodatée — il ne remplace jamais une donnée manquante par une valeur inventée.' },
]
export function Support() {
  const [q, setQ] = useState(''); const [tickets, setTickets] = useState(() => JSON.parse(localStorage.getItem('grito_tickets') || '[]'))
  const [form, setForm] = useState({ name: '', email: '', cat: 'Question générale', msg: '' })
  const submit = e => { e.preventDefault(); const t = { id: 'GRT-' + Math.random().toString(36).slice(2, 8).toUpperCase(), at: Date.now(), status: 'En cours de traitement', ...form }; const all = [t, ...tickets]; setTickets(all); localStorage.setItem('grito_tickets', JSON.stringify(all)); setForm({ name: '', email: '', cat: 'Question générale', msg: '' }) }
  const filtered = FAQ.filter(f => (f.q + f.a).toLowerCase().includes(q.toLowerCase()))
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Support Center</h1><p className="mt-1 text-sm text-zinc-500">FAQ, guides, signalement d'erreurs et centre de sécurité.</p></div>
    <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher dans l'aide…" className="field" />
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="FAQ">{filtered.map((f, i) => <details key={i} className="border-b border-white/5 py-3"><summary className="cursor-pointer text-sm font-medium text-zinc-200">{f.q}</summary><p className="mt-2 text-sm text-zinc-500">{f.a}</p></details>)}</Card>
      <Card title="Formulaire de contact"><form onSubmit={submit} className="flex flex-col gap-3">
        <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nom" className="field" />
        <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="E-mail" className="field" />
        <select value={form.cat} onChange={e => setForm({ ...form, cat: e.target.value })} className="field"><option>Question générale</option><option>Signalement d'erreur</option><option>API / données</option><option>Sécurité</option></select>
        <textarea required value={form.msg} onChange={e => setForm({ ...form, msg: e.target.value })} placeholder="Votre message…" className="field" rows={4} />
        <button className="btn-emerald">Envoyer la demande</button></form></Card>
    </div>
    <Card title="Suivi de vos demandes">{tickets.map(t => <div key={t.id} className="flex flex-wrap justify-between gap-2 border-b border-white/5 py-2 text-sm"><span className="text-zinc-300">{t.id} — {t.cat}</span><Badge tone="amber">{t.status}</Badge><span className="text-zinc-600">{new Date(t.at).toLocaleString('fr-FR')}</span></div>)}{tickets.length === 0 && <p className="text-sm text-zinc-500">Aucune demande.</p>}</Card>
    <Card title="Centre de sécurité"><p className="text-sm text-zinc-400">Aucun secret n'est stocké dans le frontend. Les clés API restent côté serveur (architecture cible : Node.js + PostgreSQL, voir docs/grito). Signalez toute faille via le formulaire ci-dessus, catégorie « Sécurité ».</p></Card>
  </div>
}

// ---------- ACCOUNT ----------
export function Account({ user, setUser, go }) {
  const [mode, setMode] = useState('login'); const [form, setForm] = useState({ email: '', pass: '', name: '' }); const [msg, setMsg] = useState('')
  const users = () => JSON.parse(localStorage.getItem('grito_users') || '[]')
  const submit = e => {
    e.preventDefault()
    if (!form.email.includes('@') || form.pass.length < 6) return setMsg('E-mail valide et mot de passe ≥ 6 caractères requis')
    const all = users(); const h = hashStr(form.pass)
    if (mode === 'register') { if (all.find(u => u.email === form.email)) return setMsg('Compte déjà existant'); all.push({ email: form.email, pass: h, name: form.name || form.email.split('@')[0], at: Date.now() }); localStorage.setItem('grito_users', JSON.stringify(all)); setUser({ email: form.email, name: form.name || form.email.split('@')[0] }); setMsg('Compte créé (simulation locale) ✓') }
    else { const u = all.find(u => u.email === form.email && u.pass === h); if (!u) return setMsg('Identifiants incorrects'); setUser({ email: u.email, name: u.name }); setMsg('Connexion réussie ✓') }
  }
  const exportData = () => downloadCSV('grito-mes-donnees.csv', [['Clé', 'Valeur'], ['E-mail', user?.email || ''], ['Favoris', (JSON.parse(localStorage.getItem('grito_favs') || '[]')).join(' | ')], ['Analyses', (JSON.parse(localStorage.getItem('grito_analysis') || '[]')).length]])
  const del = () => { if (!confirm('Supprimer le compte et les données locales ?')) return; localStorage.removeItem('grito_users'); localStorage.removeItem('grito_portfolio'); setUser(null) }
  if (!user) return <div className="mx-auto max-w-md"><Card title={mode === 'login' ? 'Connexion' : 'Inscription'}>
    <p className="mb-4 text-xs text-amber-400">Compte de simulation — données stockées localement dans votre navigateur, aucun serveur.</p>
    <form onSubmit={submit} className="flex flex-col gap-3">
      {mode === 'register' && <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nom d'affichage" className="field" />}
      <input required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="E-mail" className="field" />
      <input required type="password" value={form.pass} onChange={e => setForm({ ...form, pass: e.target.value })} placeholder="Mot de passe (≥ 6 car.)" className="field" />
      {msg && <p className="text-sm text-rose-300">{msg}</p>}
      <button className="btn-emerald">{mode === 'login' ? 'Se connecter' : 'Créer le compte'}</button>
    </form>
    <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="mt-3 text-sm text-emerald-400 hover:underline">{mode === 'login' ? 'Pas de compte ? S\'inscrire' : 'Déjà inscrit ? Se connecter'}</button>
  </Card></div>
  return <div className="space-y-5"><h1 className="text-3xl font-light text-white">Mon compte</h1>
    <div className="grid gap-4 sm:grid-cols-3"><Stat label="Utilisateur" value={user.name} sub={user.email} /><Stat label="Favoris" value={JSON.parse(localStorage.getItem('grito_favs') || '[]').length} sub="actualités sauvegardées" /><Stat label="Analyses" value={JSON.parse(localStorage.getItem('grito_analysis') || '[]').length} sub="historique Intelligence" /></div>
    <Card title="Préférences rapides"><div className="flex flex-wrap gap-2"><button onClick={() => go('settings')} className="btn-ghost">Langue, thème, animations</button><button onClick={exportData} className="btn-ghost">Exporter mes données (CSV)</button><button onClick={() => setUser(null)} className="btn-ghost">Se déconnecter</button><button onClick={del} className="btn-ghost !border-rose-500/40 !text-rose-300">Supprimer le compte</button></div></Card>
  </div>
}

// ---------- ADMIN ----------
export function Admin() {
  const [ping, setPing] = useState(null)
  useEffect(() => { const t0 = performance.now(); api.global().then(() => setPing(Math.round(performance.now() - t0))).catch(() => setPing(-1)) }, [])
  const users = JSON.parse(localStorage.getItem('grito_users') || '[]')
  const tickets = JSON.parse(localStorage.getItem('grito_tickets') || '[]')
  return <div className="space-y-5"><div><h1 className="text-3xl font-light text-white">Administration</h1><p className="mt-1 text-sm text-zinc-500">Panneau séparé — gestion, statistiques et état des services (données locales de simulation).</p></div>
    <div className="grid gap-4 sm:grid-cols-4"><Stat label="Utilisateurs (locaux)" value={users.length} /><Stat label="Tickets support" value={tickets.length} /><Stat label="API CoinGecko" value={ping == null ? '…' : ping < 0 ? 'Injoignable' : `${ping} ms`} sub="latence mesurée" /><Stat label="Whale Alert" value="Non configuré" sub="clé API requise" /></div>
    <Card title="Utilisateurs">{users.map(u => <p key={u.email} className="border-b border-white/5 py-2 text-sm text-zinc-400">{u.name} · {u.email} · inscrit le {new Date(u.at).toLocaleDateString('fr-FR')}</p>)}{users.length === 0 && <p className="text-sm text-zinc-500">Aucun utilisateur local.</p>}</Card>
    <Card title="Tickets support">{tickets.map(t => <p key={t.id} className="border-b border-white/5 py-2 text-sm text-zinc-400">{t.id} · {t.cat} · {t.status}</p>)}{tickets.length === 0 && <p className="text-sm text-zinc-500">Aucun ticket.</p>}</Card>
    <Pending title="Journal d'administration" text="L'architecture cible (backend Node.js + PostgreSQL) journalisera chaque action administrative avec rôle et horodatage. Dans cette version frontend, les actions sont locales et non persistées côté serveur." />
  </div>
}

// ---------- SETTINGS ----------
export function Settings({ lang, setLang, prefs, setPrefs }) {
  return <div className="space-y-5"><h1 className="text-3xl font-light text-white">Paramètres</h1>
    <Card title="Langue (architecture multilingue — FR/EN complets, autres langues : navigation)"><div className="flex flex-wrap gap-2">{LANGS.map(l => <button key={l.code} onClick={() => setLang(l.code)} className={`rounded-full px-4 py-1.5 text-sm ${lang === l.code ? 'bg-emerald-500 text-black' : 'border border-white/15 text-zinc-400'}`}>{l.label}</button>)}</div></Card>
    <Card title="Accessibilité & animations"><div className="space-y-4">
      <label className="flex items-center justify-between text-sm text-zinc-300">Réduire les animations <input type="checkbox" checked={prefs.reduceMotion} onChange={e => setPrefs({ ...prefs, reduceMotion: e.target.checked })} className="h-5 w-5 accent-emerald-500" /></label>
      <label className="flex items-center justify-between text-sm text-zinc-300">Contraste renforcé <input type="checkbox" checked={prefs.contrast} onChange={e => setPrefs({ ...prefs, contrast: e.target.checked })} className="h-5 w-5 accent-emerald-500" /></label>
      <label className="flex items-center justify-between text-sm text-zinc-300">Accent émeraude renforcé <input type="checkbox" checked={prefs.strongAccent} onChange={e => setPrefs({ ...prefs, strongAccent: e.target.checked })} className="h-5 w-5 accent-emerald-500" /></label>
    </div></Card>
    <Card title="Confidentialité"><p className="text-sm text-zinc-400">Aucune donnée n'est envoyée à un serveur GRITO : tout est stocké dans votre navigateur (localStorage). Export et suppression dans « Mon compte ».</p></Card>
  </div>
}
