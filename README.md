# BetLog

Diario personale delle scommesse e simulatore teorico di progressioni. Applicazione web statica con salvataggio locale nel browser e backup JSON.

## Sviluppo e pubblicazione

Il codice dell’app si trova in `dist/`. Per Cloudflare Workers:

```sh
npm install
npx wrangler dev
npx wrangler deploy
```

La configurazione del Worker `betlog` è in `wrangler.jsonc`. Nessun dato personale, segreto o backup è incluso nella repository. Il salvataggio locale è separato per ciascun dominio; esportare il backup dall’app precedente e importarlo sul nuovo dominio per trasferire i propri dati.
