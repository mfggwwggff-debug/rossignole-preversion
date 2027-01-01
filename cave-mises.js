/* Cave : vendanges saisies dans Vigne, mises en bouteille et leur numéro de lot.
   Le numéro de lot naît à la mise ; en cuve, on suit seulement la composition. */
"use strict";
const CUVEES = [["c1", "Sancerre blanc", "S", "SABL", "Blanc"], ["c2", "Sancerre blanc « Nuit d’Hector »", "S", "NH", "Blanc"], ["c3", "Sancerre blanc « L’Essentiel »", "S", "SABLEST", "Blanc"], ["c8", "Sancerre blanc « Grand Picot »", "S", "SABLGP", "Blanc"], ["c4", "Sancerre rouge", "S", "SARG", "Rouge"], ["c9", "Sancerre rouge « Grand Picot »", "S", "SARGGP", "Rouge"], ["c5", "Sancerre rosé", "S", "SARS", "Rosé"], ["c6", "Menetou-Salon blanc", "M", "MSBL", "Blanc"], ["c7", "Menetou-Salon rouge", "M", "MSRG", "Rouge"]];
/* La cuvée se décide après la fermentation malolactique, pendant l'élevage ou à la fin. Avant, pas de code. */
const avantCuvee = etat => /Moût|ferment/i.test(etat || "");
/* La cuvée d'une cuve ou d'un fût : choisie avec l'état, elle suit ensuite le vin. À défaut, le nom du vin s'il est déjà clair (« Sancerre blanc 2025 »). */
function cuveeDe(e) {
  if (!(e.vol > 0) || e.cuvee === "non" || avantCuvee(e.etat)) return null; if (e.cuvee) return CUVEES.find(c => c[3] === e.cuvee) || null;
  const m = /^(Sancerre|Menetou-Salon) (blanc|rouge|rosé)( (20)?\d\d)?$/i.exec(String(e.lot || "").trim()); return m ? CUVEES.find(c => c[1].toLowerCase() === `${m[1]} ${m[2]}`.toLowerCase()) || null : null;
}
const codeCuvee = e => { const c = cuveeDe(e); return c ? c[3] : ""; };
const codeAn = e => { const c = codeCuvee(e), a = anCourt(e); return c && a ? `${c} ${a}` : c; };
document.addEventListener("change", e => { const f = e.target.form, z = f && e.target.name === "etat" && f.querySelector(".ch-cuvee"); if (z) z.hidden = avantCuvee(e.target.value); });
/* Le vin d'une cuve comme dans la cuverie : code de la cuvée s'il est choisi, puis nom du contenu */
/* Le nom donné à la main passe devant le nom d'origine, qui reste dans la fiche */
const nomOuLot = e => e.nom || e.lot || "";
const nomVin = e => [codeAn(e), nomOuLot(e)].filter(Boolean).join(", ");
const cuveesPour = (app, coul) => CUVEES.filter(c => c[2] === app && (!coul || String(coul).includes(c[4])));
const apportsEnAttente = app => Domaine.d.apports.filter(a => a.statut === "attente" && (!app || a.app === app));
/* Une mise annulée au journal ne compte plus */
const misesActives = () => Domaine.d.mises.filter(m => { const o = m.op && S.operations.find(x => x.id === m.op); return !(o && o.statut === "annule"); });

