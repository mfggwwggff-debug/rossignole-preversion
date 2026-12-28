/* Cave : répartition d'assemblage. On mémorise autant de répartitions qu'on veut, sans toucher aux cuves ;
   chacune s'imprime avec ses cuves dessinées, et celle qu'on retient s'applique à la cave après confirmation. */
"use strict";
const cuvesDe = r => [...new Set([...r.sources, ...r.cibles].map(x => x.cuve))];
const photoCuves = (r, E) => Object.fromEntries(cuvesDe(r).map(id => { const e = E[id]; return [id, { vol: e.vol, lot: e.lot, couleur: e.couleur, mill: e.mill, etat: e.etat, cuvee: e.cuvee }]; }));
/* Une répartition mémorisée appliquée garde le numéro de son opération ; si l'opération est annulée au journal, elle redevient à appliquer */
const opMemo = a => a.op ? S.operations.find(o => o.id === a.op && o.statut === "actif") : null;
function memos() {
  const l = S.archives.filter(a => a.app === S.app && !opMemo(a)).map(a => ({ k: "ar" + a.id, id: a.id, nom: a.nom, date: a.date, qui: a.qui, r: resoudreAssemblage(a, ETAT.E), avant: a.avant || null, a }));
  const f = S.operations.filter(o => o.type === "assemblage" && o.statut === "actif" && o.app === S.app).map(o => ({ k: "op" + o.id, id: o.id, nom: o.nom || o.lot, date: o.date, qui: o.qui, r: RES[o.id], op: o }));
  const tri = (a, b) => b.date.localeCompare(a.date) || b.id - a.id; return [...l.sort(tri), ...f.sort(tri)];
}
/* Contenu des cuves juste avant : gardé à la mémorisation, ou recalculé depuis le journal pour un assemblage appliqué */
function avantDe(m) { if (m.avant) return m.avant; if (!m.op) return photoCuves(m.r, ETAT.E); const E = calculerEtat(null, m.op).E; ETAT = calculerEtat(); return photoCuves(m.r, E); }

