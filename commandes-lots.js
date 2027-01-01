/* Commandes : numéros de lot, mises reçues de Cave et plan de palettisation. */
"use strict";
/* ---------- Lots */
const numAuto = (S, t) => `L${String(new Date(t).getFullYear()).slice(2)}-${String(S.nextLot++).padStart(3, "0")}`;
const misesDe = (S, cid) => S.mises.filter(m => m.cuv === cid && !m.off).sort((a, b) => a.date.localeCompare(b.date));
/* Un numéro par grosse commande, avec la mise la plus ancienne proposée pour chaque vin */
function donnerLot(S, o, t) { if (!o.lot) o.lot = { num: numAuto(S, t), t }; o.lignes.forEach(l => { if (!l.mises || !l.mises.length) { const m = miseProposee(misesDe(S, l.cuvee)); l.mises = m ? [m.num] : []; } }); }
const apresConfirmation = o => ["etiquetage", "encours", "prete", "enlevement", "expediee"].includes(o.statut);
const lienLot = n => `<a href="./#/lot?n=${encodeURIComponent(n)}">${esc(n)}</a>`;
function blocLot(o) {
  if (!apresConfirmation(o)) return totBt(o) >= S.reglages.lotMin ? `<p class="cf-aide">Un numéro de lot sera donné à la confirmation (${S.reglages.lotMin} bouteilles et plus).</p>` : "";
  if (!o.lot) return `<div class="blot"><strong>Sans lot de commande</strong><span class="meta">Moins de ${S.reglages.lotMin} bouteilles : les cartons portent le numéro de la mise.</span><button class="btn s" data-act="lot" data-id="${o.id}">Donner un numéro de lot</button></div>`;
  return `<div class="blot"><div class="row"><span>Lot de la commande</span><span class="sp"></span><b class="num">${lienLot(o.lot.num)}</b></div><table class="lignes">${o.lignes.map((l, i) => `<tr><td>${cuvLib(l.cuvee)}</td><td class="n">${(l.mises || []).map(lienLot).join(", ") || `<span class="ko">mise à indiquer</span>`}${boxTxtCourt(l).map(g => `<br><span class="sous">Box ${g.ns.join(", ")}</span>`).join("")}</td></tr>`).join("")}</table>${o.statut === "expediee" ? "" : `<button class="btn s" data-act="lot" data-id="${o.id}">Changer les mises</button>`}</div>`;
}
function lotModal(o) {
  modal(`<h3>Lot de la commande ${o.num}</h3><p class="muted">Cochez la ou les mises d'où viennent les bouteilles. C'est ce qui permettra de remonter jusqu'aux cuves et aux parcelles.</p>${o.lignes.map((l, i) => { const ms = misesDe(S, l.cuvee); return `<fieldset class="choix-mises" data-ligne="${i}"><legend>${cuvLib(l.cuvee)}, ${alloc(l)} bouteilles</legend>${ms.map(m => `<label><input type="checkbox" value="${esc(m.num)}" ${(l.mises || []).includes(m.num) || (!(l.mises || []).length && m === miseProposee(ms)) ? "checked" : ""}> ${esc(m.num)} <span class="meta">du ${fmtD(m.date)}</span></label>`).join("") || `<p class="meta">Aucune mise connue pour ce vin. Elle se crée dans Cave.</p>`}</fieldset>`; }).join("")}<p id="lotErr" class="cf-alerte cf-alerte-erreur" hidden></p><div class="actions"><span class="sp"></span><button class="btn" data-act="mclose">Annuler</button><button class="btn p" data-act="mok">Enregistrer</button></div>`);
  modalOk = () => { const mises = [...document.querySelectorAll(".choix-mises")].map(f => [...f.querySelectorAll("input:checked")].map(x => x.value)); if (o.lignes.some((l, i) => !mises[i].length && misesDe(S, l.cuvee).length)) { const e = $("#lotErr"); e.hidden = false; e.textContent = "Cochez au moins une mise pour chaque vin."; return false; } emit("lot", { id: o.id, mises }); };
}
function pcLots() {
  const l = S.orders.filter(o => o.lot).sort((a, b) => b.lot.num.localeCompare(a.lot.num));
  return `<div class="cf-barre"><h1>Lots et traçabilité</h1></div><div class="liste"><form class="cherche" data-cherche><label>Numéro de lot, de commande ou de mise<input type="text" id="qLot" placeholder="Ex. : L26-022 ou M26-01" autocomplete="off"></label><button class="btn p">Retrouver l'origine</button></form>
    <table class="cf-tableau"><thead><tr><th>Lot</th><th>Client</th><th>Commande</th><th>Vins et mises</th><th>Statut</th></tr></thead><tbody>${l.map(o => `<tr><td class="cf-principal">${lienLot(o.lot.num)}</td><td>${esc(cli(o.client).nom)}</td><td class="cf-ref">${o.num}</td><td class="wrap">${o.lignes.map(x => `<span class="un-vin">${cuvLib(x.cuvee)} : ${(x.mises || []).map(lienLot).join(", ") || "à indiquer"}</span>`).join("")}</td><td>${stat(o)}</td></tr>`).join("")}</tbody></table>
    <form class="cherche" data-seuil><label>Donner un lot à partir de (bouteilles)<input type="number" min="1" id="seuilLot" value="${S.reglages.lotMin}"></label><button class="btn">Enregistrer</button></form></div>`;
}
/* ---------- Mises enregistrées dans Cave sur cet ordinateur : elles entrent au stock */
function recevoirMises() {
  Domaine.relire(); let ops = null; try { ops = JSON.parse(localStorage.getItem("cf-cave-v1")).operations; } catch (e) { /* Cave jamais ouverte ici */ }
  const annulee = m => { const o = ops && m.op && ops.find(x => x.id === m.op); return !!(o && o.statut === "annule"); };
  Domaine.d.mises.filter(m => m.nouvelle).forEach(m => { const c = S.mises.find(x => x.num === m.num), off = annulee(m); if (!c && !off) emit("mise", { num: m.num, base: m.cuvee, mill: +(m.lib.match(/(\d{4})$/) || [])[1] || null, bt: m.bouteilles, date: m.date, box: m.box || 0 }); else if (c && !c.off && off) emit("mise_off", { num: m.num }); });
}
function recevoirMise(S, p, t) {
  if (S.mises.some(m => m.num === p.num)) return; const b = S.cuvees.find(c => c.id === p.base); if (!b) return; let c = S.cuvees.find(x => x.nom === b.nom && x.mill === p.mill);
  if (!c) { c = { ...b, id: `${p.base}-${+p.mill || 0}`, mill: +p.mill || b.mill, stock: 0, res: 0 }; S.cuvees.push(c); }
  c.stock += +p.bt || 0; S.mises.push({ num: p.num, cuv: c.id, date: p.date, bt: +p.bt || 0, box: Math.min(999, Math.max(0, Math.round(+p.box || 0))) }); S.log.push({ t, txt: `Mise ${p.num} : ${+p.bt || 0} bouteilles au stock` });
}
/* L'accueil et la recherche par lot lisent ce résumé */
function publierResume() {
  const lots = S.orders.filter(o => o.lot && o.statut !== "annulee").map(o => ({ num: o.lot.num, commande: o.num, client: cli(o.client).nom, date: o.statut === "expediee" ? jourEnl(o) : o.enl ? o.enl.date : o.souhaitee, lignes: o.lignes.map(l => ({ cuvee: cuv(l.cuvee).nom + " " + cuv(l.cuvee).mill, qte: alloc(l), mises: l.mises || [], ...((l.box || []).length ? { box: l.box } : {}) })) }));
  /* Tous les box notés, même pour les commandes sans numéro de lot */
  const box = S.orders.filter(o => o.statut !== "annulee").flatMap(o => o.lignes.flatMap(l => (l.box || []).map(b => ({ mise: deBox(b)[0], n: +deBox(b)[1], commande: o.num, client: cli(o.client).nom }))));
  const n = (...s) => S.orders.filter(o => s.includes(o.statut)).length; const resume = { averifier: n("nouvelle"), etiquetage: n("etiquetage", "encours"), pretes: n("prete"), enlevement: n("enlevement") };
  const t = JSON.stringify([lots, resume, box]); if (t !== publierResume.t) { publierResume.t = t; Domaine.modifier(d => { d.lots = lots; d.resume = resume; d.box = box; }); }
}

