# Cherrier Frères — démos des logiciels (préversions d'essai)

Page d'accueil (`index.html`) : choix entre les trois démos. Tout fonctionne dans le navigateur, sans rien installer.

## Gestion des commandes — `crm.html`
Présentation + trois vues : ordinateur du bureau, tablette du poste d'étiquetage, TV de l'atelier.

- Les données sont **fictives**.
- Les appareils qui ouvrent le lien se synchronisent en direct via un canal public ntfy.sh. Ne pas saisir de vraies données clients.
- Lien direct vers une vue : `crm.html#pres`, `#pc`, `#tab`, `#tv`. Salle privée : `crm.html?salle=xxxx`.
- Les anciens liens (`…/#pc`, `…/?salle=xxxx#tab`) redirigent automatiquement vers `crm.html`.

## Cahier de traitement — `traitement.html`
Version navigateur de l'application installée sur la tour : traitements, saisie multi-parcelles et mélanges, parcelles et îlots, carte du domaine, cuivre et IFT (chimique et biocontrôle), registre Excel, référentiels, sauvegardes (simulées).

- Données : l'historique réel 2025-2026 chargé au premier lancement de l'application (2 sociétés, 51 parcelles, 1 335 lignes) ; seuls les **SIRET sont remplacés** par des numéros fictifs.
- Les saisies restent dans le navigateur (localStorage) ; bouton « Remettre la démo à zéro » en haut à droite.
- Liens directs : `traitement.html#/traitements`, `#/nouveau`, `#/carte`, `#/suivi`, `#/registres`.
- Le registre Excel est produit avec SheetJS, la carte avec Leaflet (tous deux chargés depuis cdn.jsdelivr.net) ; fonds IGN Géoplateforme, schéma dessiné si indisponibles.

## Vinifications — `vinification.html`
Remplace les classeurs Excel du dossier « Vinifs EC » (CuverieEC, Répartitions Assemblages SA/MS, Outils calcul, Imprimables, Archives) : cuverie avec contenu et composition de chaque cuve, saisie des opérations (entrée, soutirage, apport, mesure, sortie, état), répartition d'assemblage (même calcul que la macro « Assembler »), essais d'assemblage en labo, suivi des fermentations et degré probable, journal de cave, outils de calcul (SO₂, répartition d'un volume, apports), fiches HACCP à imprimer, archives et exports Excel.

- Cuverie : les listes de choix des fichiers « Répartitions Assemblages » (SA et MS), plus C18 et C27 présentes dans CuverieEC ; les cuves sans capacité sont des cuves flexibles.
- Historique de vendange 2026 **fictif** (lots, volumes, densités, apports) pour pouvoir tester.
- L'état des cuves est recalculé à partir du journal ; une opération qui rendrait le journal incohérent est refusée.
- Les saisies restent dans le navigateur (localStorage) ; bouton « Remettre la démo à zéro » en haut à droite.
- Liens directs : `vinification.html#/cuverie`, `#/saisie`, `#/fermentations`, `#/assemblage`, `#/essais`, `#/journal`, `#/outils`, `#/imprimables`, `#/archives`, `#/referentiels`.
- Exports Excel avec SheetJS (cdn.jsdelivr.net).