/* Les cuves dessinées : à gauche avant l'assemblage, à droite après */
let numAsm = 0;
function dessinAsm(r, avant) {
  const n0 = `n${++numAsm}`; /* le même dessin peut être deux fois dans la page : des repères différents, sinon le vin déborde */
  const src = new Map(r.sources.map(s => [s.cuve, s])), vide = { vol: 0, lot: "", couleur: "", mill: "", etat: "" }, av = id => avant[id] || vide;
  const coul = [...new Set(r.sources.map(s => av(s.cuve).couleur).filter(Boolean))], etats = r.sources.map(s => av(s.cuve).etat);
  const cuve = (id, e, cote, l) => { const c = cuveParId(id) || { id, nom: "?" }; return `<div class="asm-c">${(c.genre ? dessinFut(c, e) : dessinCuve(c, e)).replace(/id="(cv|ft)/, `id="${n0}${cote}$1`).replace(/url\(#(cv|ft)/g, `url(#${n0}${cote}$1`)}<strong>${esc(c.genre ? nomFut(c) : c.nom)}</strong>${l.map(x => `<span>${x}</span>`).join("")}</div>`; };
  const dep = r.sources.map(s => { const e = av(s.cuve), reste = r2(Math.max(0, e.vol - s.vol)); return cuve(s.cuve, e, "a", [codeAn(e) ? `<b>${esc(codeAn(e))}</b>` : "", esc(e.lot || ""), `<b>${hl(s.vol)}</b> à prendre`, r.cibles.some(c => c.cuve === s.cuve) ? "" : reste > .005 ? `reste ${hl(reste)}` : "sera vide"].filter(Boolean)); }).join("");
  const arr = r.cibles.map((c, j) => { const e = av(c.cuve), cu = cuveParId(c.cuve) || {}, s = src.get(c.cuve), base = s ? Math.max(0, e.vol - s.vol) : e.vol, fin = r2(base + r.totCol[j]);
    return cuve(c.cuve, { vol: fin, couleur: coul.length === 1 ? coul[0] : e.couleur, etat: etats.includes("En fermentation") ? "En fermentation" : etats[0] || "" }, "b", [`reçoit <b>${hl(r.totCol[j])}</b>`, cu.cap ? `${nb(fin)} / ${hl(cu.cap)}` : hl(fin)]); }).join("");
  return `<div class="asm-d${r.sources.length + r.cibles.length < 6 ? " peu" : ""}"><div><h3>Avant</h3><div class="asm-l">${dep}</div></div><i class="asm-f" aria-hidden="true">→</i><div><h3>Après</h3><div class="asm-l">${arr}</div></div></div>`;
}
/* La feuille à suivre en cave : une ligne par cuve d'origine, une case à cocher par transfert */
function transfertsAsm(r) {
  return `<table class="asm-t"><thead><tr><th colspan="${r.cibles.length + 1}">Transferts à faire, à cocher au fur et à mesure</th></tr></thead><tbody>${r.sources.map((s, i) => `<tr><th>${esc(nomCuve(s.cuve))} :<span>${hl(s.vol)}</span></th>${r.matrice[i].map((v, j) => `<td>${v ? `<div><i></i><span><b>${hl(v)}</b><br>dans ${esc(nomCuve(r.cibles[j].cuve))}</span></div>` : ""}</td>`).join("")}</tr>`).join("")}
    <tr class="tot"><th>Total reçu</th>${r.totCol.map((v, j) => `<td><b>${hl(v)}</b><br>en ${esc(nomCuve(r.cibles[j].cuve))}</td>`).join("")}</tr></tbody></table>`;
}
function imprimerAsm(m) {
  if (!m.r || m.r.erreur) return; const jour = m.date.split("-").reverse().join("/"), fait = m.op ? `Appliqué à la cave le ${jour}` : `Répartition du ${jour}, pas encore appliquée à la cave`;
  imprimer(`<div class="asm-tete"><img src="img/logo.png" alt="Cherrier Frères"><div><h1>${esc(m.nom)}</h1><p>Répartition d'assemblage, ${esc(APP[S.app])}</p><p>${fait}${m.qui ? `, par ${esc(m.qui)}` : ""}. Total : ${hl(m.r.total)}.</p></div></div>${dessinAsm(m.r, avantDe(m))}${transfertsAsm(m.r)}`, `Assemblage ${m.nom} ${m.date}`);
}

/* En bas de la page : ce qui est mémorisé, puis ce qui a été appliqué */
function listeMemos() {
  const l = memos(), bt = (acte, m, lib, plus = "") => `<button class="cf-btn ${plus}" data-asm="${acte}" data-k="${m.k}">${lib}</button>`;
  return `<section class="section" id="asm-memo"><h2>Assemblages mémorisés</h2>${l.length ? `<ul class="asm-memo">${l.map(m => { const ok = m.r && !m.r.erreur;
    return `<li><div><strong>${esc(m.nom)}</strong><span>${ok ? `${esc(m.r.sources.map(s => nomCuve(s.cuve)).join(", "))} → ${esc(m.r.cibles.map(c => nomCuve(c.cuve)).join(", "))}, ${hl(m.r.total)}` : esc((m.r || {}).erreur || "")}</span><span class="cf-statut ${m.op ? "cf-statut-ok" : "cf-statut-neutre"}">${m.op ? "Appliqué" : "Mémorisé"} le ${dateC(m.date)}</span></div>
      <div class="asm-a">${m.op ? "" : bt("appliquer", m, "Appliquer à la cave")}${ok ? bt("imprimer", m, "Imprimer ou PDF") : ""}${m.op ? `<a class="cf-btn" href="${lien("journal", { id: m.id, annee: m.date.slice(0, 4) })}">Voir au journal</a>` : bt("reprendre", m, "Reprendre") + bt("supprimer", m, "Supprimer", "cf-btn-danger")}</div></li>`; }).join("")}</ul>` : '<p class="texte-3">Aucun assemblage mémorisé.</p>'}</section>`;
}
function memoriser(nom, lot) {
  const b = brouillon(), r = analyseRepartition(b, ETAT.E); if (r.erreur || r.notes.some(x => x[0] === "erreur")) { flash("La répartition contient une erreur : corrigez-la avant de la mémoriser.", "erreur"); rendre(); return; }
  const pris = new Set(S.archives.filter(a => a.app === S.app).map(a => a.nom)); let n = nom, i = 2; while (pris.has(n)) n = `${nom} (${i++})`;
  S.archives.push({ id: nouvelId(S.archives), nom: n, lot, app: S.app, date: auj(), qui: S.utilisateur, pas: b.pas, sources: r.sources, cibles: r.cibles.map((c, j) => ({ cuve: c.cuve, vol: r.totCol[j] })), avant: photoCuves(r, ETAT.E) });
  S.brouillon[S.app] = {}; sauver(); flash(`« ${esc(n)} » est mémorisé. La cave n'a pas changé.`); rendre(); const z = document.getElementById("asm-memo"); if (z) z.scrollIntoView({ block: "center" });
}

/* Cuves dont le contenu n'est plus celui de la mémorisation */
function cuvesBougees(m) {
  const av = m.avant || {}, dit = e => e.vol > .005 ? `${hl(e.vol)}${e.lot ? ` de « ${esc(e.lot)} »` : ""}` : "vide";
  return cuvesDe(m.r).filter(id => av[id]).map(id => ({ id, a: av[id], e: ETAT.E[id] })).filter(({ a, e }) => Math.abs(a.vol - e.vol) > .05 || (a.vol > .005 && e.vol > .005 && a.lot !== e.lot)).map(x => ({ id: x.id, txt: `<strong>${esc(nomCuve(x.id))}</strong> : ${dit(x.a)}, maintenant ${dit(x.e)}` }));
}
/* Repris après un changement : une cuve prise en entier est relue avec son contenu actuel, les destinations selon leur place */
function reprendre(m, relire) {
  const x = m.a, av = x.avant || {}, plein = s => av[s.cuve] && Math.abs(av[s.cuve].vol - s.vol) < .06;
  S.brouillon[S.app] = { nom: x.nom, lot: x.lot, pas: x.pas, sources: x.sources.filter(s => !relire || ETAT.E[s.cuve].vol > .005).map(s => ({ cuve: s.cuve, vol: relire && plein(s) ? null : s.vol })), cibles: x.cibles.map(k => ({ cuve: k.cuve, vol: relire ? null : k.vol })) };
  sauver(); if (route().page === "assemblage") { rendre(); scrollTo(0, 0); } else aller("assemblage");
}
/* Confirmation avant de toucher à la cave : si les cuves ont changé depuis, on bloque et on propose de corriger le logiciel ou de refaire l'assemblage */
function confirmerAsm(m) {
  const r = analyseRepartition(m.a, ETAT.E), bouge = cuvesBougees(m), notes = r.erreur ? [["erreur", esc(r.erreur)]] : r.notes.filter(n => n[0] !== "info");
  const bloque = bouge.length > 0 || notes.some(n => n[0] === "erreur"); let d = document.getElementById("asm-ok"); if (d) d.remove();
  d = document.createElement("dialog"); d.id = "asm-ok"; d.setAttribute("aria-labelledby", "asm-ok-t"); document.body.appendChild(d);
  const voir = (bouge[0] || {}).id || (m.r.sources[0] || {}).cuve, fut = (cuveParId(voir) || {}).genre;
  d.innerHTML = bloque ? `<form method="dialog"><h2 id="asm-ok-t" tabindex="-1" autofocus>« ${esc(m.nom)} » ne peut pas être appliqué</h2>
    ${bouge.length ? `<div class="cf-alerte cf-alerte-erreur">Ces cuves ont changé depuis le ${m.date.split("-").reverse().join("/")} :<ul>${bouge.map(x => `<li>${x.txt}</li>`).join("")}</ul></div>` : notes.filter(n => n[0] === "erreur").map(n => `<p class="cf-alerte cf-alerte-erreur">${n[1]}</p>`).join("")}
    <div class="asm-ch"><div><h3>Le logiciel n'est pas à jour</h3><p>Corrigez le contenu des cuves, puis appliquez l'assemblage.</p><a class="cf-btn" href="${fut ? lien("chai", { f: voir }) : lien("cuverie", { cuve: voir })}" data-asm-fermer>Mettre à jour les cuves</a></div>
    <div><h3>Les cuves ont vraiment changé</h3><p>Refaites la répartition avec leur contenu actuel.</p><button class="cf-btn" value="refaire">Refaire l'assemblage</button></div></div>
    <div class="asm-a"><button class="cf-btn" value="non">Fermer</button></div></form>`
  : `<form method="dialog"><h2 id="asm-ok-t" tabindex="-1" autofocus>Appliquer « ${esc(m.nom)} » à la cave ?</h2>${notes.map(n => `<p class="cf-alerte">${n[1]}</p>`).join("")}${dessinAsm(r, photoCuves(r, ETAT.E))}
    <label class="cf-label asm-date">Date de l'assemblage<span class="cf-champ"><input type="date" name="date" value="${auj()}" max="${auj()}" required></span></label><p class="cf-aide">Le contenu de ces cuves sera mis à jour. Une erreur s'annule dans le journal de cave.</p>
    <div class="asm-a"><button class="cf-btn" value="non" formnovalidate>Annuler</button><button class="cf-btn cf-btn-principal" value="oui">Appliquer à la cave</button></div></form>`;
  const vers = d.querySelector("[data-asm-fermer]"); if (vers) vers.addEventListener("click", () => d.close("non"));
  d.addEventListener("click", e => { if (e.target === d) d.close("non"); });
  d.addEventListener("close", () => { const date = (d.querySelector('[name="date"]') || {}).value || auj(), oui = d.returnValue === "oui"; const refaire = d.returnValue === "refaire"; d.remove(); if (refaire) { reprendre(m, true); return; } if (!oui) return;
    const o = { type: "assemblage", arrondi: 2, date, heure: date === auj() ? heureAct() : "23:00", qui: S.utilisateur, nom: m.nom, lot: m.a.lot || m.nom, pas: m.a.pas, sources: r.sources, cibles: r.cibles };
    if (enregistrerOp(o)) { m.a.op = o.id; sauver(); ui.flash = [{ txt: `« ${esc(m.nom)} » est appliqué. <a href="${lien("cuverie", { f: "occupees" })}">Voir la cuverie</a>`, cat: "ok" }]; } rendre(); scrollTo(0, 0); });
  d.showModal();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-asm]"); if (!b) return; const acte = b.dataset.asm;
  if (acte === "imprimer-brouillon") { const br = brouillon(), r = analyseRepartition(br, ETAT.E), n = document.querySelector('[data-form="memoriser-assemblage"] [name="nom"]'); imprimerAsm({ nom: (n && n.value.trim()) || br.nom || "Assemblage", date: auj(), qui: S.utilisateur, r }); return; }
  const m = memos().find(x => x.k === b.dataset.k); if (!m) return;
  if (acte === "imprimer") imprimerAsm(m);
  else if (acte === "appliquer") confirmerAsm(m);
  else if (acte === "reprendre") reprendre(m);
  else if (acte === "supprimer" && confirm(`Supprimer « ${m.nom} » ? La cave ne change pas.`)) { S.archives = S.archives.filter(a => a.id !== m.id); sauver(); flash("Assemblage supprimé."); const y = scrollY; if (route().page === "archives") aller("archives", { o: "repartitions" }); else { rendre(); scrollTo(0, y); } }
});
