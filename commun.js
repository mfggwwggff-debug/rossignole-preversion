/* Socle commun aux logiciels du domaine : utilisateurs, barre du haut, données partagées, recherche par lot.
   Préversion : tout reste dans le navigateur. Dans la version installée, ces données seront sur le serveur. */
"use strict";
const Domaine = (() => {
  const CLE = "cf-domaine-v1";
  const APPS = {
    vigne: { nom: "Vigne", url: "vigne.html#/accueil" }, atelier: { nom: "Atelier", url: "atelier.html#/garage" },
    cave: { nom: "Cave", url: "cave.html#/cuverie" }, commandes: { nom: "Commandes", url: "commandes.html#pc" },
  };
  const TOUT = Object.keys(APPS);
  const DROITS = ["Administrateur", "Consultation et édition", "Consultation", "Tablette et TV"];
  const personne = (id, nom, role, droit, apps) => ({ id, nom, role, droit, apps, actif: 1 });
  /* Le tableau rempli par le domaine le 29/12/2026. Il se modifie ensuite dans l'espace des admins (admin.js). Prénoms seulement : la page est publique. */
  const EDITION = "Consultation et édition";
  const PERSONNES = [
    personne("delphine", "Delphine", "Ventes, vinifications, bureau", "Administrateur", TOUT),
    personne("matthias", "Matthias", "Vignes, atelier, production", "Administrateur", TOUT),
    personne("anthony", "Anthony", "Atelier et vignes", EDITION, ["vigne", "atelier", "cave"]),
    personne("kevin", "Kevin Mou.", "Préparation, étiquetage, vinifications, vignes", EDITION, TOUT),
    personne("francois", "François", "Préparation, étiquetage", EDITION, ["vigne", "atelier", "commandes"]),
    personne("jean-marie", "Jean-Marie", "Vinifications", EDITION, ["vigne", "atelier", "cave"]),
    personne("sophie", "Sophie", "Ventes, commandes, préparation des commandes", EDITION, ["commandes"]),
    personne("kevin-mon", "Kevin Mon.", "Vignes, vinifications, préparation des commandes", EDITION, TOUT),
    personne("agnes", "Agnès", "Ventes, commandes, préparation des commandes", EDITION, ["commandes"]),
    personne("noel", "Noël", "Vignes, vinifications, préparation des commandes", EDITION, TOUT),
  ];
  /* Le compte des écrans n'est pas une personne : il ne figure pas dans le tableau */
  const AFFICHAGE = { id: "affichage", nom: "Affichage", role: "Écrans de l'étiquetage et de la cuverie", droit: "Affichage", apps: ["commandes", "cave"], affichage: true };
  /* Les deux points d'affichage. Le choix est gardé sur chaque appareil : l'écran se rouvre tout seul. */
  const ECRANS = {
    tv: { nom: "Étiquetage", lieu: "La TV", dit: "Le vin en cours, les commandes en attente et les messages du bureau. On regarde, on ne touche à rien.", app: "commandes", url: "commandes.html#tv" },
    cuverie: { nom: "Cuverie", lieu: "L'ordinateur de la cuverie", dit: "Le plan des cuves de Sancerre. On touche une cuve pour noter une mesure, avec son nom.", app: "cave", url: "cave.html#/ecran" },
  };
  const DEPART = {
    version: 1, vehicules: 1, utilisateur: "matthias",
    tracteurs: [
      { id: "t1", nom: "G4", type: "vendangeuse", couleur: "#E9AE12", marque: "", modele: "G4", annee: null, serie: "", immat: "", heures: 3120, heures_le: "2026-11-20", immobilise: "", photo: "" },
      { id: "t2", nom: "GS4", type: "enjambeur", couleur: "#E9AE12", marque: "", modele: "GS4", annee: null, serie: "", immat: "", heures: 4480, heures_le: "2026-10-12", immobilise: "Fuite hydraulique, pièce attendue (exemple)", photo: "" },
      { id: "t3", nom: "Tracteur vigneron", type: "vigneron", couleur: "#1F5FA8", marque: "", modele: "", annee: null, serie: "", immat: "", heures: 2265, heures_le: "2026-12-04", immobilise: "", photo: "" },
      { id: "t4", nom: "Chariot élévateur", type: "chariot", couleur: "#C8451B", marque: "", modele: "", annee: null, serie: "", immat: "", heures: 890, heures_le: "2026-06-18", immobilise: "", photo: "" },
      { id: "t5", nom: "Peugeot Expert", type: "fourgon", couleur: "#565C64", marque: "Peugeot", modele: "Expert", annee: "2018", serie: "", immat: "", heures: null, heures_le: "", immobilise: "", photo: "" },
      { id: "t6", nom: "Citroën Berlingo", type: "ludospace", couleur: "#A81214", marque: "Citroën", modele: "Berlingo", annee: "2012", serie: "", immat: "", heures: null, heures_le: "", immobilise: "", photo: "" },
    ],
    outils: [
      { id: "o1", nom: "Interceps et griffes" }, { id: "o2", nom: "Broyeur" }, { id: "o3", nom: "Rogneuse" },
      { id: "o4", nom: "Tête de récolte" }, { id: "o5", nom: "Pulvérisateur Grégoire", controle: "2024-03-15" }, { id: "o6", nom: "Semoir ventral" },
    ],
    plans: [
      { id: 1, tracteur: "t1", nom: "Vidange et filtre à huile", zone: "moteur", h: 250, mois: 12, piece: 1 }, { id: 2, tracteur: "t1", nom: "Filtre à gasoil", zone: "filtres", h: 500, mois: 12, piece: 2 },
      { id: 3, tracteur: "t1", nom: "Filtre hydraulique", zone: "hydraulique", h: 1000, mois: 24, piece: 4 }, { id: 4, tracteur: "t2", nom: "Vidange et filtre à huile", zone: "moteur", h: 250, mois: 12, piece: 1 },
      { id: 5, tracteur: "t2", nom: "Filtre de cabine", zone: "cabine", h: 500, mois: 12, piece: 5 }, { id: 6, tracteur: "t3", nom: "Vidange et filtre à huile", zone: "moteur", h: 250, mois: 12, piece: 3 },
      { id: 7, tracteur: "t3", nom: "Filtre à air", zone: "filtres", h: 500, mois: 12, piece: 6 }, { id: 8, tracteur: "t3", nom: "Graissage et pression des pneus", zone: "roues", h: 50, mois: 3, piece: null },
      { id: 9, tracteur: "t4", nom: "Vérification générale périodique", zone: "cabine", h: null, mois: 6, piece: null },
    ],
    entretiens: [
      { id: 1, tracteur: "t1", date: "2026-03-10", heures: 2890, plan: 1, op: "Vidange et filtre à huile", zone: "moteur", piece: 1, qte: 1, qui: "Matthias", cout: 118, note: "" },
      { id: 2, tracteur: "t1", date: "2026-01-15", heures: 2850, plan: 2, op: "Filtre à gasoil", zone: "filtres", piece: 2, qte: 1, qui: "Anthony", cout: 34, note: "" },
      { id: 3, tracteur: "t1", date: "2025-12-02", heures: 2840, plan: 3, op: "Filtre hydraulique", zone: "hydraulique", piece: 4, qte: 1, qui: "Matthias", cout: 76, note: "" },
      { id: 4, tracteur: "t2", date: "2026-02-20", heures: 4260, plan: 4, op: "Vidange et filtre à huile", zone: "moteur", piece: 1, qte: 1, qui: "Anthony", cout: 118, note: "" },
      { id: 5, tracteur: "t2", date: "2025-11-28", heures: 4210, plan: 5, op: "Filtre de cabine", zone: "cabine", piece: 5, qte: 1, qui: "Anthony", cout: 42, note: "" },
      { id: 6, tracteur: "t3", date: "2026-12-04", heures: 2265, plan: 6, op: "Vidange et filtre à huile", zone: "moteur", piece: 3, qte: 1, qui: "Anthony", cout: 96, note: "" },
      { id: 7, tracteur: "t3", date: "2026-04-02", heures: 2040, plan: 7, op: "Filtre à air", zone: "filtres", piece: 6, qte: 1, qui: "Anthony", cout: 51, note: "" },
      { id: 8, tracteur: "t3", date: "2026-10-05", heures: 2230, plan: 8, op: "Graissage et pression des pneus", zone: "roues", piece: null, qte: 0, qui: "Anthony", cout: 0, note: "" },
      { id: 9, tracteur: "t4", date: "2026-08-18", heures: null, plan: 9, op: "Vérification générale périodique", zone: "cabine", piece: null, qte: 0, qui: "Matthias", cout: 140, note: "" },
    ],
    pieces: [
      { id: 1, nom: "Filtre à huile", ref: "EX-1001", empl: "Étagère A1", qte: 3, seuil: 2, tracteurs: ["t1", "t2"] }, { id: 2, nom: "Filtre à gasoil", ref: "EX-1002", empl: "Étagère A1", qte: 1, seuil: 2, tracteurs: ["t1", "t2"] },
      { id: 3, nom: "Filtre à huile", ref: "EX-2001", empl: "Étagère A2", qte: 2, seuil: 1, tracteurs: ["t3"] }, { id: 4, nom: "Filtre hydraulique", ref: "EX-1004", empl: "Étagère A3", qte: 1, seuil: 1, tracteurs: ["t1", "t2"] },
      { id: 5, nom: "Filtre de cabine", ref: "EX-1005", empl: "Étagère B1", qte: 0, seuil: 1, tracteurs: ["t1", "t2"] }, { id: 6, nom: "Filtre à air", ref: "EX-2006", empl: "Étagère A2", qte: 2, seuil: 1, tracteurs: ["t3"] },
      { id: 7, nom: "Huile moteur (bidon de 20 L)", ref: "EX-3001", empl: "Local huiles", qte: 4, seuil: 2, tracteurs: ["t1", "t2", "t3"] }, { id: 8, nom: "Courroie de rogneuse", ref: "EX-4001", empl: "Panneau mural", qte: 2, seuil: 1, tracteurs: [] },
    ],
    // Qui travaille au domaine : la même liste dans les quatre logiciels
    operateurs: PERSONNES.map(p => ({ v: p.nom, actif: 1 })), alias: {}, personnes: PERSONNES,
    // Vendanges envoyées par Vigne, en attente d'encuvage dans Cave
    apports: [],
    // Mises en bouteille (Cave) et lots de commande (Commandes)
    mises: [
      { num: "M26-01", date: "2026-09-02", cuvee: "c6", lib: "Menetou-Salon blanc 2025", cuves: ["9"], vol: 66, bouteilles: 8800, box: 16, app: "M", op: 4, compo: [["LES LOGES", 26], ["GRAND PRE", 40]], exemple: true },
      { num: "M26-02", date: "2026-10-05", cuvee: "c1", lib: "Sancerre blanc 2025", cuves: ["CE4"], vol: 60, bouteilles: 8000, box: 15, app: "S", op: 412, compo: [["ROSSIGNOLE", 22], ["MILLOTTES", 20], ["COLLIOTS", 18]], exemple: true },
      { num: "M26-03", date: "2026-06-11", cuvee: "c5", lib: "Sancerre rosé 2025", cuves: [], vol: 20, bouteilles: 2660, box: 5, app: "S", op: null, compo: [["CABANE", 6], ["CHAUMES ST PÈRE", 14]], exemple: true },
      { num: "M25-07", date: "2025-06-24", cuvee: "c2", lib: "Sancerre blanc « Nuit d’Hector » 2022", cuves: [], vol: 8, bouteilles: 1060, box: 2, app: "S", op: null, compo: [], exemple: true },
      { num: "M25-09", date: "2025-09-10", cuvee: "c4", lib: "Sancerre rouge 2024", cuves: [], vol: 25, bouteilles: 3330, box: 7, app: "S", op: null, compo: [], exemple: true },
      { num: "M26-04", date: "2026-06-12", cuvee: "c3", lib: "Sancerre blanc « L’Essentiel » 2025", cuves: [], vol: 10, bouteilles: 1330, box: 3, app: "S", op: null, compo: [], exemple: true },
      { num: "M25-10", date: "2025-09-11", cuvee: "c7", lib: "Menetou-Salon rouge 2024", cuves: [], vol: 18, bouteilles: 2400, box: 5, app: "M", op: null, compo: [], exemple: true },
      { num: "M25-11", date: "2025-09-12", cuvee: "c8", lib: "Sancerre blanc « Grand Picot » 2024", cuves: [], vol: 12, bouteilles: 1600, box: 3, app: "S", op: null, compo: [], exemple: true },
      { num: "M25-12", date: "2025-09-15", cuvee: "c9", lib: "Sancerre rouge « Grand Picot » 2023", cuves: [], vol: 9, bouteilles: 1200, box: 3, app: "S", op: null, compo: [], exemple: true },
    ],
    lots: [
      { num: "L26-021", commande: 1042, client: "Brussels Wine Import", date: "2026-12-24", lignes: [{ cuvee: "Sancerre blanc 2025", qte: 240, mises: ["M26-02"] }, { cuvee: "Menetou-Salon blanc 2025", qte: 120, mises: ["M26-01"] }] },
      { num: "L26-022", commande: 1044, client: "Les Caves Ligériennes", date: "2026-12-25", lignes: [{ cuvee: "Menetou-Salon blanc 2025", qte: 600, mises: ["M26-01"] }] },
    ],
    resume: { mails: 3, averifier: 0, etiquetage: 2, pretes: 1, enlevement: 1 },
    journal: [],
  };
  /* Engins : une image par type, teintée à la couleur choisie dans Atelier › Paramètres */
  const compteur = t => (["fourgon", "grandfourgon", "ludospace"].includes((t || {}).type) ? "km" : "h"); const ENGINS = { vendangeuse: { nom: "Machine à vendanger", couleur: "#E9AE12" }, enjambeur: { nom: "Enjambeur", couleur: "#E9AE12" }, vigneron: { nom: "Tracteur vigneron", couleur: "#1F5FA8" }, chariot: { nom: "Chariot élévateur", couleur: "#C8451B" }, fourgon: { nom: "Fourgon", couleur: "#565C64" }, ludospace: { nom: "Petit utilitaire", couleur: "#A81214" }, quad: { nom: "Quad", couleur: "#2C6B3F" }, agricole: { nom: "Tracteur agricole", couleur: "#2C6B3F" }, grandtracteur: { nom: "Grand tracteur", couleur: "#2C6B3F" }, minitracteur: { nom: "Mini-tracteur", couleur: "#D9661A" }, tractopelle: { nom: "Mini-tractopelle", couleur: "#E9AE12" }, grandfourgon: { nom: "Grand fourgon", couleur: "#FFFFFF" }, minipelle: { nom: "Mini-pelle", couleur: "#D9661A" } };
  const COULEURS = { "#E9AE12": "Jaune", "#D9661A": "Orange", "#C8451B": "Rouge orangé", "#A81214": "Rouge", "#2C6B3F": "Vert", "#1F5FA8": "Bleu", "#FFFFFF": "Blanc", "#B9BDC1": "Gris clair", "#565C64": "Gris foncé", "#26282B": "Noir" };
  const engin = t => { const k = ENGINS[t.type] ? t.type : "vigneron", c = /^#[0-9a-f]{6}$/i.test(t.couleur || "") ? t.couleur : ENGINS[k].couleur; return `<span class="engin" style="--teinte:${c};--forme:url(img/engins/${k}-peinture.webp)"><img src="img/engins/${k}.webp" alt="" width="640" height="459" decoding="async"><i></i><img class="eclat" src="img/engins/${k}-reflet.webp" alt="" decoding="async"></span>`; };
  const copie = o => JSON.parse(JSON.stringify(o));
  function charger() { try { const d = JSON.parse(localStorage.getItem(CLE)); if (d && d.version === DEPART.version) { d.outils.forEach(o => { if (o.nom === "Machine à vendanger") o.nom = "Tête de récolte"; }); d.apports.forEach(x => { if (x.kg && !x.hl) { x.hl = Math.round(x.kg / 134); delete x.kg; } });
    d.tracteurs.forEach(t => { if (t.couleur) return; if (t.id === "t1" && t.type === "enjambeur") t.type = "vendangeuse"; t.couleur = (DEPART.tracteurs.find(x => x.id === t.id) || {}).couleur || ENGINS[t.type] && ENGINS[t.type].couleur || "#8A9096"; });
    if (!d.vehicules) { d.vehicules = 1; DEPART.tracteurs.filter(t => ["t5", "t6"].includes(t.id) && !d.tracteurs.some(x => x.id === t.id || new RegExp(t.modele, "i").test(x.nom + " " + (x.modele || "")))).forEach(t => d.tracteurs.push(copie(t))); }
    if (!d.operateurs) { d.operateurs = copie(DEPART.operateurs); d.alias = {}; }
    if (!d.personnes) { d.personnes = copie(PERSONNES); DEPART.operateurs.filter(o => !d.operateurs.some(x => x.v === o.v) && !(d.alias || {})[o.v]).forEach(o => d.operateurs.push(copie(o))); } return d; } } catch (e) { /* stockage illisible */ } return copie(DEPART); }
  let D = charger();
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(D)); return true; } catch (e) { return false; } }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const alias = n => { let x = n, k = 0; while (D.alias && D.alias[x] && k++ < 9) x = D.alias[x]; return x; };
  const compte = p => ({ ...p, nom: alias(p.nom), tablette: p.droit === "Tablette et TV" });
  const comptes = () => [...D.personnes.filter(p => p.actif).map(compte), AFFICHAGE];
  const utilisateur = () => { const l = comptes(); return l.find(x => x.id === D.utilisateur) || l.find(x => x.id === "matthias") || l[0]; };
  const operateurs = garde => [...new Set([...(D.operateurs || []).filter(o => o.actif).map(o => o.v), ...(garde || [])])];
  /* Cave : seules les personnes à qui la Cave est ouverte (Espace des admins) sont proposées */
  const quiCave = garde => [...new Set([...D.personnes.filter(p => p.actif && p.droit !== "Consultation" && p.apps.includes("cave")).map(p => alias(p.nom)), ...(garde || [])])];
  const jourIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  /* Barre du haut, identique dans tous les logiciels */
  const liens = app => utilisateur().affichage ? `<a href="./#ecran">Changer d'écran</a>` : utilisateur().apps.map(k => `<a href="${utilisateur().tablette ? "commandes.html#tab" : APPS[k].url}" class="s-${k}" ${k === app ? 'aria-current="page"' : ""}>${APPS[k].nom}</a>`).join("");
  const choixUtilisateur = () => `<label class="s-qui"><span>Vous êtes</span><select data-domaine="utilisateur" aria-label="Vous êtes">${comptes().map(u => `<option value="${u.id}" ${u.id === utilisateur().id ? "selected" : ""}>${esc(u.nom)}</option>`).join("")}</select></label>`;
  function barre(app) {
    const el = document.getElementById("suite"); if (!el) return; appCourante = app;
    el.innerHTML = `<a class="s-accueil" href="./">Domaine</a><nav aria-label="Logiciels">${liens(app)}</nav><span class="s-fin">${Mode.bouton()}<button type="button" class="s-pre" aria-haspopup="dialog">Préversion</button>${choixUtilisateur()}</span>`;
    if (utilisateur().affichage) {
      const e = ECRANS[D.ecran];
      if (!app) { if (e && location.hash !== "#ecran") location.replace(e.url); } else if (!e) location.replace("./#ecran"); else if (e.app !== app) location.replace(e.url);
      return;
    }
    if (app && !utilisateur().apps.includes(app)) {
      document.documentElement.classList.remove("avec-intro");
      const v = document.createElement("div"); v.className = "s-refus"; v.setAttribute("role", "alert");
      v.innerHTML = `<h1>${esc(utilisateur().nom)} n'a pas accès à ${APPS[app].nom}</h1><p>Ses logiciels : ${esc(utilisateur().apps.map(k => APPS[k].nom).join(", ") || "aucun")}. Changez d'utilisateur en haut à droite pour continuer l'essai.</p><p><a href="./">Revenir à l'accueil</a></p>`;
      document.body.appendChild(v);
    }
  }
  document.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.domaine === "utilisateur") { D = charger(); D.utilisateur = e.target.value; sauver(); location.reload(); } });

  /* Un seul repère « Préversion » : ce qui est vrai, ce qui est inventé, et la remise à zéro */
  const NOTES = {
    accueil: ["<strong>Vrais :</strong> parcelles, traitements des cahiers 2025 et 2026, cuves, prénoms.", "<strong>Inventés :</strong> autres travaux, entretiens, pièces, contenu des cuves, mises, clients, commandes, stocks."],
    vigne: ["<strong>Vrais :</strong> parcelles et traitements phyto, repris de vos cahiers 2025 et 2026.", "<strong>Inventés :</strong> les autres travaux, les prestataires et les pieds morts.", "Les SIRET sont remplacés par des numéros fictifs.", "Les sauvegardes et l'import Excel sont simulés. Dans la version installée, les registres s'enregistrent seuls sur le serveur."],
    atelier: ["<strong>Vrais :</strong> les noms G4 et GS4, repris de vos cahiers, l'Expert et le Berlingo.", "<strong>Inventés :</strong> les autres engins, les heures, les entretiens et les pièces.", "Les photos ajoutées restent sur cet appareil."],
    cave: ["<strong>Vraies :</strong> les cuves, leurs capacités et leurs emplacements.", "<strong>Inventés :</strong> les fûts, le contenu des cuves, les opérations, les mises et les numéros de lot. Le format des numéros sera le vôtre."],
    commandes: ["<strong>Inventés :</strong> clients, commandes, stocks, lots et dimensions des cartons.", "Les essais sont partagés en direct entre les appareils par un service public. N'entrez pas de vraies données de clients."],
  };
  let appCourante = null;
  function preversion() {
    let d = document.getElementById("s-notes"); if (!d) { d = document.createElement("dialog"); d.id = "s-notes"; document.body.appendChild(d); d.addEventListener("click", e => { if (e.target === d || e.target.closest(".s-ok, .s-zero")) d.close(); }); }
    d.innerHTML = `<div class="s-boite"><h2>Vous êtes sur la préversion</h2><ul>${NOTES[appCourante || "accueil"].map(x => `<li>${x}</li>`).join("")}</ul><p>${appCourante === "commandes" ? "Cette page est publique." : appCourante === "cave" ? "Vos essais restent dans ce navigateur, sauf les mesures, états, transferts, produits et tags, partagés entre appareils par un service public. Cette page est publique : pas de vraies données." : "Vos essais restent dans ce navigateur. Cette page est publique : pas de vraies données de clients."}</p><div class="s-actions">${appCourante ? `<button type="button" class="s-zero" data-act="reinit">Remettre ${APPS[appCourante].nom} à zéro</button>` : `<button type="button" class="s-zero" id="zero">Tout remettre à zéro</button>`}<button type="button" class="s-ok" autofocus>Fermer</button></div></div>`;
    d.showModal();
  }
  document.addEventListener("click", e => { if (e.target.closest(".s-pre")) preversion(); });

  /* Noms de vignes et de communes : lisibles à l'écran, inchangés dans les registres */
  const ACCENTS = { derriere: "derrière", pre: "pré", huitriere: "huîtrière", cornee: "cornée", legere: "légère", carriere: "carrière", chandeliere: "chandelière" }, PETITS = ["le", "la", "les", "de", "du", "des", "aux", "et", "au"];
  const titre = s => String(s || "").toLowerCase().split(/([\s-]+)/).map((m, i) => { const x = ACCENTS[m] || m; return i && PETITS.includes(x) ? x : x.charAt(0).toUpperCase() + x.slice(1); }).join("");
  const societe = n => /CHERRIER PIERRE/i.test(n) ? "Sancerre, SCEV Cherrier" : /CHEZEAUX/i.test(n) ? "Menetou-Salon, Les Chezeaux" : /CARPENTIER/i.test(n) ? "Bensi, De Carpentier" : n === String(n).toUpperCase() ? titre(n) : n;
  /* Remplace, dans le texte affiché seulement, chaque nom connu écrit en majuscules */
  function lisible(html, noms) {
    const l = [...new Set(noms)].filter(n => n && n.length > 2 && n === n.toUpperCase() && /[A-Z]/.test(n)).sort((a, b) => b.length - a.length); if (!l.length) return html;
    const re = new RegExp("(?<![\\p{L}_-])(" + l.map(n => esc(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\p{L}_-])", "gu");
    return html.replace(/>([^<]+)</g, (m, t) => ">" + t.replace(re, titre) + "<");
  }

  /* Dessine une page sans refaire le menu de gauche. Sur tablette, un menu refait à chaque appui recharge son logo, perd son défilement, et tout tressaute.
     On ne touche qu'à ce qui change dans le menu (rubrique choisie, compteurs) ; le reste de la page est remplacé. Sur téléphone, mobile.js range le menu ailleurs : tout est redessiné. */
  let menuDe = null; const petit = matchMedia("(max-width: 760px)");
  /* Même fiche redessinée (case cochée, saisie refusée, commande mise à jour) : le volet et la liste restent où ils étaient */
  const defilements = () => { const v = document.querySelector(".cf-detail"), g = v && v.parentNode.querySelector(":scope > :is(.principal, .liste)"), t = v && v.querySelector(":scope > :is(.v-tete, div)"); return v && { v, g, cle: location.hash + "|" + (t ? t.textContent : ""), y: v.scrollTop, x: g ? g.scrollLeft : 0 }; };
  function poser(el, html) { const a = defilements(); dessiner(el, html); const b = a && defilements(); if (!b) return; if (b.g) b.g.scrollLeft = a.x; if (a.cle === b.cle) b.v.scrollTop = a.y; }
  function dessiner(el, html) {
    const t = document.createElement("template"); t.innerHTML = html; const neuf = t.content.querySelector(".cf-nav"), nav = el.querySelector(".cf-nav");
    const src = neuf ? [...neuf.children].map(x => x.cloneNode(true)) : null, avant = menuDe && menuDe.nav === nav ? menuDe.src : null;
    if (petit.matches || !nav || !neuf || !avant || avant.length !== src.length || nav.children.length !== src.length || src.some((x, i) => x.tagName !== nav.children[i].tagName)) { el.replaceChildren(t.content); menuDe = neuf ? { nav: neuf, src } : null; return; }
    [...nav.children].forEach((x, i) => {
      const n = src[i], a = avant[i], s = x.querySelector("select");
      if (n.isEqualNode(a) && !(s && s.value !== neuf.children[i].querySelector("select").value)) return;
      if (n.tagName !== "A") { x.replaceWith(n.cloneNode(true)); return; }
      [...x.attributes].forEach(y => { if (!n.hasAttribute(y.name)) x.removeAttribute(y.name); }); [...n.attributes].forEach(y => { if (x.getAttribute(y.name) !== y.value) x.setAttribute(y.name, y.value); });
      if (n.innerHTML !== a.innerHTML) x.innerHTML = n.innerHTML;
    });
    menuDe = { nav, src }; const suite = [...neuf.parentNode.childNodes].filter(x => x !== neuf); [...nav.parentNode.childNodes].forEach(x => { if (x !== nav) x.remove(); }); nav.after(...suite);
  }

  /* Changement d'adresse : une autre page s'ouvre en haut ; une fiche ouverte ou fermée dans la même page laisse la liste en place, centrée sur l'élément choisi */
  function naviguer(dessiner) {
    let page = location.hash.split("?")[0], choisi = ""; const calme = matchMedia("(prefers-reduced-motion: reduce)"), tel = matchMedia("(max-width: 860px)"), adresse = e => e.dataset.href || e.getAttribute("href") || "";
    const actuel = () => document.querySelector(".cf-detail") && [...document.querySelectorAll('main tr[aria-selected="true"], main a.cv[aria-current="true"], main a.pc[aria-current="true"]')][0];
    const noter = () => { const e = actuel(); choisi = e ? adresse(e) : ""; }; setTimeout(noter, 0);
    addEventListener("hashchange", () => {
      const y = scrollY, avant = choisi, meme = page === location.hash.split("?")[0]; page = location.hash.split("?")[0]; dessiner(); noter();
      const e = !meme || document.querySelector("main .messages") ? null : actuel() || (avant && [...document.querySelectorAll("main tr[data-href], main a.cv, main a.pc")].find(x => adresse(x) === avant));
      if (!e) { scrollTo(0, 0); return; } scrollTo(0, y);
      /* Plan plus large que la place : le faire glisser pour que la cuve choisie soit au milieu */
      const pl = e.closest(".plan-d"); if (pl) { const r = e.getBoundingClientRect(), p = pl.getBoundingClientRect(); pl.scrollLeft += r.left + r.width / 2 - p.left - p.width / 2; }
      if (!tel.matches) { const r = e.getBoundingClientRect(); scrollTo({ top: Math.max(0, scrollY + r.top + r.height / 2 - innerHeight / 2), behavior: calme.matches ? "auto" : "smooth" }); }
    });
  }

  /* Recherche d'un numéro de lot, dans les deux sens */
  const norm = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  function chercherLot(q) {
    const n = norm(q); if (!n) return null; D = charger();
    const lot = D.lots.find(l => norm(l.num) === n);
    if (lot) return { type: "commande", lot, mises: [...new Set(lot.lignes.flatMap(l => l.mises))].map(m => D.mises.find(x => x.num === m) || { num: m, inconnue: true }) };
    const mise = D.mises.find(m => norm(m.num) === n);
    if (mise) return { type: "mise", mise, lots: D.lots.filter(l => l.lignes.some(x => x.mises.includes(mise.num))) };
    return null;
  }
  return {
    APPS, DROITS, comptes, ECRANS, barre, chercherLot, esc, jourIso, utilisateur, titre, societe, lisible, preversion, naviguer, poser, ENGINS, COULEURS, engin, compteur, alias, operateurs, quiCave, ouvrirChoix: null,
    get d() { return D; }, relire() { D = charger(); return D; },
    modifier(f) { D = charger(); const r = f(D); const ok = sauver(); return ok === false ? false : r; },
    id: l => l.reduce((m, x) => Math.max(m, +x.id || 0), 0) + 1,
    departAtelier() { const c = copie(DEPART); return { tracteurs: c.tracteurs, outils: c.outils, plans: c.plans, entretiens: c.entretiens, pieces: c.pieces }; },
    /* Un nom corrigé suit partout ; un nom retiré n'est plus proposé mais reste dans l'historique */
    opNote(avant, nom) {
      nom = String(nom || "").trim(); if (!nom) return "Indiquez un nom."; const l = charger().operateurs; if (l.some(o => o.v !== avant && o.v.toLowerCase() === nom.toLowerCase())) return `${nom} est déjà dans la liste.`;
      this.modifier(d => { if (!avant) { d.operateurs.push({ v: nom, actif: 1 }); return; } if (avant === nom) return; d.operateurs.find(o => o.v === avant).v = nom; delete d.alias[nom]; d.alias[avant] = nom; d.entretiens.forEach(e => { if (!e.garage && e.qui === avant) e.qui = nom; }); }); return "";
    },
    /* Les personnes, leurs droits et leurs logiciels (espace des admins). Sans id, on ajoute. Rien n'est effacé : on retire, puis on remet. Rend un message si c'est refusé. */
    personnes: () => D.personnes.map(p => ({ ...compte(p), op: D.operateurs.some(o => o.actif && o.v === alias(p.nom)) })),
    personneNote(id, f) {
      D = charger(); const p = D.personnes.find(x => x.id === id), avant = p ? alias(p.nom) : "", nom = String(f.nom ?? avant).trim().replace(/\s+/g, " ");
      if (!nom) return "Indiquez un nom.";
      if ([AFFICHAGE, ...D.personnes].some(x => !(p && x.id === id) && alias(x.nom).toLowerCase() === nom.toLowerCase())) return `${nom} est déjà dans la liste.`;
      const n = { ...(p || { role: "", droit: EDITION, apps: [], actif: 1 }), ...f, nom }; delete n.op;
      if (!DROITS.includes(n.droit)) return "Droit inconnu.";
      if (!D.personnes.some(x => { const y = x === p ? n : x; return y.actif && y.droit === "Administrateur"; }) && !(!p && n.droit === "Administrateur")) return "Il faut garder au moins un administrateur.";
      const op = f.op ?? (p ? D.operateurs.some(o => o.actif && o.v === avant) : false);
      if (p && avant !== nom && D.operateurs.some(o => o.v === avant)) { const err = this.opNote(avant, nom); if (err) return err; }
      const ok = this.modifier(d => {
        if (p) Object.assign(d.personnes.find(x => x.id === id), n); else { delete d.alias[nom]; d.personnes.push({ ...n, id: "p" + Date.now().toString(36) }); }
        const o = d.operateurs.find(x => x.v === nom); if (o) o.actif = op && n.actif ? 1 : 0; else if (op && n.actif) d.operateurs.push({ v: nom, actif: 1 });
      });
      return ok === false ? "L'enregistrement a échoué sur cet appareil." : "";
    },
    opBascule(v) { this.modifier(d => { const o = d.operateurs.find(x => x.v === v); if (o) o.actif = o.actif ? 0 : 1; }); },
    departCave() { const c = copie(DEPART); return { apports: [], mises: c.mises }; },
    remettreAZero() { try { localStorage.setItem("domaine-cave-depuis", Date.now()); Object.keys(localStorage).filter(k => /^(cf-|rossi)/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien à effacer */ } D = copie(DEPART); },
  };
})();

