# Typographie du CV : Archivo seule, titres très gras (« Affirmé »)

Date : 2026-11-30
Statut : Accepted

## Contexte

Le CV utilisait Gloock (serif à fort contraste) pour les titres et Schibsted Grotesk pour le texte,
choisis le 2026-11-27 avec la DA « Product Designer UX/UI ». Benji a demandé de changer la police
et de lui faire des propositions.

## Contraintes

- Polices gratuites, servies par Google Fonts (site statique sur GitHub Pages).
- Lisibilité du texte courant et des chiffres des indicateurs du haut de page.
- Gloock rendait « / » et « + » trop fins : il fallait des correctifs dans une autre police.
- La bannière LinkedIn et le PDF (`Documents/Projets/banniere-linkedin/cv`) utilisent encore Gloock
  et Schibsted Grotesk.

## Options étudiées

Toutes rendues sur la vraie page (ordinateur 1440 px, mobile 390 px, texte courant), seules les
polices changeant :

- Actuelle : Gloock + Schibsted Grotesk.
- A · Lisible pour tous : Fraunces + Atkinson Hyperlegible Next. Inconvénient : zéro barré.
- B · Éditorial : Instrument Serif + Instrument Sans. Titre étroit, frappe moins.
- C · Produit : Bricolage Grotesque + Public Sans.
- D · Presse et tech : Newsreader + Geist.
- E · Ingénierie : IBM Plex Serif + IBM Plex Sans. Titre sur deux lignes.
- F · Chaleureux : Young Serif + Hanken Grotesk. Titre sur deux lignes.
- G · Affirmé : Archivo seule, titres en 800.

## Décision

Option G, choisie par Benji (« affirmé j'aime bien ») : Archivo pour tout le site, titres (h1, h2,
nom de la colonne, chiffres des indicateurs) en graisse 800, texte en 400. Recommandation de Claude
à ce moment-là : C, puis D ; Benji a tranché pour G.

## Raisons

- Impact maximal, style affiche ou dashboard ; chiffres bleus les plus percutants.
- Une seule famille : plus de correctifs de police pour « / » et « + ».

## Conséquences

- `index.html` ne charge plus que `Archivo:wdth,wght@62..125,400..800`.
- `styles.css` : toutes les déclarations Gloock / Schibsted remplacées par Archivo ;
  `h1, h2` et `.bento-card .section-head h2` passés en 800.

## Risques

- Incohérence avec la bannière LinkedIn et le PDF tant qu'ils restent en Gloock / Schibsted.
- Graisse 800 sur de longs titres : à surveiller sur mobile étroit.

## Validation

Rendu vérifié le 2026-11-30 à 1440, 1000, 768 et 390 px (police chargée, graisses 800 / 400
mesurées, aucun débordement) et à l'impression.

## Revisit when

- Mise à jour de la bannière LinkedIn ou du PDF (aligner les trois supports).
- Retour d'un recruteur ou d'un test indiquant un manque de lisibilité.
