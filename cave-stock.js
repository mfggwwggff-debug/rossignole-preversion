/* Les fichettes des cuves (demande du 01/01/2027) : pour chaque vin, plusieurs parcelles et cuves d'origine, sans proportions,
   et ce qui lui a déjà été fait avant d'entrer dans le logiciel. */
const ACTIONS_AVANT = ["Soutirage", "Assemblage", "Apport de produit", "Sulfitage", "Collage", "Filtration", "Bâtonnage", "Autre"];
const ligneAvant = () => `<div class="sk-act"><input class="petit-champ" type="date" name="a-date" max="${auj()}" aria-label="Date, si elle est connue"><select class="petit-champ" name="a-action" aria-label="Action"><option value="">Action…</option>${opts(ACTIONS_AVANT)}</select><input class="petit-champ" name="a-texte" maxlength="80" placeholder="Précision (produit, dose…)" aria-label="Précision"></div>`;
const caseOr = (n, v, lib) => `<label class="sk-case"><input type="checkbox" name="${n}" value="${esc(v)}"><span>${esc(lib)}</span></label>`;
function detailStock(c, l) {
  return `<tr class="sk-detail" data-detail="${c.id}" hidden><td colspan="8"><div class="sk-blocs">
    <fieldset><legend>Parcelles d'origine</legend><div class="sk-cases">${(S.parcelles[S.app] || []).map(p => caseOr("parc", p, p)).join("")}</div><input class="petit-champ sk-autre" name="parc-autre" placeholder="Autre origine" aria-label="Autre origine"></fieldset>
    <fieldset><legend>Cuves d'où il vient</legend><div class="sk-cases">${l.map(k => caseOr("venu", k.id, k.nom)).join("")}</div></fieldset>
    <fieldset><legend>Déjà fait sur ce vin</legend><div class="sk-acts">${ligneAvant()}</div><button type="button" class="cf-btn" data-sk="plus">Ajouter une action</button></fieldset></div></td></tr>`;
}
/* Ce qui a été choisi pour une cuve, lu dans son volet */
function lireDetail(f, id) {
  const d = f.querySelector(`[data-detail="${CSS.escape(id)}"]`), coches = n => [...d.querySelectorAll(`[name="${n}"]:checked`)].map(x => x.value);
  const autre = d.querySelector('[name="parc-autre"]').value.split(/[,;+]/).map(x => x.trim()).filter(Boolean);
  const avant = [...d.querySelectorAll(".sk-act")].map(x => ({ date: x.querySelector('[name="a-date"]').value, action: x.querySelector('[name="a-action"]').value, texte: x.querySelector('[name="a-texte"]').value.trim() })).filter(x => x.date || x.action || x.texte).map(x => ({ ...x, action: x.action || "Autre" }));
  return { parcelles: [...new Set([...coches("parc"), ...autre])], venu: coches("venu"), avant };
}
function majResume(f, id) {
  const x = lireDetail(f, id), b = f.querySelector(`[data-sk="ouvrir"][data-v="${CSS.escape(id)}"]`), n = (k, un, pl) => k ? `${k} ${k > 1 ? pl : un}` : "";
  b.textContent = [x.parcelles.length === 1 ? x.parcelles[0] : n(x.parcelles.length, "parcelle", "parcelles"), n(x.venu.length, "cuve", "cuves"), n(x.avant.length, "action", "actions")].filter(Boolean).join(", ") || "Indiquer";
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-sk]"); if (!b) return;
  if (b.dataset.sk === "ouvrir") { const d = b.closest("form").querySelector(`[data-detail="${CSS.escape(b.dataset.v)}"]`); d.hidden = !d.hidden; b.setAttribute("aria-expanded", !d.hidden); }
  else b.previousElementSibling.insertAdjacentHTML("beforeend", ligneAvant());
});
["input", "change"].forEach(t => document.addEventListener(t, ev => { const d = ev.target.closest && ev.target.closest(".sk-detail"); if (d) majResume(d.closest("form"), d.dataset.detail); }));
/* Stock de départ : le contenu des cuves le jour où l'on commence, saisi d'un coup dans un tableau.
   Chaque ligne remplie devient une entrée « Stock initial » du journal ; elle se corrige en l'annulant.
   Les fûts et les amphores s'ajoutent dans le Chai, « Ajouter », « Déjà plein ». */
