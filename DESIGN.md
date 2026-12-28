---
name: TechWatch
description: Un fil de dépêches dense et trié par importance, lisible en deux minutes, sans décor.
colors:
  ground: "#0f1115"
  field: "#151922"
  ink: "#ece9e2"
  ink-muted: "#a3a8b1"
  ink-dim: "#8a909b"
  hairline: "#262a33"
  hairline-soft: "#1d2128"
  field-border: "#646b79"
  amber: "#e8a838"
  light-ground: "#f6f4ee"
  light-field: "#ffffff"
  light-ink: "#1c1b18"
  light-ink-muted: "#555a64"
  light-ink-dim: "#666b75"
  light-hairline: "#d9d6cc"
  light-field-border: "#7b808a"
  light-amber: "#8a5a00"
  sector-ia: "#ae95d0"
  sector-tech: "#84a0c8"
  sector-finance: "#6bb6bd"
  sector-crypto: "#cb8bb6"
  sector-energie: "#86bd6b"
  sector-sante: "#6bbd94"
  sector-cyber: "#cc8e94"
  sentiment-negative: "#d85a5a"
  sentiment-positive: "#51b87c"
  light-sector-ia: "#6c3dae"
  light-sector-tech: "#31578c"
  light-sector-finance: "#225d62"
  light-sector-crypto: "#8f3270"
  light-sector-energie: "#365e21"
  light-sector-sante: "#226242"
  light-sector-cyber: "#97353d"
  light-sentiment-negative: "#ae2929"
  light-sentiment-positive: "#206f41"
typography:
  page-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  section-label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.08em"
  lead-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  brief-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  row-title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.35
  row-title-minor:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.35
  summary:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  meta:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
  level-label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.06em"
  time-mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  field: "6px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  row-lead: "22px"
  row: "16px"
  row-minor: "12px"
  touch: "44px"
components:
  brief-row:
    textColor: "{colors.ink}"
    typography: "{typography.brief-title}"
    padding: "18px 0"
  lead-row:
    textColor: "{colors.ink}"
    typography: "{typography.lead-title}"
    padding: "{spacing.row-lead} 0"
  notable-row:
    textColor: "{colors.ink}"
    typography: "{typography.row-title}"
    padding: "{spacing.row} 0"
  minor-row:
    textColor: "{colors.ink-muted}"
    typography: "{typography.row-title-minor}"
    padding: "{spacing.row-minor} 0"
  search-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "{spacing.touch}"
    padding: "0 12px"
    width: "190px"
  sector-chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "{spacing.touch}"
    padding: "0 14px"
  level-label-major:
    textColor: "{colors.amber}"
    typography: "{typography.level-label}"
  install-bar:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    padding: "0 16px"
    height: "{spacing.touch}"
---

# Design System: TechWatch

<!-- Dérivé de la maquette d'accueil validée (directions A et C), pas encore du code livré : le site en production a encore l'ancien style. Relancer `/impeccable document` une fois la refonte construite pour capturer les valeurs réelles. Le thème clair (`light-*`) est PROVISOIRE : proposé et vérifié en contraste, jamais dessiné. -->

## Overview

**Creative North Star: "Le Fil de la rédaction"**

TechWatch se lit comme une dépêche d'agence, pas comme un tableau de bord : une colonne dense de lignes de texte, classées par importance, que l'on parcourt en deux minutes après la collecte de 10 h 30 ou de 18 h 30. La référence de densité et de hiérarchie est Techmeme : c'est la typographie (taille, graisse, position) qui dit ce qui compte, pas des boîtes, des couleurs ou des pastilles. L'interface s'efface devant le texte analysé par Claude, qui est l'objet du produit.

Le fond est sombre et neutre, le texte est un blanc cassé chaud. L'ambre est le seul accent et il est réservé au mot « MAJEUR » (et à « SYSTÉMIQUE » le jour où un article atteindra le niveau 5). Une ligne sans marque est une ligne normale : le niveau 3, qui représente deux articles sur trois, ne porte aucun signe. On remarque donc ce qui dépasse et ce qui s'efface, jamais ce qui est ordinaire.

La couleur existe pourtant, mais seulement pour informer : le nom du secteur est légèrement teinté (une teinte désaturée par secteur) et le sentiment s'annonce par un petit point rouge, vert ou gris. Jamais de fond coloré, jamais de badge, et jamais pour l'importance.

Rejets confirmés : dégradés violets ou bleus, glassmorphism, cartes à pastille d'icône colorée, emojis en guise d'icônes, grilles de trois cartes identiques, badges partout, et importance codée par cinq couleurs différentes.