/* ---------- Palettisation : couches de cartons identiques, les plus pleines en bas */
const FORMATS = [6, 12, 24]; const COUL_P = ["#D3A072", "#7E9A5A", "#A35464", "#7C93A6", "#C9B458", "#8A7A9E"];
function couche(f, P) {
  let best = []; const grille = (x0, y0, L, l, a, b) => { const r = []; if (a > 0 && b > 0) for (let i = 0; i < Math.floor(L / a + 1e-9); i++) for (let j = 0; j < Math.floor(l / b + 1e-9); j++) r.push([x0 + i * a, y0 + j * b, a, b]); return r; };
  for (const [a, b] of [[f.L, f.l], [f.l, f.L]]) { for (let k = 0; k <= Math.floor(P.L / a + 1e-9); k++) { const r = grille(0, 0, k * a, P.l, a, b).concat(grille(k * a, 0, P.L - k * a, P.l, b, a)); if (r.length > best.length) best = r; } for (let k = 0; k <= Math.floor(P.l / b + 1e-9); k++) { const r = grille(0, 0, P.L, k * b, a, b).concat(grille(0, k * b, P.L, P.l - k * b, b, a)); if (r.length > best.length) best = r; } }
  return best;
}
function planPalettes(o) {
  const R = S.reglages, P = R.palette; const pre = []; let impossible = null; const total = totCartons(o);
  if (!enPalette(o)) return { colis: true, total, pal: [] };
  const formats = [...new Set(o.lignes.map(l => l.carton))].sort((a, b) => b - a);
  formats.forEach(q => { const f = R.cartons[q] || R.cartons[12]; const place = couche(f, P); if (!place.length || f.h > P.h - 15) { impossible = q; return; }
    const file = o.lignes.flatMap((l, i) => l.carton === q ? Array.from({ length: o.mix ? Math.floor(alloc(l) / q) : nbCartons(l) }, () => ({ i, kg: q * cuv(l.cuvee).kg + .4 })) : []).concat(melanges(o).filter(m => m.q === q).map(m => ({ i: 5, kg: q * 1.3 + .4 })));
    while (file.length) { const c = file.splice(0, place.length); pre.push({ q, f, place, c, kg: c.reduce((a, x) => a + x.kg, 0), plein: c.length / place.length }); } });
  if (impossible) return { impossible, total, pal: [] };
  pre.sort((a, b) => (b.plein === 1) - (a.plein === 1) || (a.plein === 1 ? b.kg - a.kg : b.plein - a.plein)); const pal = [];
  pre.forEach(c => { let p = pal.find(x => x.h + c.f.h <= P.h && x.kg + c.kg <= P.kg && (x.couches[x.couches.length - 1].plein === 1 || c.plein <= x.couches[x.couches.length - 1].plein)); if (!p) { p = { h: 15, kg: 25, couches: [] }; pal.push(p); } p.couches.push(c); p.h += c.f.h; p.kg += c.kg; });
  return { total, pal };
}
const nbPal = o => !enPalette(o) ? 0 : o.palettes == null ? planPalettes(o).pal.length : o.palettes;
function vuePlan(o) {
  const p = planPalettes(o), P = S.reglages.palette; if (p.impossible) return `<p class="cf-alerte cf-alerte-erreur">Un carton de ${p.impossible} ne tient pas sur la palette. Vérifiez les dimensions.</p>`; if (p.colis) return `<p>${p.total} cartons : en vrac, sans palette.</p>`;
  const leg = o.lignes.map((l, i) => `<span><i style="background:${COUL_P[i % 6]}"></i>${cuvLib(l.cuvee)}, ${o.mix ? Math.floor(alloc(l) / l.carton) : nbCartons(l)} × ${l.carton}</span>`).join("") + (melanges(o).length ? `<span><i style="background:${COUL_P[5]}"></i>Cartons mélangés, ${melanges(o).length}</span>` : "");
  return `<div class="pal-leg">${leg}</div><div class="pals">${p.pal.map((x, n) => { let y = 0; const k = 200 / P.L; const Ht = (P.h + 4) * k; const face = x.couches.map(c => { const cols = c.place.filter(r => r[1] < 1e-6); y += c.f.h; const Y = Ht - (15 + y) * k; const devant = c.c.length >= cols.length ? cols : cols.slice(0, c.c.length); return devant.map((r, i) => `<rect x="${(r[0] * k + 5).toFixed(1)}" y="${Y.toFixed(1)}" width="${(r[2] * k).toFixed(1)}" height="${(c.f.h * k).toFixed(1)}" fill="${COUL_P[c.c[Math.min(c.c.length - 1, c.place.indexOf(r))].i % 6]}"/>`).join(""); }).join(""); const bas = x.couches[0], haut = x.couches[x.couches.length - 1];
      const dessus = c => `<svg viewBox="0 0 210 ${(P.l * k + 10).toFixed(0)}" role="img" aria-label="Couche vue de dessus"><rect x="4" y="4" width="202" height="${(P.l * k + 2).toFixed(1)}" fill="#E9DFCF"/>${c.c.map((z, i) => { const r = c.place[i]; return `<rect x="${(r[0] * k + 5).toFixed(1)}" y="${(r[1] * k + 5).toFixed(1)}" width="${(r[2] * k).toFixed(1)}" height="${(r[3] * k).toFixed(1)}" fill="${COUL_P[z.i % 6]}"/>`; }).join("")}</svg>`;
      return `<div class="pal1"><h4>Palette ${n + 1}</h4><p>${x.couches.reduce((a, c) => a + c.c.length, 0)} cartons, ${x.couches.length} couche${x.couches.length > 1 ? "s" : ""}, ${Math.round(x.h)} cm, environ ${Math.round(x.kg)} kg</p><svg viewBox="0 0 210 ${(Ht + 2).toFixed(0)}" role="img" aria-label="Palette vue de face">${face}<rect x="5" y="${(Ht - 15 * k).toFixed(1)}" width="200" height="${(4 * k).toFixed(1)}" fill="#8F6B42"/>${[5, 88, 171].map(z => `<rect x="${z}" y="${(Ht - 11 * k).toFixed(1)}" width="34" height="${(11 * k).toFixed(1)}" fill="#8F6B42"/>`).join("")}</svg><small>Couche du bas, vue de dessus : ${bas.c.length} cartons</small>${dessus(bas)}${haut.plein < 1 && haut !== bas ? `<small>Couche du haut, incomplète : ${haut.c.length} cartons, à caler</small>${dessus(haut)}` : ""}</div>`; }).join("")}</div>`;
}
function planModal(o) { modal(`<h3>Plan de palettisation, commande ${o.num}</h3>${vuePlan(o)}<p class="meta">Calculé avec des dimensions d'exemple, à remplacer par celles de vos cartons.</p><div class="actions"><button class="btn" onclick="imprimerOuPdf(document.getElementById('mbox'), 'Plan de palette, commande ${o.num}', 'plan-pdf')">Imprimer</button>${Domaine.utilisateur().tablette ? "" : `<button class="btn" data-act="dims">Dimensions</button>`}<span class="sp"></span><button class="btn p" data-act="mclose">Fermer</button></div>`); $("#mbox").classList.add("large"); }
function dimsModal() {
  const R = S.reglages; const i = (id, v, l) => `<input type="number" step="0.5" min="1" id="${id}" value="${v}" aria-label="${l}">`;
  modal(`<h3>Cartons et palettes</h3><p class="muted">Mesurez un carton de chaque sorte, en centimètres. Les valeurs actuelles sont des exemples.</p><table class="lignes dims"><tr><th></th><th>Longueur</th><th>Largeur</th><th>Hauteur</th></tr>${FORMATS.map(q => `<tr><td>Carton de ${q}</td>${["L", "l", "h"].map((k, j) => `<td>${i(`d${q}${j}`, R.cartons[q][k], `Carton de ${q}, ${["longueur", "largeur", "hauteur"][j]}`)}</td>`).join("")}</tr>`).join("")}<tr><td>Palette (hauteur chargée)</td><td>${i("dp0", R.palette.L, "Palette, longueur")}</td><td>${i("dp1", R.palette.l, "Palette, largeur")}</td><td>${i("dp2", R.palette.h, "Palette, hauteur maximale")}</td></tr></table><div class="grid2"><div><label>Poids maximal par palette (kg)</label>${i("dpk", R.palette.kg, "Poids maximal")}</div><div><label>Toujours en vrac sous (cartons)</label>${i("dpm", R.palMin, "Cartons minimum")}</div></div><p id="dimErr" class="cf-alerte cf-alerte-erreur" hidden></p><div class="actions"><span class="sp"></span><button class="btn" data-act="mclose">Annuler</button><button class="btn p" data-act="mok">Enregistrer</button></div>`);
  modalOk = () => { const v = id => +$("#" + id).value; const r = { cartons: Object.fromEntries(FORMATS.map(q => [q, { L: v(`d${q}0`), l: v(`d${q}1`), h: v(`d${q}2`) }])), palette: { L: v("dp0"), l: v("dp1"), h: v("dp2"), kg: v("dpk") }, palMin: v("dpm") }; const faux = [...Object.values(r.cartons).flatMap(Object.values), r.palMin].some(x => !(x > 0)) || Object.values(r.cartons).some(c => Math.min(c.L, c.l, c.h) < 5) || !(r.palette.L >= 40 && r.palette.l >= 40 && r.palette.h >= 40 && r.palette.kg >= 100); if (faux) { const e = $("#dimErr"); e.hidden = false; e.textContent = "Une dimension est trop petite ou manquante."; return false; } emit("reglages", r); };
}
document.addEventListener("submit", e => { if (e.target.dataset.cherche !== undefined) { e.preventDefault(); const q = $("#qLot").value.trim(); if (q) location.href = "./#/lot?n=" + encodeURIComponent(q); } else if (e.target.dataset.seuil !== undefined) { e.preventDefault(); const n = Math.round(+$("#seuilLot").value); if (n > 0) { emit("reglages", { lotMin: n }); toast("Seuil enregistré"); } } });