"use strict";
function vStock() {
  const E = ETAT.E, l = cuvesApp().slice().sort((a, b) => (a.loc || "").localeCompare(b.loc || "", "fr") || a.nom.localeCompare(b.nom, "fr", { numeric: true })), lieuxC = [...new Set(l.map(c => c.loc || ""))];
  const cuvees = CUVEES.filter(c => c[2] === S.app).map(c => [c[3], c[3]]), an = S.campagne, ans = Array.from({ length: 8 }, (_, i) => String(an - i));
  /* Une cuve du stock de départ, d'une seule année : on peut la corriger ici, le vin transféré suit */
  const initial = e => anneesDe(e).length < 2 && S.operations.find(o => "e" + o.id === e.inst && o.motif === "Stock initial" && o.statut === "actif");
  const ligne = c => { const e = E[c.id], nom = esc(c.nom);
    if (e.vol > 0) { const o = initial(e); return `<tr><td class="cf-principal">${nom}</td><td colspan="${o ? 3 : 7}"><a href="${lien("cuverie", { cuve: c.id })}">${hl(e.vol)}, ${esc([nomVin(e), codeAn(e) ? "" : e.mill].filter(Boolean).join(", "))}</a></td>${o ? `<td data-t="Millésime"><select class="petit-champ" data-an="${o.id}" aria-label="Corriger le millésime, cuve ${nom}">${opts([...new Set([...ans, String(o.mill)])], String(o.mill))}</select></td><td colspan="3"></td>` : ""}</tr>`; }
    const ch = (n, lib, attrs = "") => `<td data-t="${lib}"><input class="petit-champ" name="${n}" aria-label="${lib}, cuve ${nom}" ${attrs}></td>`, sel = (n, lib, html) => `<td data-t="${lib}"><select class="petit-champ" name="${n}" aria-label="${lib}, cuve ${nom}">${html}</select></td>`;
    return `<tr data-stock="${c.id}"><td class="cf-principal">${nom}<br><span class="texte-3" style="font-size:13px">${c.cap ? hl(c.cap) : "plafond mobile"}</span></td>
      ${ch("vol", "Volume (HL)", `inputmode="decimal" placeholder="${c.cap && !c.flexible ? "pleine" : ""}"`)}${ch("lot", "Vin", 'placeholder="Ex. : Verdigny"')}${sel("couleur", "Couleur", opts(liste("couleur"), "", "—"))}${sel("mill", "Millésime", opts(ans, String(an)))}${sel("etat", "État", opts(liste("etat"), "Vin – élevage"))}${sel("cuvee", "Cuvée", opts(cuvees, "", "—"))}<td data-t="Origines et actions"><button type="button" class="cf-btn sk-ouvrir" data-sk="ouvrir" data-v="${esc(c.id)}" aria-expanded="false" aria-label="Origines et actions, cuve ${nom}">Indiquer</button></td></tr>${detailStock(c, l)}`; };
  return { titre: "Stock de départ", barre: `<div class="cf-barre"><h1>Stock de départ</h1><span class="texte-3 nom-soc">${esc(APP[S.app])}</span></div>`,
    contenu: `<form class="saisie stock" data-form="stock" autocomplete="off" novalidate>
      <p class="cf-aide">Remplissez seulement les cuves qui contiennent du vin : le nom du vin et la couleur suffisent. Volume vide : la cuve est pleine. « Indiquer » ouvre les parcelles et les cuves d'origine (sans proportions) et ce qui a déjà été fait sur le vin. Les fûts et les amphores s'ajoutent dans le <a href="${lien("chai", { vue: "fiche" })}">chai</a>.</p>
      <div class="defile">${lieuxC.map(x => `<h2>${esc(x || "Sans emplacement")}</h2><table class="cf-tableau saisie-tab stock-tab"><thead><tr><th>Cuve</th><th>Volume (HL)</th><th>Vin</th><th>Couleur</th><th>Millésime</th><th>État</th><th>Cuvée</th><th>Origines et actions</th></tr></thead><tbody>${l.filter(c => (c.loc || "") === x).map(ligne).join("")}</tbody></table>`).join("")}</div>
      <p class="cf-alerte cf-alerte-erreur err-stock" role="alert" hidden></p>
      <div class="recap"><div class="cf-actions"><label class="cf-label">Par<span class="cf-champ">${choixQui()}</span></label><button class="cf-btn cf-btn-principal">Enregistrer le stock</button></div></div></form>` };
}
document.addEventListener("change", ev => {
  const s = ev.target; if (!s.dataset || !s.dataset.an) return; const o = S.operations.find(x => x.id === +s.dataset.an); if (!o) return;
  if (!confirm(`Passer ce vin en ${s.value} (au lieu de ${o.mill}) ?`)) { s.value = o.mill; return; }
  corrigerOp(o, { mill: s.value }, S.utilisateur); rendre();
});
document.addEventListener("submit", ev => {
  const f = ev.target; if (f.dataset.form !== "stock") return; ev.preventDefault();
  const dire = m => { const z = f.querySelector(".err-stock"); z.hidden = false; z.textContent = m; z.scrollIntoView({ block: "center" }); };
  const ops = [];
  for (const tr of f.querySelectorAll("tr[data-stock]")) {
    const v = k => tr.querySelector(`[name="${k}"]`).value.trim(), c = cuveParId(tr.dataset.stock), dit = m => dire(`Cuve ${c.nom} : ${m}`);
    const d = lireDetail(f, c.id);
    if (!v("vol") && !v("lot") && !v("couleur") && !d.parcelles.length && !d.venu.length && !d.avant.length) continue;
    const vol = v("vol") ? num(v("vol")) : c.flexible ? null : c.cap, cuvee = v("cuvee");
    if (!(vol > 0)) return dit("indiquez le volume."); if (c.cap && vol > c.cap + .005) return dit(`elle contient ${hl(c.cap)} au plus.`);
    if (!v("lot")) return dit("indiquez le vin."); if (!v("couleur")) return dit("choisissez la couleur."); 
    const cu = CUVEES.find(x => x[3] === cuvee); if (cu && cu[4] !== v("couleur")) return dit(`${cuvee} est un vin ${cu[4].toLowerCase()}.`);
    ops.push({ type: "entree", date: auj(), heure: heureAct(), qui: f.qui.value, cuve: c.id, vol: r2(vol), origine: d.parcelles.join(" + ") || "Origine non précisée", ...(d.venu.length ? { venu: d.venu } : {}), ...(d.avant.length ? { avant: d.avant } : {}), lot: v("lot"), couleur: v("couleur"), mill: v("mill"), etat: v("etat"), motif: "Stock initial", ...(cuvee && !avantCuvee(v("etat")) ? { cuvee } : {}) });
  }
  if (!ops.length) return dire("Aucune cuve remplie."); if (!f.qui.value) return dire("Choisissez votre nom.");
  let refus = "";
  if (!enUneFois(() => ops.every(o => enregistrerOp(o) || ((refus = (ui.flash.pop() || {}).txt), false)))) { ui.flash.length = 0; return dire(refus || "Le stock n'a pas été enregistré."); }
  ui.flash.length = 0; flash(`${ops.length} cuve${ops.length > 1 ? "s enregistrées" : " enregistrée"}.`); aller("cuverie", { f: "occupees" });
});