**Key Characteristics:**
- Lignes séparées par des filets fins, jamais de cartes ni d'ombres.
- La hiérarchie vient de la taille, de la graisse et de la position ; l'ambre ne dit que « Majeur ».
- La couleur informe (secteur, sentiment) en texte et en point, jamais en surface.
- Mono (IBM Plex Mono) pour tout ce qui se compare en colonne : heures, compteurs, libellés de niveau.
- Densité assumée, cibles tactiles de 44 px maintenues.

## Colors

Une palette quasi monochrome : un fond encre, un texte chaud en trois intensités, et l'ambre pour une seule information.

### Primary
- **Ambre de dépêche** (`#e8a838`, `light-amber` `#8a5a00` en clair) : uniquement le libellé de niveau « MAJEUR » / « SYSTÉMIQUE », et son équivalent dans la légende. Aucune teinte de secteur ne s'en approche. Texte ambre sur fond sombre : 9,08:1.

### Neutral
- **Encre de nuit** (`#0f1115`) : fond de page.
- **Champ** (`#151922`) : fond des champs de saisie et de la barre d'installation.
- **Papier chaud** (`#ece9e2`) : titres et texte principal, 15,59:1.
- **Gris acier** (`#a3a8b1`) : résumés, métadonnées, lignes de niveau 1-2 (7,91:1).
- **Gris voilé** (`#8a909b`) : texte le plus atténué (heures et méta des niveaux 1-2), 5,89:1. Rien de plus clair en dessous de ce seuil.
- **Filet** (`#262a33`) et **filet doux** (`#1d2128`) : séparateurs de lignes uniquement (décoratifs, pas de contrainte de contraste).
- **Bordure de champ** (`#646b79`) : contour des champs et des puces, 3,28:1 sur le champ, au-dessus du minimum de 3:1 pour un composant d'interface. (La maquette utilisait `#2f3541`, à 1,54:1 : corrigé ici.)

