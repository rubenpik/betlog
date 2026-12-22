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


## Sincronizzazione (v1.1.0)

Il Worker serve i file statici e l'API di sincronizzazione. Wrangler 4.45+ tenta il provisioning automatico del database D1 `betlog-sync` al deploy. Se l'account o il token di build non consente la creazione, creare il database e impostare `database_id` nel binding `DB`. La tabella viene inizializzata alla prima richiesta. Il codice personale è una chiave di accesso casuale da 128 bit; non condividerlo. La sincronizzazione controlla le revisioni e richiede una scelta esplicita in caso di conflitto. Le preferenze di tema restano locali.

Test locale del protocollo con Node 22.13+ (SQLite integrato): `npm run test:sync`.