/* Remise à zéro de la cuverie (demande du 01/01/2027), pour repartir sans les erreurs des débuts : le contenu des cuves, le journal
   et les mises s'effacent ; les cuves, les produits, les listes et les réglages restent. Une sauvegarde est faite juste avant. */
const SAUVEGARDES = "cf-cave-sauvegarde-zero";
const lireSauvegardes = () => { try { return JSON.parse(localStorage.getItem(SAUVEGARDES)) || []; } catch (e) { return []; } };
function garderSauvegarde(qui) {
  const s = { quand: maintenant(), qui, cave: S, mises: Domaine.d.mises };
  for (const l of [[s, ...lireSauvegardes()].slice(0, 3), [s]]) { try { localStorage.setItem(SAUVEGARDES, JSON.stringify(l)); return s; } catch (e) { /* plus de place : on ne garde que la dernière */ } }
  return null;
}
function viderCave() {
  Object.assign(S, { operations: [], essais: [], archives: [], brouillon: {} }); if (S.degres) S.degres = {};
  sauver(); ETAT = calculerEtat(); Domaine.modifier(d => { d.mises = []; });
}
const dateSauvegarde = s => `${dateC(s.quand.slice(0, 10))} à ${heure(s.quand.slice(11, 16))}`;
function blocZero() {
  const admin = Domaine.utilisateur().droit === "Administrateur", s = lireSauvegardes()[0];
  return `<form class="saisie" style="padding-bottom:40px" onsubmit="return false"><fieldset><legend>Remise à zéro de la cuverie</legend>
    <p class="cf-aide">Efface le contenu de toutes les cuves et de tous les fûts (Sancerre et Menetou-Salon), le journal de cave, les mises en bouteille, les essais et les archives. Les cuves, les produits, les listes et les réglages restent. Une sauvegarde est faite juste avant et enregistrée aussi dans un fichier.</p>
    ${admin ? `<div class="cf-actions"><button type="button" class="cf-btn" data-zero="vider">Remettre la cuverie à zéro</button>${s ? `<button type="button" class="cf-btn" data-zero="reprendre">Reprendre la sauvegarde du ${dateSauvegarde(s)}</button>` : ""}</div>` : `<p class="cf-aide">Réservé aux administrateurs.</p>`}</fieldset></form>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-zero]"); if (!b || Domaine.utilisateur().droit !== "Administrateur") return; const qui = Domaine.utilisateur().nom;
  if (b.dataset.zero === "vider") {
    if (!confirm("Remettre la cuverie à zéro ? Le contenu des cuves, le journal et les mises seront effacés, ici et sur les autres appareils ouverts. Une sauvegarde est faite juste avant.")) return;
    const s = garderSauvegarde(qui); if (!s) { flash("La sauvegarde n'a pas pu être faite : rien n'a été effacé.", "erreur"); return rendre(); }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: "application/json" })); a.download = `cuverie-sauvegarde-${s.quand.slice(0, 16).replace(/[ :]/g, "-")}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    viderCave();
    if (typeof partager === "function") { sortie.length = 0; partager({ k: "zero", qui }); try { localStorage.setItem(DEPUIS, Date.now()); } catch (e) { /* rien */ } }
    flash("Cuverie remise à zéro. La saisie du stock peut commencer."); aller("stock");
  } else {
    const s = lireSauvegardes()[0]; if (!s || !confirm(`Reprendre la sauvegarde du ${dateSauvegarde(s)} sur cet appareil ? Ce qui a été saisi depuis la remise à zéro sera remplacé.`)) return;
    S = s.cave; ETAT = calculerEtat(); sauver(); Domaine.modifier(d => { d.mises = s.mises; }); flash("Sauvegarde reprise sur cet appareil."); aller("cuverie");
  }
});