### Teintes de secteur (informatives)
Chaque secteur a une teinte désaturée (saturation 38 %, 48 % en clair), appliquée au seul nom du secteur dans la ligne de méta : IA `#ae95d0`, Tech `#84a0c8`, Finance `#6bb6bd`, Crypto `#cb8bb6`, Énergie `#86bd6b`, Santé `#6bbd94`, Cybersécurité `#cc8e94` (rose poudré, volontairement loin de l'ambre) ; « Autre » reste gris acier. Contraste mesuré entre 6,5:1 et 8,0:1 sur le fond et sur le champ ; en clair, de 6,5:1 à 6,9:1 (`light-sector-*`).

### Points de sentiment (informatifs)
Un point de 6 px devant le mot du sentiment : rouge `#d85a5a` (négatif, 4,6:1), vert `#51b87c` (positif, 7,1:1), gris voilé (neutre). En clair `#ae2929` (6,1:1) et `#206f41` (5,6:1). Le mot reste écrit : la couleur n'est jamais le seul porteur de l'information.

### Named Rules
**The One Accent Rule.** L'ambre ne sert qu'à signaler un niveau d'importance. Jamais un lien, un bouton, un survol ni une décoration.
**The No Mark For Normal Rule.** Le niveau 3 n'a aucun libellé, aucune couleur, aucune icône. Seuls les niveaux 4-5 sont marqués, et les niveaux 1-2 sont atténués.
**The Color Informs Rule.** La couleur dit le secteur (teinte du mot) et le sentiment (point), toujours doublée du mot écrit. Elle ne remplit jamais une surface, ne forme jamais un badge et ne dit jamais l'importance.

## Typography

**Sans :** IBM Plex Sans (400, 500, 600), repli `system-ui, sans-serif`. Sobre et très lisible en petite taille, sans personnalité d'affiche : le texte analysé prime.
**Mono :** IBM Plex Mono (400, 500), repli `ui-monospace, monospace`. Chiffres tabulaires pour les colonnes d'heures, les compteurs et les libellés de niveau.

### Hierarchy
- **Titre de page** (600, 1.75rem, 1.2) : une seule ligne, « Veille du mardi 22 décembre ». Pas de hero.
- **Étiquette de section** (500, 0.8125rem, capitales, +0.08em) : « Aujourd'hui en bref », « 12 autres articles ».
- **Titre de tête** (600, 1.5rem, 1.25 ; 1.25rem sur mobile) : un article de niveau 4-5 dans la liste.
- **Titre de brief** (600, 1.25rem, 1.3) : les 3 à 5 lignes d'« Aujourd'hui en bref ».
- **Titre de ligne** (500, 1.0625rem, 1.35) : article de niveau 3, la normale.
- **Titre de ligne mineure** (400, 0.9375rem, 1.35, gris acier) : niveaux 1-2.
- **Résumé** (400, 1rem, 1.45, mesure max 760 px) : une phrase, jamais plus de deux lignes.
- **Méta** (400, 0.8125rem, gris acier) : « Finance · GPW · positif ».
- **Libellé de niveau** (Mono 500, 0.75rem, capitales, +0.06em) : « MAJEUR », en tête de la ligne de méta (jamais au-dessus du titre : un surtitre est interdit par le plancher de qualité d'Impeccable).
- **Heure** (Mono 400, 0.75rem) : première information de la ligne de méta, jamais une colonne séparée (le tri par importance rend une colonne d'heures non chronologique).

Polices chargées depuis Google Fonts, déjà autorisées par la CSP actuelle (`fonts.googleapis.com`, `fonts.gstatic.com`). L'auto-hébergement reste une décision ouverte. Les tickers gardent 12 px (décision produit, en Mono) ; sur mobile seul leur padding grandit pour atteindre 44 px de zone tactile (mesuré : 44 px de haut).

## Layout

Une colonne de lecture, centrée, de 1 120 px maximum, avec 24 px de marge latérale (16 px sur mobile). Aucune grille de cartes : le contenu est une pile verticale de lignes séparées par un filet de 1 px.

L'ordre de la page est fixe (le brief disparaît dès qu'un filtre ou une recherche est actif, et ses articles sont exclus de la liste du dessous) : titre de page, à droite duquel « Prochaine collecte à 18:30 » (10:30 ou 18:30 selon l'heure de Paris, « demain à 10:30 » après 18:30) et le bouton d'actualisation ; dessous, une ligne discrète de chiffres réels (articles du jour, secteur le plus actif, heure de la dernière collecte) ; « Aujourd'hui en bref » (3 à 5 articles) ; une seule ligne de recherche et de puces de secteur ; la légende des niveaux ; puis la liste du jour. Le premier article se lit sans défiler.

Rythme vertical par niveau : 22 px de padding pour une ligne de tête, 16 px pour la normale, 12 px pour les mineures. Une ligne de liste est une grille à deux colonnes (contenu, puis favori et partage), sur tous les écrans ; l'heure est dans la ligne de métadonnées.

Les cibles tactiles font au moins 44 px de haut (champs, puces de secteur, boutons, fermeture du bandeau).

## Elevation & Depth

Aucune ombre, aucun flou d'arrière-plan, aucune superposition décorative. La profondeur s'exprime uniquement par le fond (`ground` contre `field`) et par les filets. Le seul élément fixe, la barre d'installation, réserve sa propre hauteur sous la page au lieu de flotter dessus.

### Named Rules
**The Flat Page Rule.** Rien ne se soulève au survol : pas de `translateY`, pas de halo. Le survol d'une ligne éclaircit son texte, c'est tout.

## Shapes

Presque rectiligne : les champs ont un rayon de 6 px, les puces de secteur sont des pilules (999 px) car ce sont les seuls objets que l'on bascule. Les lignes d'articles n'ont ni contour ni arrondi ; elles sont délimitées par leur filet. Pas de pastille circulaire d'icône.

## Components

### Lignes d'articles
Le composant central, en quatre intensités. **Brief** (20 px, gras, rang en mono, une phrase de pourquoi sur deux lignes au plus, méta à droite) ; **Tête** (24 px, 20 px sur mobile ; résumé de deux lignes ; le libellé « MAJEUR » ouvre la ligne de méta, en ambre) ; **Normale** (17 px, méta) ; **Mineure** (15 px, gris acier, méta en gris voilé). La méta se lit « [MAJEUR] · heure · Secteur teinté · tickers · ● sentiment ». Le titre est le lien vers l'article ; au survol il passe de `ink-muted` à `ink`, avec soulignement au focus clavier visible.

### Recherche et filtres
Une seule ligne : un champ de recherche (190 px, fond `field`, bordure `field-border`, 44 px de haut), les puces de secteur, et un bouton texte « Filtres » à droite (sans cadre, avec le nombre de réglages actifs). Tri, Sentiment et Importance minimale sont dans un panneau replié sous cette ligne, chacun avec un libellé visible ; il s'ouvre de lui-même si l'un d'eux est actif. L'importance minimale ne propose que les niveaux qui ont au moins un article. La ligne passe à la ligne sur écran étroit.

### Puces de secteur
Huit pilules à bordure, sans teinte (la teinte est réservée au mot du secteur dans les lignes), avec le compteur du jour en mono (« Cybersécurité 3 »), précédées du libellé visible « Articles aujourd'hui : » : le filtre, lui, cherche dans tous les jours, et la liste le dit (« 99 articles, tous les jours · Effacer les filtres »). Une puce sans article ce jour-là n'a pas de compteur et est pâle (texte `ink-dim`, bordure `border` au lieu de `field-border`) : elle reste cliquable et reprend l'aspect normal au survol. Actives : fond `ink`, texte `ground`, `aria-pressed` vrai. Sur mobile, elles défilent horizontalement.

### Légende des niveaux
Une ligne unique en tête de liste : « Systémique (5) · Majeur (4) · Notable (3) · Mineur (1-2) ». N'affiche que les niveaux présents dans ce qui est affiché (brief et liste), pas ceux de la base entière : elle change avec les filtres. Seul « Majeur » (et « Systémique ») est en ambre.

### Langue des titres
Un bouton segmenté FR / EN dans le header (et dans le menu mobile), jamais dans la barre de filtres : c'est un réglage global. Actif : fond `ink`, texte `ground`.

### Ligne de chiffres du jour
Sous le titre, en méta (13 px) : « 6 articles aujourd'hui · Cybersécurité le plus actif (3) · dernière collecte à 10:31 (il y a 2 h) ». Les nombres et l'heure en Mono, le secteur teinté. Valeurs calculées sur les articles du dernier jour, jamais écrites en dur.

### Navigation
Liens texte en une ligne, 15 px. Page active : `ink` avec un soulignement de 2 px en `ink` ; les autres en `ink-muted`. (La maquette soulignait la page active en ambre ; c'est écarté, l'ambre est réservé aux niveaux.)

### Barre d'installation
Barre basse de 52 px minimum sur fond `field`, filet supérieur, une phrase, un lien « Installer » souligné, une croix de 44 px. Elle réserve sa hauteur (padding-bottom du body) et décale le bouton de chat. Sur mobile, le bouton de chat se range contre le bord de l'écran quand on descend dans la page et revient quand on remonte, pour ne pas recouvrir la recherche ni le bouton Partager.

## Do's and Don'ts

### Do:
- **Do** marquer uniquement les niveaux 4-5 (ambre, mono, capitales) et atténuer 1-2 (`#a3a8b1`, 15 px, 400).
- **Do** écrire le secteur, les tickers et le sentiment en mots dans la ligne de méta, le secteur teinté et le sentiment précédé de son point.
- **Do** utiliser IBM Plex Mono pour les heures, compteurs et libellés de niveau.
- **Do** garder des cibles de 44 px et des contrastes d'au moins 4,5:1 pour le texte, 3:1 pour les contours de champs.
- **Do** laisser un jour calme paraître calme : sans niveau 4, aucun libellé « MAJEUR » n'apparaît.

### Don't:
- **Don't** utiliser un dégradé, un flou d'arrière-plan, une ombre ou une carte.
- **Don't** coder l'importance par la couleur : pas de cinq couleurs, pas de cinq étoiles.
- **Don't** remplir une surface avec une teinte de secteur ou de sentiment, ni en faire un badge ou une puce colorée.
- **Don't** mettre une icône colorée, une pastille ou un emoji devant un titre.
- **Don't** utiliser l'ambre pour un lien, un bouton ou un survol.
- **Don't** empiler trois cartes identiques en grille, ni animer l'entrée des lignes (pas de cascade `fadeInUp`) ; respecter `prefers-reduced-motion`.
- **Don't** afficher `score_reason` tel quel : le brief n'en montre qu'une ligne nettoyée, et rien s'il parle de critères de notation. `pourquoi`, écrit pour le lecteur, passe avant.
- **Do** construire le brief sur le classement éditorial du jour (`rang_date` = aujourd'hui à Paris, trié par `rang_du_jour`, écrit par le workflow n8n « Classement du jour » à 10h45 et 18h45) ; sans classement, importance puis date.

### Page Favoris
Même ligne d'article que l'accueil, avec la date courte avant l'heure, dans une colonne de 1 120 px. Titre « Mes favoris » (28 px), une ligne « 3 articles sauvegardés sur cet appareil » (les favoris sont dans le navigateur), puis les lignes dans l'ordre d'ajout. Les tickers y sont du texte (aucun filtre à déclencher). État vide : une phrase et un lien « Voir les articles du jour », sans icône.
