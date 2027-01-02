# Logiciels du domaine — préversion

Quatre logiciels reliés, à essayer dans le navigateur : https://mfggwwggff-debug.github.io/rossignole-preversion/

| Page | Rôle |
| --- | --- |
| `index.html` | Accueil commun, recherche par numéro de lot, remise à zéro |
| `vigne.html` | Travaux (sur une ou plusieurs journées), traitements phyto, frise du millésime, parcelles, carte, cuivre et IFT, registres |
| `atelier.html` | Garage, carnet d'entretien, pièces, outils |
| `cave.html` | Cuverie, vendanges à encuver, assemblages, fermentations, mises en bouteille |
| `commandes.html` | Bureau (`#pc`), tablette (`#tab`), TV (`#tv`), lots, plan de palette |

`crm.html`, `traitement.html` et `vinification.html` renvoient vers les nouvelles pages.

## Données
- Réelles : parcelles, traitements des cahiers 2025-2026, cuves, prénoms. Les SIRET sont remplacés par des numéros fictifs.
- Inventées : les autres travaux, les entretiens, les pièces, le contenu des cuves, les mises, les clients, les commandes et les stocks.
- Le dépôt est public : ne pas y mettre de vraies données de clients.

## Fonctionnement
- `admin.js`, `admin.css` : espace des admins (accueil, `#/admin`), tableau des personnes, des droits et des logiciels, modifiable.
- `commun.js` : utilisateurs et droits, barre du haut, données partagées (engins, mises, lots).
- Les saisies restent dans le navigateur (localStorage). Commandes, et dans Cave les mesures, états, transferts, produits et tags, se synchronisent entre appareils par un canal public ntfy.sh. Salle à part : `?salle=xxxx`.
- Tags NFC des cuves (`cave-tags.js`) : chaque tag porte le lien `cave.html#/tag?n=12` ; on attribue la cuve au premier scan. Liste dans Cave › Paramètres › Tags NFC.
- Le choix de la personne est une simulation : il n'y a ni mot de passe ni protection dans la préversion.
- Traçabilité : lot de commande → mise → cuves → parcelles → traitements.
- Téléphone (`mobile.css`, `mobile.js`) : onglets en bas, panneaux à glisser, tableaux en fiches.
- Application installable : `manifest.webmanifest`, `sw.js` (réseau d'abord, copie locale sans réseau), icônes dans `img/app/`.
- Saisie d'une commande (`commandes-ajout.js`) : bouton « Ajouter une commande », tout en une fois ; la commande part directement à l'étiquetage. Les mails ne sont pas suivis.
- Adresses des clients (`commandes-adresses.js`) : suggestions de la Base Adresse Nationale (IGN), plusieurs adresses par client, adresse de livraison choisie par commande.
- Tablette de l'étiquetage (`commandes-serie.js`, `commandes-tablette.css`) : choisir les commandes, étiqueter vin par vin, terminer. Message du bureau affiché jusqu'à « Vu ».
- Export, étiquettes cartons (une face, 4 places), fiche « i », box et initiales à l'étiquetage (`commandes-fiche.js`).
- Étiquettes du domaine (`commandes-etiquettes.js`, `img/etiquettes/`) : vraies étiquettes, choisies selon l'habillage, l'appellation et la couleur ; une photo ajoutée dans Habillages passe devant. Aucune étiquette qui nomme un importateur : le dépôt est public.
- Réserve d'étiquettes (`commandes-reserve.js`, `img/reserve/`, `reserve.json`) : « Ajouter une photo » dans Habillages propose les images du domaine, avec recherche et groupes, ou une photo de l'appareil. Ici sans celles qui nomment un client.
- Box : Cave note leur nombre à la mise ; l'étiquetage coche ceux utilisés ; la recherche par mise les liste.
- Box vides : bouton « Box vide » dans le panneau des box (étape 2), défaisable ; la commande et la recherche par lot gardent le box (`commandes-archives.js`).
- Archives : une commande envoyée ou annulée quitte les listes 7 jours après, deux onglets, rangée par semaine d'envoi ou d'annulation (semaine ISO ; jour d'envoi demandé avec « Enlevée »), export Excel par semaine ou par année.
- Leaflet et SheetJS sont chargés depuis cdn.jsdelivr.net.
