/* L'écran tactile de la cuverie de Sancerre : le plan des cuves (ou la liste), une fiche, et la mesure au pavé numérique.
   Tout passe par le même journal que le reste de Cave. Après deux minutes sans rien toucher, on revient au plan et le nom choisi s'efface. */
"use strict";
const EC = { lieu: "Cuverie", vue: "plan", sel: null, mode: "fiche", champ: "densite", densite: "", temp: "", etat: "", cuvee: "", qui: "", err: "", retour: false };
const REPOS = 120000, LIEUX_EC = { "Cuverie": "Cuverie", "Réception vendange": "Réception Vendange", "Cave fûts": "Cave futs", "Enterrée": "Enterrée" };
const affichage = () => !!Domaine.utilisateur().affichage;
/* Les salles du plan, à la taille de l'écran. Les cuves viennent du plan de Cave ; « x0 » et « w » disent quelle partie on montre. */
const SALLES = {
  "Cuverie": { plan: 1, x0: 0, w: 777, h: 226, L: 1360, R: 47, murs: [[[0, 125], [0, 0], [777, 0], [777, 92]], [[777, 128], [777, 226], [174, 226]], [[100, 226], [0, 226], [0, 200]]], mots: [["Vers les bouteilles", 8, 154], ["Vers la cave fûts", 676, 106]] },
  "Réception vendange": { plan: 0, x0: 0, w: 1000, h: 236, L: 1360, R: 49, murs: [[[190, 0], [0, 0], [0, 236], [1000, 236], [1000, 0], [280, 0]]], mots: [] },
  "Cave fûts": { plan: 1, x0: 777, w: 223, h: 226, L: 652, R: 74, murs: [[[777, 92], [777, 0], [1000, 0], [1000, 226], [777, 226], [777, 128]]], mots: [["Vers la cuverie", 783, 106], ["6 fûts", 936, 78]], futs: true },
};
const cuvesEc = l => cuvesApp("S").filter(c => c.loc === LIEUX_EC[l]);
const boutonEc = (acte, v, texte, oui, plus = "") => `<button type="button" data-ec="${acte}" data-v="${esc(v)}" ${oui !== undefined ? `aria-pressed="${!!oui}"` : ""} ${plus}>${texte}</button>`;
const quandEc = m => m.date === auj() ? `aujourd'hui${m.heure ? " à " + heure(m.heure) : ""}` : `le ${dateC(m.date)}`;
const mesuresEc = e => e.mesures.filter(m => !e.depuis || m.date >= e.depuis);
/* « SB 26 Saint-Satur » s'écrit sur deux lignes dans la cuve ; les noms longs sont raccourcis */
function lotCourt(lot) { const t = String(lot || "").replace(/^Sancerre (blanc|rosé|rouge)/, (_, c) => ({ blanc: "Blanc", rosé: "Rosé", rouge: "Rouge" }[c])).replace(/\b20(\d\d)\b/, "$1").replace("Saint-", "St-").split(" "); const a = t.length > 1 && /^\d+$/.test(t[1]) ? t.splice(0, 2).join(" ") : t.shift(); const b = t.join(" "); return [a, b.length > 9 ? b.slice(0, 8) + "…" : b]; }

