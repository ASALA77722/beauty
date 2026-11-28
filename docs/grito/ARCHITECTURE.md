# GRITO — Architecture & documentation

## État de la V1 (livrée)
Frontend React (Vite) — données **réelles** via API publiques, sans clé :
- **CoinGecko** : marchés (paginé, sans limite artificielle), global, fiches, market_chart, OHLC, recherche, trending, nouveaux tokens.
- **Alternative.me** : Fear & Greed. **CoinDesk RSS** : actualités. **ForexFactory** : calendrier éco.
- Chaque donnée affiche **source + fraîcheur** ; en cas d'échec, erreur explicite + dernier cache horodaté. **Aucune valeur inventée.**

## Modules livrés et testés
Dashboard (18 widgets personnalisables : ordre/visibilité), Explorateur (pagination, recherche instantanée, filtres), Fiche actif (7 onglets), Graphiques (chandeliers OHLC, courbes, MM20/50, Bollinger, RSI, MACD — lightweight-charts), Radar (signaux calculés avec seuils, source, confiance), Intelligence (volatilité, RSI, MM, corrélation de Pearson + historique), Replay (lecture/pause/vitesse/timeline), News Center (recherche, catégories, favoris, liens originaux, NEWS IMPACT sans causalité), Market Map (treemap pondérée), Crypto DNA, Scam Signals (faits vérifiés vs incertains, jamais de garantie), Portefeuille virtuel (100 000 $ fictifs, frais configurables, CSV, réinitialisation), Calendrier, Support (FAQ + tickets locaux), Compte (simulation locale), Administration (état des services), Paramètres (8 langues, réduction des animations, contraste renforcé).

## Modules clairement « en attente »
- **Whale Tracker** : clé Whale Alert requise — aucun mouvement affiché plutôt qu'inventé.
- **Backend Node.js + PostgreSQL** (architecture cible Partie 22) : la V1 est 100 % frontend ; comptes et tickets sont stockés en `localStorage`. Pour la production : API Node/TS, sessions sécurisées, validation serveur, rate-limiting, journalisation, sauvegardes, clés API côté serveur uniquement.
- **Détenteurs / mint / freeze on-chain** : non exposés par CoinGecko — renvoyés vers les explorateurs de blockchain depuis la fiche actif.

## Sécurité (V1)
Aucun secret dans le frontend, aucun argent réel, bandeau « MODE SIMULATION » permanent, avertissement non-conseil sur chaque module d'analyse.

## Lancement
```bash
npm install
npm run dev
```