/* Écrans d'affichage : dessinés en 1920 × 1080, puis agrandis ou réduits pour remplir l'appareil, qui ne se met pas en veille */
(() => {
  const taille = () => document.documentElement.style.setProperty("--ech", Math.min(innerWidth / 1920, innerHeight / 1080)); taille(); addEventListener("resize", taille);
  let verrou = null; const veiller = () => { if (!verrou && !document.hidden && navigator.wakeLock && document.querySelector(".sc")) navigator.wakeLock.request("screen").then(v => { verrou = v; v.addEventListener("release", () => { verrou = null; }); }).catch(() => {}); };
  setInterval(veiller, 15000); document.addEventListener("visibilitychange", veiller);
})();

/* Application installée : ouverture sans réseau, et toujours la dernière version quand il y en a */
(() => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const appli = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; document.documentElement.classList.toggle("appli", appli); if (!appli) return;
  /* Laissée ouverte plus d'une heure : on recharge, sauf si une saisie est en cours */
  let cache = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) { cache = Date.now(); return; } if (cache && Date.now() - cache > 36e5 && navigator.onLine && !document.querySelector("form.saisie, .recap, #modal.on, .m-panneau form")) location.reload(); });
})();

/* Logo du domaine en tête de tout ce qui s'imprime ou part en PDF (demande du 01/01/2027) */
(() => {
  const logo = new Image(); logo.src = "img/logo.png"; logo.alt = "Cherrier Frères"; logo.className = "logo-imprime";
  const style = document.createElement("style"); style.textContent = ".logo-imprime { display: none; } @media print { .logo-imprime { display: block; width: 38mm; height: auto; margin: 0 auto 4mm; } }"; document.head.appendChild(style);
  addEventListener("beforeprint", () => {
    const cible = document.body.classList.contains("en-impression") ? document.getElementById("impression") : document.querySelector("#modal.on #mbox") || document.body;
    if (cible && !cible.querySelector(".asm-tete img, .logo-fiche, :scope > .logo-imprime")) cible.prepend(logo);
  });
  addEventListener("afterprint", () => logo.remove());
})();

/* Ordinateur : le volet de droite s'arrête au bas de la fenêtre, même quand le titre de la page est encore visible au-dessus ; on peut donc toujours le faire défiler jusqu'au bout */
(() => {
  let prevu = 0; const style = document.documentElement.style, noter = (n, v) => { if (style.getPropertyValue(n) === v) return false; style.setProperty(n, v); return true; };
  const regler = () => {
    prevu = 0; const v = document.querySelector(".zone > .cf-detail, .corps:not(.tableau) > .cf-detail"); if (!v) return; const haut = Math.round(v.parentNode.getBoundingClientRect().top);
    /* La carte prévient Leaflet de sa nouvelle hauteur */
    if (v.classList.contains("carte-detail")) { if (noter("--haut-carte", haut + Math.round(scrollY) + "px")) dispatchEvent(new Event("resize")); return; }
    noter("--haut-volet", Math.min(Math.max(46, haut), Math.max(46, innerHeight - 260)) + "px");
  };
  const demander = () => { if (!prevu) prevu = requestAnimationFrame(regler); };
  addEventListener("scroll", demander, { passive: true }); addEventListener("resize", demander); new MutationObserver(demander).observe(document.documentElement, { childList: true, subtree: true }); demander();
})();
