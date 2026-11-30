<div align="center">

<img src="public/favicon.svg" width="72" alt="Logo Calpino" />

# Calpino

**Le plan de pose de votre carrelage ou parquet, calculé en quelques secondes depuis le chantier.**

[![CI](https://github.com/AlexViard/Calpino/actions/workflows/ci.yml/badge.svg)](https://github.com/AlexViard/Calpino/actions/workflows/ci.yml)
[![Démo](https://img.shields.io/badge/démo-en%20ligne-A84F2E)](https://alexviard.github.io/Calpino/)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-hors%20ligne-5A0FC8?logo=pwa&logoColor=white)

[**Essayer la démo →**](https://alexviard.github.io/Calpino/)

</div>

<!-- GIF de démo : enregistrer l'app en marche et l'ajouter dans docs/demo.gif, puis décommenter la ligne ci-dessous -->
<!-- <p align="center"><img src="docs/demo.gif" width="800" alt="Calpino en action" /></p> -->

## Le problème

Avant de poser du carrelage, il faut décider **où commencer** : selon le point de départ et l'orientation, on se retrouve avec des coupes fines impossibles à poser, des bordures asymétriques qui sautent aux yeux, ou 15 % de carreaux en plus à acheter. Les poseurs font ce calcul de tête ou sur papier ; les particuliers, souvent pas du tout.

Calpino dessine la pièce, calcule le calepinage et compare plusieurs options de pose pour choisir la meilleure, avant d'acheter le premier carreau.

## Fonctionnalités

- **Pièces de toutes formes** : contour libre, ouvertures (portes, fenêtres), obstacles (baignoire, îlot…) à exclure ou à compter
- **Sols, murs et crédences**, en carrelage ou en parquet/stratifié, avec joints, jeu de dilatation et marge de chute
- **Motifs droit, quinconce et diagonale**, avec orientation et point de départ réglables
- **Comparateur de calepinages** : plusieurs candidats générés et notés (découpes évitées, symétrie des bordures, quantité à acheter), avec une recommandation par IA en option
- **Quantités prêtes à commander** : carreaux ou lames, nombre de boîtes, sacs de mortier-colle selon la spatule
- **Guide de pose** : chaque découpe numérotée sur le plan, de la plus grande à la plus petite
- **Rendu 3D interactif** de la pièce posée
- **Export** : fiche récap imprimable et CSV pour Excel
- **PWA installable et hors ligne** : les projets restent dans le navigateur (IndexedDB), sans compte ni serveur

## Comment ça marche

Le cœur de l'app est un moteur de calepinage en TypeScript pur, sans dépendance à React, testé indépendamment de l'interface.

```mermaid
flowchart LR
    A[Contour de la pièce<br/>+ ouvertures + obstacles] --> B[Contour utile<br/><i>inset : joint de dilatation</i>]
    B --> C[Grille de pose<br/><i>motif, orientation, départ</i>]
    C --> D[Découpe par la pièce<br/><i>clipping de polygones</i>]
    D --> E[Carreaux entiers<br/>+ découpes regroupées]
    E --> F[Candidats notés<br/><i>symétrie, coupes, quantités</i>]
    F --> G[Plan 2D, 3D,<br/>guide de pose, export]
```

| Module | Rôle |
| --- | --- |
| `engine/inset` | Réduit le contour de la pièce du jeu de dilatation |
| `engine/grid` | Génère la grille théorique selon le motif, l'orientation et le point de départ |
| `engine/clip` | Découpe chaque carreau par le contour et les obstacles (polygon-clipping) |
| `engine/layout` | Classe les fragments (entiers / découpés), regroupe les découpes identiques |
| `engine/candidates` | Fait varier départ et orientation, note chaque option et repère ses points forts |
| `lib/groqClient` | Demande à un LLM de choisir et d'expliquer les 2-3 meilleurs candidats |

**Un choix de conception** : le score d'un candidat ne compte pas seulement les découpes, il mesure l'**asymétrie des coupes de bordure**. Poser la même coupe de 9 cm de chaque côté, c'est normal ; une coupe de 18 cm d'un seul côté a l'air d'un oubli. C'est ce critère qui reflète le rendu « planifié » qu'un poseur recherche.

**L'IA reste à sa place** : la géométrie et les quantités sont calculées de façon déterministe. Le LLM ne fait que choisir et expliquer parmi des candidats déjà fiables, en langage de poseur. La fonctionnalité est optionnelle : chaque utilisateur renseigne sa propre clé Groq, stockée uniquement dans son navigateur.

## Stack

| | |
| --- | --- |
| Interface | React 19, TypeScript, Vite, Chakra UI v3 |
| État et persistance | Zustand, Immer, Dexie (IndexedDB) |
| Géométrie | Turf.js, polygon-clipping |
| 3D | Three.js, react-three-fiber, drei |
| IA | API Groq (modèle `gpt-oss-120b`), sortie JSON structurée |
| Qualité | Vitest, Testing Library, ESLint, CI GitHub Actions |
| Distribution | PWA (vite-plugin-pwa), démo sur GitHub Pages |

## Lancer le projet

Node 22 recommandé.

```bash
npm install
npm run dev      # serveur de dev
npm test         # tests unitaires (Vitest)
npm run lint     # ESLint
npm run build    # typecheck + build de prod
```

Pour la recommandation IA en local, copiez `.env.example` en `.env.local` et renseignez votre clé Groq (ou saisissez-la dans les réglages de l'app).

## Construit avec des agents IA

Calpino a été développé avec Claude Code, en s'appuyant sur des skills dédiés (architecture front, thème Chakra, conventions de test). Les agents accélèrent l'écriture ; l'architecture du moteur, les choix de conception et la revue restent humains, et chaque module du moteur est couvert par des tests.

---

<div align="center">

Fait par [Alex Viard](https://github.com/AlexViard) · [LinkedIn](https://www.linkedin.com/in/alex-viard)

</div>