const libreCuve = c => c.cap ? r2(c.cap - ETAT.E[c.id].vol) : Infinity;
function optsLibres(hl) {
  const l = cuvesApp().map(c => ({ c, e: ETAT.E[c.id], libre: libreCuve(c) })).filter(x => x.libre > 0).sort((a, b) => (a.e.vol > 0) - (b.e.vol > 0) || (b.libre >= hl) - (a.libre >= hl) || (a.libre >= hl ? a.libre - b.libre : b.libre - a.libre));
  return `<option value="">Choisir…</option>` + l.map(({ c, e, libre }) => `<option value="${c.id}">${esc(c.nom)} : ${libre === Infinity ? "flexible, maximum à renseigner" : `${hl2(libre)} de libre`}${e.vol > 0 ? `, déjà ${esc(nomVin(e))}` : ""}</option>`).join("");
}
const hl2 = v => nb(v) + " hL";
const ligneCuve = hl => `<div class="lc"><span class="cf-champ"><select data-lc aria-label="Cuve">${optsLibres(hl)}</select></span><span class="cf-champ vol"><input data-lv inputmode="decimal" placeholder="hL" aria-label="Volume en hectolitres"></span></div>`;
function vVendanges() {
  const l = apportsEnAttente(S.app), faits = Domaine.d.apports.filter(a => a.statut === "encuve" && a.app === S.app).reverse();
  return { titre: "Vendanges à encuver", barre: `<div class="cf-barre"><h1>Vendanges à encuver</h1></div>`,
    contenu: `<div class="bloc-m">${l.map(a => `<form class="vend" data-form="encuver" data-id="${a.id}" data-hl="${a.hl}"><div><h2>${dateC(a.date, true)}, ${hl2(a.hl)}</h2><p class="texte-3">${esc(a.couleur)}${a.degre ? ` · ${nb(a.degre, 1)} % vol. probable` : ""}</p><table>${a.parcelles.map(p => `<tr><td>${esc(p.nom)}</td><td class="n">${nb(p.part * 100, 0)} %</td></tr>`).join("")}</table></div>
      <div><label class="cf-label" style="max-width:420px;margin-bottom:14px">Nom du contenu<span class="cf-champ"><input name="lot" value="${esc(a.parcelles.map(p => p.nom).slice(0, 2).join(" + "))}"></span></label><div class="cf-label">Dans quelles cuves</div><div class="lcs">${ligneCuve(a.hl)}</div><p class="reste-v" role="status"><strong>${hl2(a.hl)}</strong> à loger</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="cf-btn" data-lcplus>Ajouter une cuve</button><button class="cf-btn cf-btn-principal">Mettre en cuve</button></div></div></form>`).join("") || `<p class="vide" style="padding-left:0">Aucune vendange en attente. Une vendange saisie dans <a href="vigne.html#/saisie?type=Vendange">Vigne</a> arrive ici toute seule.</p>`}
      ${faits.length ? `<h2>Déjà encuvées</h2><table class="cf-tableau"><tbody>${faits.map(a => `<tr><td>${dateC(a.date, true)}</td><td>${esc(a.parcelles.map(p => p.nom).join(", "))}</td><td class="cf-nombre">${hl2(a.hl)}</td><td>${(a.cuves || [{ cuve: a.cuve, vol: a.vol }]).map(c => `<a href="${lien("cuverie", { cuve: c.cuve })}">Cuve ${esc(nomCuve(c.cuve))}</a> (${hl2(c.vol)})`).join(", ")}</td></tr>`).join("")}</tbody></table>` : ""}</div>` };
}
const lignesCuves = f => [...f.querySelectorAll(".lc")].map(x => ({ cuve: x.querySelector("[data-lc]").value, vol: num(x.querySelector("[data-lv]").value), x }));
function majVendange(f) { const r = r2(+f.dataset.hl - lignesCuves(f).reduce((a, x) => a + (x.vol || 0), 0)); f.querySelector(".reste-v").innerHTML = Math.abs(r) < .01 ? "Toute la vendange est logée." : r > 0 ? `<strong>${hl2(r)}</strong> encore à loger` : `<strong class="texte-rouge">${hl2(-r)} de trop</strong>`; }
document.addEventListener("change", e => { if (e.target.dataset.lc === undefined) return; const f = e.target.form, x = e.target.closest(".lc"), v = x.querySelector("[data-lv]"); v.value = ""; const c = cuveParId(e.target.value); if (c) { const r = r2(+f.dataset.hl - lignesCuves(f).reduce((a, y) => a + (y.vol || 0), 0)); v.value = nb(Math.max(0, Math.min(r, libreCuve(c)))); } majVendange(f); });
document.addEventListener("input", e => { if (e.target.dataset.lv !== undefined) majVendange(e.target.form); });
document.addEventListener("click", e => { const b = e.target.closest("[data-lcplus]"); if (b) { const f = b.closest("form"); f.querySelector(".lcs").insertAdjacentHTML("beforeend", ligneCuve(+f.dataset.hl)); } });
function vMises(q) {
  const l = Domaine.d.mises.filter(m => m.app === S.app).sort((a, b) => b.date.localeCompare(a.date)); const sel = l.find(m => m.num === q.get("num"));
  const occ = cuvesApp().filter(c => ETAT.E[c.id].vol > 0); const cv = q.get("cuve") || ""; const nouv = q.get("nouvelle");
  const annulee = m => !misesActives().includes(m);
  const form = `<form class="saisie" data-form="mise" autocomplete="off"><fieldset><legend>Vin</legend><div class="grille"><label class="cf-label">Date<span class="cf-champ"><input type="date" name="date" value="${auj()}" max="${auj()}" required></span></label><label class="cf-label">Vin<span class="cf-champ"><select name="cuvee">${opts(CUVEES.filter(c => c[2] === S.app || occ.some(k => ETAT.E[k.id].appel === c[2])).map(c => [c[0], `${c[1]} (${c[3]})`]), ((cuveParId(cv) && cuveeDe(ETAT.E[cv])) || [])[0])}</select></span></label><label class="cf-label">Millésime<span class="cf-champ"><input name="mill" inputmode="numeric" maxlength="4" value="${esc((ETAT.E[cv] || {}).mill || S.campagne - 1)}"></span></label><label class="cf-label">N° de lot<span class="cf-champ"><input name="num" required></span></label><label class="cf-label">Bouteilles obtenues (75 cl)<span class="cf-champ"><input name="bt" inputmode="numeric" required></span><span class="cf-aide" id="mise-calc">Le calcul se fait à partir du volume.</span></label><label class="cf-label">Box remplis<span class="cf-champ"><input name="box" inputmode="numeric" required></span><span class="cf-aide" id="mise-box">Numérotés 01, 02, 03 dans l'ordre de remplissage.</span></label></div></fieldset>
      <fieldset><legend>Cuves mises en bouteille <span class="cf-aide">indiquez le volume tiré de chaque cuve</span></legend><div class="mise-cuves">${occ.map(c => { const e = ETAT.E[c.id]; return `<label class="cv">${dessinCuve(c, e)}<strong>${esc(c.nom)}</strong><span>${c.cap ? `${nb(e.vol)} / ${nb(c.cap)} HL` : hl(e.vol)}</span><span class="lot">${codeAn(e) ? `<b class="code-v">${esc(codeAn(e))}</b><br>` : ""}${esc([e.lot, e.mill].filter((x, i) => x && !(i && String(e.lot).includes(String(x).slice(2)))).join(", "))}</span>${statutEtat(e.etat, e.vol)}<span class="cf-champ"><input data-mc="${c.id}" data-max="${e.vol}" inputmode="decimal" value="${c.id === cv ? nb(e.vol) : ""}" placeholder="HL tirés" aria-label="Volume tiré de ${esc(c.nom)}, en HL"></span></label>`; }).join("") || `<p class="texte-3">Aucune cuve occupée.</p>`}</div></fieldset>
      <div class="recap"><span class="resume">Les cuves seront vidées d'autant, et les bouteilles entreront au stock de Commandes.</span><div class="cf-actions"><a class="cf-btn" href="${lien("mises")}">Annuler</a><button class="cf-btn cf-btn-principal">Enregistrer la mise</button></div></div></form>`;
  return { titre: nouv ? "Nouvelle mise" : "Mises en bouteille", barre: `<div class="cf-barre"><h1>${nouv ? "Nouvelle mise en bouteille" : "Mises en bouteille"}</h1><div class="cf-actions">${nouv ? "" : `<a class="cf-btn cf-btn-principal" href="${lien("mises", { nouvelle: 1 })}">Nouvelle mise</a>`}</div></div>`,
    contenu: nouv ? form : `<div class="zone"><div class="principal"><table class="cf-tableau"><thead><tr><th>N° de lot</th><th>Date</th><th>Vin</th><th class="cf-nombre">Volume</th><th class="cf-nombre">Bouteilles</th><th class="masquer-mobile">Cuves</th></tr></thead><tbody>${l.map(m => `<tr data-href="${lien("mises", { num: m.num })}" class="${annulee(m) ? "annule" : ""}" ${sel === m ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${lien("mises", { num: m.num })}">${esc(m.num)}</a></td><td style="white-space:nowrap">${dateC(m.date, true)}</td><td>${esc(m.lib)}</td><td class="cf-nombre">${hl(m.vol)}</td><td class="cf-nombre">${nb(m.bouteilles, 0)}</td><td class="masquer-mobile">${esc(m.cuves.map(nomCuve).join(", ") || "—")}</td></tr>`).join("")}</tbody></table></div>${sel ? detailMise(sel, annulee(sel)) : ""}</div>`, apres: majMise };
}
/* Les numéros des box d'une mise, avec les commandes où l'étiquetage les a notés */
function boxDeMise(m) {
  const pris = (Domaine.d.box || []).filter(b => b.mise === m.num);
  return `<table>${Array.from({ length: m.box }, (_, i) => `<tr><td>Box ${String(i + 1).padStart(2, "0")}</td><td>${esc([...new Set(pris.filter(b => b.n === i + 1).map(b => b.client))].join(", "))}</td></tr>`).join("")}</table>`;
}
function detailMise(m, annulee) {
  const lots = Domaine.d.lots.filter(x => x.lignes.some(y => y.mises.includes(m.num))); const tot = m.compo.reduce((a, c) => a + c[1], 0) || 1;
  return `<section class="cf-detail"><div style="display:flex"><div><div class="cf-meta">Mise du ${dateC(m.date, true)}</div><h2>${esc(m.num)}</h2></div><a class="fermer" href="${lien("mises")}" aria-label="Fermer">×</a></div>${annulee ? `<p class="cf-alerte">Mise annulée au journal de cave.</p>` : ""}<ul class="nu"><li><strong>${esc(m.lib)}</strong></li><li>${nb(m.bouteilles, 0)} bouteilles, ${hl(m.vol)}</li><li>${m.cuves.length ? `Cuve${m.cuves.length > 1 ? "s" : ""} ${esc(m.cuves.map(nomCuve).join(", "))}` : '<span class="vide-l">Aucune cuve notée</span>'}</li>${m.op ? `<li><a href="${lien("journal", { id: m.op })}">Opération n° ${m.op} du journal</a></li>` : ""}</ul>
    ${m.box ? `<div><h3>Box remplis</h3><p class="cf-aide">Sur chaque box : ${esc(m.num)}, ${dateC(m.date, true)}, et son numéro.</p>${boxDeMise(m)}</div>` : ""}
    <div><h3>Parcelles d'origine</h3>${m.compo.length ? `<table>${m.compo.map(([p, v]) => `<tr><td>${esc(p)}</td><td class="n">${nb(v / tot * 100, 0)} %</td></tr>`).join("")}</table>` : `<p class="cf-aide">Non connues.</p>`}</div>
    <div><h3>Partie dans ces commandes</h3>${lots.length ? `<table>${lots.map(x => `<tr><td><a href="./#/lot?n=${encodeURIComponent(x.num)}">${esc(x.num)}</a></td><td>${esc(x.client)}</td></tr>`).join("")}</table>` : `<p class="cf-aide">Aucun lot de commande pour l'instant.</p>`}</div><div><a class="cf-btn" href="./#/lot?n=${encodeURIComponent(m.num)}">Remonter jusqu'aux traitements</a></div></section>`;
}
function majMise(e) {
  const f = document.querySelector('[data-form="mise"]'); if (!f) return; const k = Math.round(num(f.box.value) || 0); document.getElementById("mise-box").textContent = k > 0 && k <= 999 ? `Box 01${k > 1 ? ` à ${String(k).padStart(2, "0")}` : ""}, à noter sur chaque box avec la date et le numéro de lot.` : "Numérotés 01, 02, 03 dans l'ordre de remplissage."; const v = [...f.querySelectorAll("[data-mc]")].reduce((a, i) => a + (num(i.value) || 0), 0); const b = Math.floor(v * 100 / .75 + 1e-6);
  document.getElementById("mise-calc").textContent = v ? `${nb(v)} HL font ${nb(b, 0)} bouteilles au plus.` : "Le calcul se fait à partir du volume.";
}
document.addEventListener("input", e => { if (e.target.dataset.mc || e.target.name === "box") majMise(); });
document.addEventListener("submit", ev => {
  const f = ev.target, t = f.dataset.form; if (t !== "mise" && t !== "encuver") return; ev.preventDefault(); const stop = m => { flash(m, "erreur"); if (t === "mise") { const z = f.querySelector(".err-m") || f.insertBefore(Object.assign(document.createElement("p"), { className: "cf-alerte cf-alerte-erreur err-m" }), f.firstChild); z.setAttribute("role", "alert"); z.innerHTML = m; ui.flash.pop(); window.scrollTo(0, 0); } else rendre(); };
  if (t === "encuver") {
    const a = Domaine.d.apports.find(x => x.id === +f.dataset.id), l = lignesCuves(f).filter(x => x.cuve || x.vol);
    const dire = m => { const r = f.querySelector(".reste-v"); r.innerHTML = `<strong class="texte-rouge">${m}</strong>`; r.scrollIntoView({ block: "nearest" }); };
    if (!l.length) return dire("Choisissez au moins une cuve."); if (l.some(x => !x.cuve || !(x.vol > 0))) return dire("Chaque ligne doit avoir une cuve et un volume."); if (new Set(l.map(x => x.cuve)).size < l.length) return dire("La même cuve est choisie deux fois.");
    const pl = l.find(x => x.vol > libreCuve(cuveParId(x.cuve)) + .001); if (pl) return dire(`Il ne reste que ${hl2(libreCuve(cuveParId(pl.cuve)))} de place dans la cuve ${esc(nomCuve(pl.cuve))}.`);
    const ecart = r2(a.hl - l.reduce((s, x) => s + x.vol, 0)); if (Math.abs(ecart) > .01) return dire(ecart > 0 ? `Il reste ${hl2(ecart)} à loger. Ajoutez une cuve.` : `${hl2(-ecart)} de trop par rapport à la vendange.`);
    const n0 = S.operations.length; const infos = { type: "entree", heure: heureAct(), qui: Domaine.utilisateur().nom, lot: f.lot.value.trim() || a.parcelles[0].nom, couleur: a.couleur, mill: a.date.slice(0, 4), etat: "Moût", motif: "Pressurage", note: `Vendange du ${dateC(a.date)}, ${hl2(a.hl)}` };
    for (const x of l) { let r = x.vol; for (const [i, p] of a.parcelles.entries()) { const v = i === a.parcelles.length - 1 ? r2(r) : r2(x.vol * p.part); r -= v; if (v > 0 && !enregistrerOp({ ...infos, cuve: x.cuve, date: auj(), vol: v, origine: p.nom })) { S.operations.length = n0; sauver(); rendre(); return; } } }
    ui.flash.length = 0; const cuves = l.map(x => ({ cuve: x.cuve, vol: x.vol })); Domaine.modifier(d => Object.assign(d.apports.find(x => x.id === a.id), { statut: "encuve", cuves })); flash(`${hl2(a.hl)} mis en cuve ${cuves.map(c => esc(nomCuve(c.cuve))).join(", ")}.`); aller("cuverie", { cuve: cuves[0].cuve });
  } else {
    const l = [...f.querySelectorAll("[data-mc]")].map(i => ({ cuve: i.dataset.mc, vol: num(i.value), max: +i.dataset.max })).filter(x => x.vol); const date = f.date.value, n = f.num.value.trim().toUpperCase(), bt = num(f.bt.value), vol = r2(l.reduce((a, x) => a + x.vol, 0));
    if (!l.length) return stop("Indiquez le volume tiré d'au moins une cuve."); if (!date || date > auj()) return stop("Indiquez une date passée ou celle d'aujourd'hui.");
    const box = num(f.box.value); if (!(box >= 0 && box <= 999 && Number.isInteger(box))) return stop("Indiquez le nombre de box remplis (0 s'il n'y en a pas)."); const trop = l.find(x => x.vol < 0 || x.vol > x.max + .001); if (trop) return stop(`Il n'y a que ${hl(trop.max)} dans la cuve ${esc(nomCuve(trop.cuve))}.`);
    if (!n) return stop("Indiquez le numéro de lot."); if (Domaine.chercherLot(n)) return stop(`Le numéro ${esc(n)} existe déjà. Choisissez-en un autre.`); if (!(bt > 0) || bt > Math.floor(vol * 100 / .75 + 1e-6)) return stop(`Le nombre de bouteilles ne va pas avec ${hl(vol)}.`);
    const compo = {}; l.forEach(x => { const e = ETAT.E[x.cuve]; Object.entries(e.compo).forEach(([p, v]) => { compo[p] = (compo[p] || 0) + v / e.vol * x.vol; }); });
    const n0 = S.operations.length; const cu = CUVEES.find(c => c[0] === f.cuvee.value);
    if (!cuvesPleinesOk(f, l.map(x => ({ type: "sortie", date, heure: heureAct(), cuve: x.cuve, vol: x.vol })))) return;
    for (const x of l) if (!enregistrerOp({ type: "sortie", date, heure: heureAct(), qui: Domaine.utilisateur().nom, cuve: x.cuve, vol: x.vol, motif: "Mise en bouteille", note: "Lot " + n })) { S.operations.length = n0; sauver(); const m = (ui.flash.pop() || {}).txt || "La mise n'a pas pu être enregistrée."; ui.flash.length = 0; return stop(m); }
    ui.flash.length = 0; Domaine.modifier(d => d.mises.push({ num: n, date, cuvee: cu[0], lib: `${cu[1]} ${f.mill.value.trim()}`, cuves: l.map(x => x.cuve), vol, bouteilles: bt, box, app: S.app, op: S.operations[n0].id, compo: Object.entries(compo).sort((a, b) => b[1] - a[1]).map(([p, v]) => [p, r2(v)]), nouvelle: true }));
    flash(`Mise ${esc(n)} enregistrée : ${nb(bt, 0)} bouteilles au stock.`); aller("mises", { num: n });
  }
});