function cuveEc(c, g) {
  const e = ETAT.E[c.id], p = e.vol > 0, L = Math.round(g.l), H = Math.round(g.h), m = 5, R = L / 2 - m, ici = EC.sel === c.id, petit = !g.carre && L < 110, [a, b] = lotCourt(e.lot), code = codeCuvee(e);
  const tour = g.carre ? `M${L / 2} ${H - m}H${m}V${m}H${L - m}V${H - m}Z` : `M${L / 2} ${L / 2 + R}A${R} ${R} 0 1 1 ${L / 2} ${L / 2 - R}A${R} ${R} 0 1 1 ${L / 2} ${L / 2 + R}Z`, n = p ? c.cap ? Math.min(100, Math.max(3, e.vol / c.cap * 100)) : 60 : 0;
  return `<button type="button" class="ec-c ${p ? "" : "v"} ${ici ? "ici" : ""}" data-ec="cuve" data-v="${esc(c.id)}" aria-pressed="${ici}" aria-label="Cuve ${esc(c.nom)}, ${p ? `${esc(e.lot)}, ${nb(e.vol)} hectolitres` : "vide"}" style="${g.x !== undefined ? `position:absolute;left:${Math.round(g.x)}px;top:${Math.round(g.y)}px;` : ""}width:${L}px;height:${H}px"><svg width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" aria-hidden="true"><path class="bord${c.flexible ? " fl" : ""}" d="${tour}"/>${p ? `<path class="creux" d="${tour}"/><path class="jauge" d="${tour}" pathLength="100" stroke="${(VINS[e.couleur] || ["#BDB6A9"])[0]}" stroke-dasharray="${n} 100"/>` : ""}</svg><b>${esc(c.nom)}</b>${p ? `<strong>${nb(e.vol, 0)} HL</strong>${code ? `<span class="cd${code.length > 5 ? g.carre ? " l" : " l r" : ""}">${code}</span>` : `<span>${esc(petit ? a.split(" ")[0].slice(0, 6) : a)}</span>${g.carre && b ? `<span>${esc(b)}</span>` : ""}`}` : `<span>vide</span>${c.cap ? `<span>${nb(c.cap, 0)} HL</span>` : ""}`}</button>`;
}
function planEc(l) {
  const P = SALLES[EC.lieu], cuves = cuvesEc(EC.lieu), placees = new Set(); let html = "";
  if (P) {
    const sx = (P.L - 12) / P.w, sy = 640 / P.h, px = x => 6 + (x - P.x0) * sx, py = y => 6 + y * sy, piece = PLANS[P.plan];
    const dessins = piece.cuves.filter(([, x]) => x >= P.x0 && x < P.x0 + P.w).map(([nom, x, y, a, b]) => { const c = cuves.find(k => k.nom === nom); if (!c) return ""; placees.add(c.id); return cuveEc(c, b ? { x: px(x) + 3, y: py(y), l: a * sx - 6, h: b * sy, carre: true } : { x: px(x) - P.R, y: py(y) - P.R, l: P.R * 2, h: P.R * 2 }); }).join("");
    html = `<div class="ec-salle" style="width:${P.L}px"><svg width="${P.L}" height="652" viewBox="0 0 ${P.L} 652" aria-hidden="true"><path d="${P.murs.map(t => t.map(([x, y], i) => `${i ? "L" : "M"}${px(x)} ${py(y)}`).join("")).join("")}"/></svg>${P.mots.map(([t, x, y]) => `<span class="mot" style="left:${Math.round(px(x))}px;top:${Math.round(py(y) - 8)}px">${t}</span>`).join("")}${P.futs ? piece.futs.map(([x, y]) => `<i class="fut" style="left:${Math.round(px(x) - 13)}px;top:${Math.round(py(y + 6) - 23)}px"></i>`).join("") : ""}${dessins}</div>`;
  }
  const autres = cuves.filter(c => !placees.has(c.id)); if (autres.length) html += `<div class="ec-rang">${autres.map(c => cuveEc(c, { l: 130, h: P ? 112 : 190, carre: true })).join("")}</div>`;
  return html;
}
const listeEc = () => `<div class="ec-liste">${cuvesEc(EC.lieu).slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true })).map(c => { const e = ETAT.E[c.id], p = e.vol > 0; return `<button type="button" data-ec="cuve" data-v="${esc(c.id)}" class="${p ? "" : "v"} ${EC.sel === c.id ? "ici" : ""}" aria-pressed="${EC.sel === c.id}">${dessinCuve(c, e)}<b>${esc(c.nom)}</b><strong>${p ? hl(e.vol) : "vide"}</strong><span>${p ? esc(codeAn(e) || e.lot) : c.cap ? hl(c.cap) : "plafond mobile"}</span></button>`; }).join("")}</div>`;

