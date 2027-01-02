/* Commandes : les vraies étiquettes du domaine (img/etiquettes/), rangées par habillage.
   Un habillage garde une clé (img, imgc) ; l'image dépend ensuite du vin : appellation, couleur, cuvée à part. */
"use strict";
/* S : Sancerre, M : Menetou-Salon. « maison » : les cuvées qui ont leur propre étiquette la gardent sous cet habillage. */
const ETQ_DOM = {
  classique: { nom: "Cherrier Frères, le Piton", S: "piton", M: "menetou-sobre", maison: { hector: "nuit-hector", essentiel: "piton-essentiel", picot: "grand-picot" } },
  staal: { nom: "Pierre Cherrier et Fils, dessin d'Erik Staal", S: "staal", M: "staal-menetou", maison: { hector: "nuit-hector", essentiel: "essentiel", picot: "grand-picot" } },
  rossignole: { nom: "Domaine de la Rossignole, l'oiseau", S: "rossignole" },
  vieilles: { nom: "Rossignole, Cuvée Vieilles Vignes", S: "vieilles-vignes" },
  mangellerie: { nom: "La Mangellerie", S: "mangellerie", M: "mangellerie-menetou" },
  renarderies: { nom: "Les Renarderies", S: "renarderies" },
  renardsobre: { nom: "Les Renarderies, sans dessin", S: "renarderies-sobre" },
  chailloux: { nom: "Les Chailloux", S: "chailloux" },
  hommes: { nom: "Les 7 Hommes", S: "sept-hommes" },
  croix: { nom: "La Croix Poignant", S: "croix-poignant" },
  fleuins: { nom: "Les Fleuins", S: "fleuins" },
  ecusson: { nom: "L'écusson", S: "ecusson" },
  monnaies: { nom: "Les monnaies", S: "monnaies" },
  aventure: { nom: "Bonne Aventure", S: "bonne-aventure", M: "bonne-aventure-menetou" },
  fleurie: { nom: "Bonne Aventure, fleurie", S: "bonne-aventure-fleurie" },
  boisbelle: { nom: "Bois-Belle", M: "bois-belle" },
  loriot: { nom: "Domaine du Loriot, la cabane", M: "loriot" },
  guerlets: { nom: "Domaine du Loriot, Les Guerlets", M: "guerlets" },
  chezeaux: { nom: "Domaine Les Chezeaux", M: "chezeaux" },
  cepage: { nom: "Les Chezeaux, Sauvignon blanc", M: "chezeaux-cepage", coul: "blanc" },
  potiers: { nom: "Les Chezeaux, Cuvée des Potiers", M: "chezeaux-potiers" },
  loup: { nom: "Les Chezeaux, Pas de Loup", M: "pas-de-loup" },
  coffret: { nom: "Coffret Nuit d'Hector", S: "coffret-hector", M: "coffret-hector" }
};
const CTR_DOM = {
  gb: { nom: "Anglaise, Cherrier Frères", S: { blanc: "contre-gb-blanc", rouge: "contre-gb-rouge", rose: "contre-gb-rose" } },
  staal: { nom: "Anglaise, Rossignole et Loriot", S: { blanc: "contre-staal-blanc", rose: "contre-staal-rose" }, M: { rouge: "contre-staal-menetou" } },
  rossignole: { nom: "Française, Domaine de la Rossignole", S: { blanc: "contre-rossignole" } }
};
const exImg = n => `img/etiquettes/${n}.jpg`;
/* La clé peut venir du canal : on ne lit que nos propres entrées */
const entree = (table, k) => typeof k === "string" && Object.hasOwn(table, k) ? table[k] : null;
const appellation = nom => /menetou/i.test(nom) ? "M" : /sancerre/i.test(nom) ? "S" : "";
const cuveeAPart = nom => /hector/i.test(nom) ? "hector" : /essentiel/i.test(nom) ? "essentiel" : /grand picot/i.test(nom) ? "picot" : "";
function etqDom(h, c) { const e = entree(ETQ_DOM, h.img); return e ? (e.maison && e.maison[cuveeAPart(c.nom)]) || e[appellation(c.nom)] || null : null; }
function contreDom(h, c) {
  const part = entree(ETQ_DOM, h.img), k = part && part.maison && cuveeAPart(c.nom);
  if (k) return k === "picot" ? "contre-grand-picot" : k === "essentiel" && h.img === "classique" ? "contre-essentiel" : null;
  const e = entree(CTR_DOM, h.imgc), a = e && e[appellation(c.nom)]; return (a && a[c.coul]) || null;
}
/* Une étiquette de Menetou-Salon ne se propose pas sur un Sancerre, et inversement */
function habConvient(h, cid) { const e = entree(ETQ_DOM, h.img), c = cuv(cid), a = appellation(c.nom); return !e || !a || (!!e[a] && (!e.coul || e.coul === c.coul)); }

/* Page Habillages : choisir l'étiquette parmi celles du domaine */
const optDom = (table, sel) => `<option value="">Aucune</option>${Object.entries(table).map(([k, e]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${esc(e.nom)}${table === ETQ_DOM ? ` (${e.S && e.M ? "Sancerre et Menetou" : e.S ? "Sancerre" : "Menetou"})` : ""}</option>`).join("")}`;
const imagesDom = (img, imgc) => { const e = entree(ETQ_DOM, img), c = entree(CTR_DOM, imgc); return [...new Set([...(e ? [e.S, e.M] : []), ...(c ? [...Object.values(c.S || {}), ...Object.values(c.M || {})] : [])].filter(Boolean))]; };
const vignettesDom = (img, imgc) => imagesDom(img, imgc).map(n => `<img src="${exImg(n)}" alt="">`).join("");
const champsDom = h => `<label class="cf-label">Image de l'étiquette<select name="img" data-dom>${optDom(ETQ_DOM, h.img)}</select></label><label class="cf-label">Image de la contre-étiquette<select name="imgc" data-dom>${optDom(CTR_DOM, h.imgc)}</select></label><div class="dom-vues">${vignettesDom(h.img, h.imgc)}</div>`;
const vignetteHab = h => { const n = imagesDom(h.img)[0], p = PHOTOS[`${h.id}:etq`]; return p || n ? `<img class="dom-mini" src="${p || exImg(n)}" alt="">` : `<span class="dom-mini"></span>`; };
document.addEventListener("change", e => { if (!e.target.matches || !e.target.matches("[data-dom]")) return; const f = e.target.form; f.querySelector(".dom-vues").innerHTML = vignettesDom(f.elements.img.value, f.elements.imgc.value); });
