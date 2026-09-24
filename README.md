# Calpino

Générateur de plan de pose pour carrelage et parquet — quantités, découpes et rendu 3D, en PWA installable depuis le chantier.

## Stack

- React + TypeScript + Vite
- Chakra UI v3 pour l'interface
- Zustand pour l'état applicatif
- Dexie (IndexedDB) pour la persistance locale des projets
- turf.js / polygon-clipping pour le moteur de calepinage 2D
- react-three-fiber (Three.js) pour la scène 3D interactive

## Développement

```bash
npm install
npm run dev      # serveur de dev
npm run test     # tests unitaires (Vitest)
npm run lint      # ESLint
npm run build     # typecheck + build de prod
```