/* À droite : ce qui demande un coup d'œil, la fiche d'une cuve, ou la mesure */
function reposEc() {
  const E = ETAT.E, l = cuvesApp("S").filter(c => LIEUX_EC && E[c.id].vol > 0), ferm = l.filter(c => enFermentation(E[c.id])), ici = cuvesEc(EC.lieu), hier = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return Domaine.jourIso(d); })();
  const a = [...ferm.map(c => { const m = mesuresEc(E[c.id]).slice(-1)[0]; return !m || m.date < hier ? [c, `${c.nom} à mesurer`, m ? `Dernière mesure ${quandEc(m)}` : "Aucune mesure"] : null; }), ...l.map(c => { const m = manqueCuve(c, E[c.id]); return m ? [c, `${c.nom} à compléter`, `Il manque ${hl(m)}`] : null; })].filter(Boolean);
  return `<h2>À regarder</h2>${a.length ? `<div class="ec-al">${a.slice(0, 6).map(([c, t, d]) => boutonEc("aller", c.id, `<b>${esc(t)}</b><span>${esc(d)}</span>`)).join("")}${a.length > 6 ? `<p>et ${a.length - 6} autres</p>` : ""}</div>` : `<p class="ec-ok">Rien à signaler. Touchez une cuve pour voir sa fiche.</p>`}
  <div class="ec-nb"><p><b>${ici.filter(c => enFermentation(E[c.id])).length}</b>en fermentation ici</p><p><b>${ici.filter(c => !(E[c.id].vol > 0)).length}</b>vides ici</p></div>`;
}
function ficheEc(c) {
  const e = ETAT.E[c.id], p = e.vol > 0, mes = mesuresEc(e), m = mes.slice(-1)[0], mq = manqueCuve(c, e);
  return `<header><div><h2>Cuve ${esc(c.nom)}</h2><p>${p ? `${codeAn(e) ? `<b>${esc(codeAn(e))}</b>, ` : ""}${esc(e.lot)}` : "Vide"}${c.flexible ? ", plafond mobile" : ""}</p></div>${boutonEc("fermer", "", "×", undefined, 'class="x" aria-label="Fermer"')}</header>
  <div class="ec-vol"><b>${p ? hl(e.vol) : c.cap ? hl(c.cap) : ""}</b><span>${p ? `${c.cap ? `sur ${hl(c.cap)}<br>` : ""}${esc(e.etat || "")}` : "de place"}</span></div>${mq ? `<p class="ec-mq">Il manque ${hl(mq)} pour que la cuve soit pleine.</p>` : ""}
  ${m ? `<div class="ec-m"><p>${m.densite ? `<b>${nb(m.densite, 1)}</b> de densité` : ""}${num(m.temp) !== null ? `${m.densite ? ", " : ""}<b>${nb(m.temp, 1)} °C</b>` : ""}</p><p>Mesuré ${quandEc(m)}${m.qui ? ` par ${esc(m.qui)}` : ""}</p>${mes.length > 1 ? courbe(mes, 440, 250) : ""}</div>` : p ? `<p class="ec-ok">Aucune mesure pour ce vin.</p>` : ""}
  <div class="ec-act">${p ? boutonEc("noter", "", "Noter une mesure", undefined, 'class="p"') + boutonEc("etats", "", avantCuvee(e.etat) ? "Changer l'état" : "État et cuvée") + boutonEc("saisir", "transfert", "Transférer") + boutonEc("saisir", "apport", "Ajouter un produit", undefined, 'class="large"') : boutonEc("saisir", "transfert", "Recevoir un transfert", undefined, 'class="p"')}</div>`;
}
function mesureEc(c) {
  const champ = (k, nom, u) => `<button type="button" class="ec-ch ${EC.champ === k ? "ici" : ""}" data-ec="champ" data-v="${k}" aria-pressed="${EC.champ === k}"><span>${nom}</span><b>${esc(EC[k])}${EC[k] && u ? " " + u : ""}</b></button>`;
  return `<header><div><h2>Mesure, cuve ${esc(c.nom)}</h2><p>${esc(nomVin(ETAT.E[c.id]))}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <div class="ec-2">${champ("densite", "Densité")}${champ("temp", "Température", "°C")}</div>
  <div class="ec-pave">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "x"].map(k => boutonEc("touche", k, k === "x" ? "⌫" : k, undefined, k === "x" ? 'aria-label="Effacer"' : k === "," ? 'aria-label="Virgule"' : "")).join("")}</div>
  <div class="ec-qui" role="group" aria-label="Qui mesure">${Domaine.operateurs().map(n => boutonEc("qui", n, esc(n), EC.qui === n)).join("")}</div>
  <p class="ec-err" role="alert">${esc(EC.err)}</p>${boutonEc("enregistrer", "", "Enregistrer", undefined, 'class="p"')}`;
}
/* Changer l'état : l'état, puis la cuvée une fois la malolactique passée */
const opEtatEc = () => { const e = ETAT.E[EC.sel], cu = avantCuvee(EC.etat) ? "" : EC.cuvee; return { type: "etat", date: auj(), heure: heureAct(), qui: EC.qui, cuve: EC.sel, etat: EC.etat, ...(cu && cu !== (codeCuvee(e) || "non") ? { cuvee: cu } : {}) }; };
function etatEc(c) {
  const e = ETAT.E[c.id], cu = cuveesPour("S", e.couleur), mq = EC.etat && EC.etat !== e.etat ? incompletesApres(opEtatEc())[0] : null, choisi = EC.cuvee || "non", nom = cu.find(x => x[3] === choisi);
  return `<header><div><h2>État, cuve ${esc(c.nom)}</h2><p>${esc(nomVin(e))}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <div class="ec-etats" role="group" aria-label="État">${liste("etat").map(x => boutonEc("etat", x, esc(x), EC.etat === x)).join("")}</div>
  ${avantCuvee(EC.etat) ? "" : `<div class="ec-cuv"><h3>Cuvée${nom ? ` : ${esc(nom[1])}` : ""}</h3><div role="group" aria-label="Cuvée">${cu.map(x => boutonEc("cuvee", x[3], x[3], choisi === x[3], `title="${esc(x[1])}"`)).join("")}${boutonEc("cuvee", "non", "Pas encore", choisi === "non")}</div></div>`}
  ${EC.etat === "Prêt à la mise" && choisi === "non" ? '<p class="ec-mq">La cuvée n\'est pas encore choisie.</p>' : ""}
  ${mq ? `<p class="ec-mq">Il manque ${hl(mq.m)} : dans cet état, la cuve doit être pleine.</p>` : ""}
  <div class="ec-qui" role="group" aria-label="Qui change l'état">${Domaine.operateurs().map(n => boutonEc("qui", n, esc(n), EC.qui === n)).join("")}</div>
  <p class="ec-err" role="alert">${esc(EC.err)}</p>${boutonEc("etatok", "", "Enregistrer", undefined, 'class="p"')}`;
}
let minuteurEc = null;
function rendreEcran() {
  S.app = "S"; const c = EC.sel && cuveParId(EC.sel), avis = ui.flash.splice(0).slice(-1)[0], d = new Date();
  document.getElementById("app").innerHTML = `<div class="sc-fond"><div class="sc ec"><header class="ec-tete"><h1>Cuverie de Sancerre</h1><span id="ec-h">${JOURS[d.getDay()]} ${dateC(auj())}, ${heure(heureAct())}</span><nav>${affichage() ? '<a href="./#ecran">Changer d\'écran</a>' : `<a href="${lien("cuverie")}">Quitter cet écran</a>`}</nav></header>
    <main><nav aria-label="Emplacement">${Object.keys(LIEUX_EC).map(l => boutonEc("lieu", l, l, EC.lieu === l)).join("")}<div class="ec-vue" role="group" aria-label="Affichage">${boutonEc("vue", "liste", "Liste", EC.vue === "liste")}${boutonEc("vue", "plan", "Plan", EC.vue === "plan")}</div></nav>${EC.vue === "plan" ? planEc() : listeEc()}</main>
    <aside aria-live="polite">${!c ? reposEc() : EC.mode === "mesure" ? mesureEc(c) : EC.mode === "etat" && ETAT.E[c.id].vol > 0 ? etatEc(c) : ficheEc(c)}</aside>${avis ? `<p class="ec-avis ${avis.cat === "erreur" ? "non" : ""}" role="status">${avis.txt}</p>` : ""}</div></div>`;
  document.title = "Écran de la cuverie — Domaine, préversion"; const a = document.querySelector(".ec-avis"); if (a) setTimeout(() => a.remove(), 4000);
}
function reposer() { clearTimeout(minuteurEc); minuteurEc = setTimeout(() => {
  const { page } = route(); if (page === "ecran") { Object.assign(EC, { sel: null, mode: "fiche", vue: "plan", lieu: "Cuverie", densite: "", temp: "", qui: "", err: "" }); rendre(); } else if (affichage()) { EC.sel = null; EC.qui = ""; location.hash = "#/ecran"; }
}, route().page === "ecran" ? REPOS : REPOS * 3); }
["pointerdown", "keydown", "input"].forEach(t => document.addEventListener(t, () => { if (document.body.classList.contains("ecran") || affichage()) reposer(); }));
setInterval(() => { const h = document.getElementById("ec-h"); if (h) h.textContent = `${JOURS[new Date().getDay()]} ${dateC(auj())}, ${heure(heureAct())}`; }, 10000);

