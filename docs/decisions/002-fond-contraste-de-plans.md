# Fond du CV : « contraste de plans » (cartes blanches avec ombre douce)

Date : 2026-11-30
Statut : Accepted

## Contexte

Depuis le 2026-11-27 (DA « Product Designer UX/UI », section SKIN de `styles.css`), le CV suivait la
règle « fond gris froid uni, cartes blanches, filet fin, aucune ombre ». Benji a demandé de « donner
plus de relief » au fond. Cette règle n'avait pas d'ADR : elle n'était écrite que dans un commentaire CSS.

## Contraintes

- Rester sobre : Benji a jugé « IA slop » les traits de séparation et les cartes empilées décoratives.
- Lisibilité inchangée : texte noir sur cartes blanches.
- Un seul relief pour toutes les cartes (colonne d'identité, haut de page, 4 sections).

## Options étudiées

Rendues sur la vraie page (1440 et 390 px), seuls le fond et les ombres changeant :

- Actuel : fond #EEF1F5 uni, aucune ombre.
- A · Élévation douce : même fond, deux ombres très diffuses. Trop discret pour être remarqué.
- B · Contraste de plans : fond un ton plus soutenu (#E4E8EF), filet #D3D8E0, ombre douce.
- C · Papier : grain fin sur le fond, ombre légère. Plus d'ambiance, plus d'effet.
- D · Lumière : dégradé vertical et ombre plus profonde. Motif très répandu dans les interfaces générées.

## Décision

Option B, choisie par Benji (recommandation de Claude) : jetons `--bg: #E4E8EF`,
`--card-border: #D3D8E0`, `--card-shadow: 0 1px 0 rgba(21,23,28,.04), 0 10px 30px -12px rgba(21,23,28,.14)`.

## Raisons

Le relief vient surtout de l'écart de valeur entre fond et cartes, pas d'un effet ; c'est la variante
la plus proche de la sobriété voulue le 27/11.

## Conséquences

- Les règles qui forçaient `box-shadow: none` sur les cartes (`.section`, `#profil`, `#experience`,
  `.cv-layout .profile-summary`, ombre dure de 3 px héritée du style néobrutaliste sous 560 px)
  pointent désormais vers `--card-shadow` / `--card-border`.
- Les éléments internes (cartes de projets et de formations) restent plats.

## Risques

Le fichier contient encore d'anciennes couches de règles : toute nouvelle carte doit utiliser les jetons,
et se vérifier en mesurant `box-shadow` dans le navigateur, pas seulement à l'œil.

## Validation

Mesuré le 2026-11-30 : les 6 cartes ont la même bordure et la même ombre à 1440, 1000, 768 et 390 px.

## Revisit when

Si un retour de recruteur ou un test montre une perte de lisibilité, ou si la DA change.
