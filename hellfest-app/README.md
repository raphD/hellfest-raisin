# HellRaisin 27 (`hellfest-app`)

Code source de la PWA Svelte 5 + Worker Cloudflare.
Voir le [README principal](../README.md) à la racine du dépôt pour le guide complet d'installation et de développement en local.

## Démarrage rapide

```powershell
npm install
# Créer .dev.vars avec : APP_SECRET=mon-code-local
npm run build
npx wrangler dev
```

Puis ouvrir `http://localhost:8787`.

- `npm test` : tests unitaires (`tests/stats.test.js`)
- `npm run check` : vérification Svelte / TypeScript
- `npm run dev` : serveur Vite avec HMR sur `http://localhost:5173` (proxy `/api` → `8787`)