document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-ec]"); if (!b) return; const a = b.dataset.ec, v = b.dataset.v; EC.err = "";
  if (a === "lieu") Object.assign(EC, { lieu: v, sel: null }); else if (a === "vue") EC.vue = v;
  else if (a === "cuve") Object.assign(EC, { sel: v, mode: "fiche", densite: "", temp: "" });
  else if (a === "aller") Object.assign(EC, { sel: v, mode: "fiche", lieu: Object.keys(LIEUX_EC).find(k => LIEUX_EC[k] === cuveParId(v).loc) || EC.lieu });
  else if (a === "fermer") EC.sel = null; else if (a === "fiche") EC.mode = "fiche";
  else if (a === "noter") Object.assign(EC, { mode: "mesure", champ: "densite", densite: "", temp: "" });
  else if (a === "etats") { const e = ETAT.E[EC.sel]; Object.assign(EC, { mode: "etat", etat: e.etat, cuvee: codeCuvee(e) || "non" }); }
  else if (a === "etat") EC.etat = v; else if (a === "cuvee") EC.cuvee = v;
  else if (a === "champ") EC.champ = v; else if (a === "qui") EC.qui = v;
  else if (a === "touche") { const t = EC[EC.champ]; EC[EC.champ] = v === "x" ? t.slice(0, -1) : v === "," && (!t || t.includes(",")) ? t : (t + v).slice(0, 6); }
  else if (a === "etatok") {
    const e = ETAT.E[EC.sel], o = opEtatEc(); EC.err = o.etat === e.etat && !o.cuvee ? "Choisissez un autre état ou une autre cuvée." : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && enregistrerOp(o)) { ui.flash = [{ txt: `Cuve ${esc(cuveParId(EC.sel).nom)} : ${esc(o.etat)}${o.cuvee && o.cuvee !== "non" ? `, ${o.cuvee}` : ""}.`, cat: "ok" }]; EC.mode = "fiche"; }
  }
  else if (a === "saisir") { EC.retour = true; aller("saisie", v === "transfert" && !(ETAT.E[EC.sel].vol > 0) ? { type: v, vers: EC.sel } : { type: v, cuve: EC.sel }); return; }
  else if (a === "enregistrer") {
    const densite = num(EC.densite), temp = num(EC.temp);
    EC.err = densite === null && temp === null ? "Tapez la densité ou la température." : densite !== null && (densite < 980 || densite > 1150) ? `Densité ${nb(densite)} : elle doit être entre 980 et 1150.` : temp !== null && temp > 45 ? `Température ${nb(temp)} °C : vérifiez le chiffre.` : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && enregistrerOp({ type: "mesure", date: auj(), heure: heureAct(), qui: EC.qui, cuve: EC.sel, densite, temp, tchap: null, remontage: null, mode: null })) { ui.flash = [{ txt: `Mesure de la cuve ${esc(cuveParId(EC.sel).nom)} enregistrée.`, cat: "ok" }]; Object.assign(EC, { mode: "fiche", densite: "", temp: "" }); }
  }
  rendre();
});
