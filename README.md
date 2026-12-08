# Cherrier Frères — démos des logiciels (préversions d'essai)

Page d'accueil (`index.html`) : choix entre les deux démos. Tout fonctionne dans le navigateur, sans rien installer.

## Gestion des commandes — `crm.html`
Présentation + trois vues : ordinateur du bureau, tablette du poste d'étiquetage, TV de l'atelier.

- Les données sont **fictives**.
- Les appareils qui ouvrent le lien se synchronisent en direct via un canal public ntfy.sh. Ne pas saisir de vraies données clients.
- Lien direct vers une vue : `crm.html#pres`, `#pc`, `#tab`, `#tv`. Salle privée : `crm.html?salle=xxxx`.
- Les anciens liens (`…/#pc`, `…/?salle=xxxx#tab`) redirigent automatiquement vers `crm.html`.

## Cahier de traitement — `traitement.html`
Version navigateur de l'application installée sur la tour : traitements, saisie multi-parcelles et mélanges, parcelles, cuivre et IFT, registre Excel, référentiels, sauvegardes (simulées).

- Données : le cahier Rossignole 2026 **anonymisé** (SIRET fictif, applicateurs renommés, sans coordonnées GPS).
- Les saisies restent dans le navigateur (localStorage) ; bouton « Remettre la démo à zéro » en haut à droite.
- Liens directs : `traitement.html#/traitements`, `#/nouveau`, `#/suivi`, `#/registres`.
- Le registre Excel est produit avec SheetJS (chargé depuis cdn.jsdelivr.net).
