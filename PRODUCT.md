# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: le créateur du projet (étudiant en BTS SIO SISR), qui consulte le dashboard au quotidien pour sa veille technologique. Il l'ouvre après les deux passages automatiques de la journée (10h30 et 18h30) pour voir ce qui compte, sans trier lui-même.

Secondary: jury, recruteurs et écoles devant qui le projet sert de preuve de compétences (collecte, automatisation, intégration d'API, déploiement). Ce public passe après l'usage quotidien : l'outil doit d'abord bien servir son utilisateur, la démonstration en découle.

## Product Purpose
Automatiser la veille technologique. n8n Cloud collecte des flux RSS deux fois par jour, Claude analyse chaque article (secteur, importance de 1 à 5, sentiment, résumé, tickers boursiers mentionnés), Supabase stocke le résultat et le frontend React le lit directement. Le succès : l'essentiel de la journée tient dans quelques minutes de lecture, sans lire la quinzaine d'articles quotidiens (≈ 16 en moyenne, 7 à 23) ni faire le tri à la main.

## Positioning
Contrairement à un lecteur RSS ou à un agrégateur, chaque article arrive déjà analysé et noté par Claude (secteur, importance, sentiment, résumé structuré), et tout se fait sans effort : aucune action manuelle, la veille est déjà triée à l'ouverture.

## Operating Context
- Collecte : workflow n8n Cloud, 2 exécutions par jour, sources RSS tech de référence (TechCrunch, O'Reilly, The Hacker News, CoinDesk, HuggingFace, etc.).
- Analyse : Claude API, un appel par article.
- Stockage : Supabase (PostgreSQL), table `techwatch_articles`, vue `sector_heat`.
- Frontend : React (CRA/CRACO) + Tailwind + shadcn/ui sur Vercel. Les 200 derniers articles sont chargés, filtrés et paginés côté client. Cache `sessionStorage` de 5 minutes.
- Flux RSS public servi par une fonction serverless Vercel (`/rss.xml`).
- Pages : accueil (articles et filtres), favoris, tendances, statistiques, à propos.

## Capabilities and Constraints
- Filtres par secteur, recherche, favoris, statistiques, tendances, heatmap par secteur.
- Interface bilingue FR/EN (titres traduits via `title_en`).
- Deep linking vers un article via `?article=UUID`, ouverture en modal.
- Thème sombre et clair, application installable (PWA).
- Le backend FastAPI sur Railway n'est pas utilisé en production.
- Le frontend lit Supabase directement avec la clé anon (lecture publique, écriture réservée à n8n).

## Brand Commitments
- Le nom « TechWatch » (TechWatch Dashboard) et le domaine techwatch.fr sont à conserver.
- Les 8 secteurs sont fixes : IA, Tech, Finance, Crypto, Énergie, Santé, Cybersécurité, Autre.
- L'échelle d'importance reste de 1 à 5.
- Le thème sombre/clair, la PWA et le deep linking restent des fonctions du produit.

## Evidence on Hand
- Captures de l'existant : `screenshots/dashboard.png`, `screenshots/stats.png`, `screenshots/about.png`.
- `frontend/public/og-image.png`, `screenshot-desktop.png` et `screenshot-mobile.jpg`.
- Aucun témoignage, aucune étude de cas ni donnée d'usage externe : ne rien inventer de tel. Le chiffre « 2h+ de gagnées » du README est une déclaration du créateur, pas une mesure. Les ≈ 16 articles par jour ont, eux, été mesurés dans la base (décembre 2026).

## Product Principles
1. L'importance et le tri passent avant le volume : ce qui compte ressort sans effort.
2. La veille tourne seule ; le dashboard n'impose aucune configuration ni action pour être utile.
3. Chaque article est partageable et retrouvable par un lien direct.
4. L'outil quotidien passe avant la vitrine : le projet se démontre par un produit qui marche, pas par de la mise en scène.
5. Une analyse de Claude reste présentée comme telle : lisible, sourcée par l'article d'origine, jamais déguisée en fait.
