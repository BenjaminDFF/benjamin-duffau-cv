# CV Benjamin Duffau

Site statique HTML/CSS/JS sans framework, publié par **GitHub Pages** (`CNAME` → cv.duffau.flowdee.fr), dépôt `BenjaminDFF/benjamin-duffau-cv`. Netlify (cvduffau.netlify.app) n'est plus mis à jour.

- `index.html` : la page · `styles.css` : styles + impression · `script.js` : interactions.
- Habillage : section « SKIN — DA Designer de produits complexes » de `styles.css` ; modifier là plutôt que d'ajouter une couche.
- Le PDF `assets/cv-benjamin-duffau.pdf` est produit hors dépôt (`Documents/Projets/banniere-linkedin/cv`, `python -I cv/exporter_cv.py`). Ne pas relancer l'ancien `scripts/generate_ats_cv.py`. Changer `?v=` dans `index.html` à chaque nouveau PDF.
- Pas de tests automatisés : après une modification visuelle, vérifier 1440, 768 et 390 px, plus l'impression.
