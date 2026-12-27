# Carnet de poilu

Le carnet de guerre d'Alcide Déglisière, jour par jour, du 31 juillet 1914 au 2 février 1919.

En ligne : https://takcastel.github.io/carnet-de-poilu/

- `source/carnet.txt` : la transcription, à corriger ici.
- `python3 outils/construire.py` : reconstruit `index.html` (Python seul, rien à installer).
- `traductions/*.tsv` : une ligne par passage, même numéro dans chaque langue. `fr.tsv` sert de clé : si le français change, y reporter la correction.
- `outils/langues.json` : textes de l’interface. `python3 outils/partage.py` : images de partage.
- `outils/gabarit.html`, `style.css`, `carnet.js` : la mise en page.

Polices : League Gothic et Old Standard TT (licence SIL OFL).

Villages dessinés : `source/villages.json` (préparé par `outils/villages.py` ; positions GeoNames et IGN / Insee).

Carte : `source/trajets.txt` (étapes par jour) et `source/lieux.json` (coordonnées), puis `python3 outils/carte.py` et `python3 outils/construire.py`.
Fond de carte : Natural Earth (domaine public) ; communes : IGN / Insee via france-geojson (Licence Ouverte). Trajets : © les contributeurs OpenStreetMap (ODbL) ; en train avec routing.openrailrouting.org (lignes à grande vitesse exclues), à pied et pour les lignes disparues avec routing.openstreetmap.de. Tracés dans `source/voies.json`.
