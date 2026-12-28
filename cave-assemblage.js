/* Cave : répartition d'assemblage. On mémorise autant de répartitions qu'on veut, sans toucher aux cuves ;
   chacune s'imprime avec ses cuves dessinées, et celle qu'on retient s'applique à la cave après confirmation. */
"use strict";
const cuvesDe = r => [...new Set([...r.sources, ...r.cibles].map(x => x.cuve))];
const photoCuves = (r, E) => Object.fromEntries(cuvesDe(r).map(id => { const e = E[id]; return [id, { vol: e.vol, lot: e.lot, couleur: e.couleur, mill: e.mill, etat: e.etat }]; }));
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
  const dep = r.sources.map(s => { const e = av(s.cuve), reste = r2(Math.max(0, e.vol - s.vol)); return cuve(s.cuve, e, "a", [esc(e.lot || ""), `<b>${hl(s.vol)}</b> à prendre`, r.cibles.some(c => c.cuve === s.cuve) ? "" : reste > .005 ? `reste ${hl(reste)}` : "sera vide"].filter(Boolean)); }).join("");
  const arr = r.cibles.map((c, j) => { const e = av(c.cuve), cu = cuveParId(c.cuve) || {}, s = src.get(c.cuve), base = s ? Math.max(0, e.vol - s.vol) : e.vol, fin = r2(base + r.totCol[j]);
    return cuve(c.cuve, { vol: fin, couleur: coul.length === 1 ? coul[0] : e.couleur, etat: etats.includes("En fermentation") ? "En fermentation" : etats[0] || "" }, "b", [`reçoit <b>${hl(r.totCol[j])}</b>`, cu.cap ? `${nb(fin)} / ${hl(cu.cap)}` : hl(fin)]); }).join("");
  return `<div class="asm-d${r.sources.length + r.cibles.length < 6 ? " peu" : ""}"><div><h3>Avant</h3><div class="asm-l">${dep}</div></div><i class="asm-f" aria-hidden="true">→</i><div><h3>Après</h3><div class="asm-l">${arr}</div></div></div>`;
}
function imprimerAsm(m) {
  if (!m.r || m.r.erreur) return; const jour = m.date.split("-").reverse().join("/"), fait = m.op ? `Appliqué à la cave le ${jour}` : `Répartition du ${jour}, pas encore appliquée à la cave`;
  imprimer(enteteImp("Répartition d'assemblage", `<strong>${esc(m.nom)}</strong><br>${fait}${m.qui ? `, par ${esc(m.qui)}` : ""}. Total : ${hl(m.r.total)}.`) + dessinAsm(m.r, avantDe(m)) + htmlMatrice(m.r), `Assemblage ${m.nom} ${m.date}`);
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

/* Confirmation avant de toucher à la cave : les volumes sont revérifiés avec le contenu actuel des cuves */
function confirmerAsm(m) {
  const r = analyseRepartition(m.a, ETAT.E), notes = r.erreur ? [["erreur", esc(r.erreur)]] : r.notes.filter(n => n[0] !== "info"), avant = m.avant || {};
  const change = m.r.sources.filter(s => avant[s.cuve] && avant[s.cuve].lot !== ETAT.E[s.cuve].lot).map(s => `${esc(nomCuve(s.cuve))} contenait « ${esc(avant[s.cuve].lot || "rien")} », maintenant « ${esc(ETAT.E[s.cuve].lot || "rien")} »`);
  if (change.length) notes.unshift(["attention", `<strong>Le contenu a changé depuis :</strong> ${change.join(" ; ")}.`]);
  const bloque = notes.some(n => n[0] === "erreur"); let d = document.getElementById("asm-ok"); if (d) d.remove();
  d = document.createElement("dialog"); d.id = "asm-ok"; d.setAttribute("aria-labelledby", "asm-ok-t"); document.body.appendChild(d);
  d.innerHTML = `<form method="dialog"><h2 id="asm-ok-t" tabindex="-1" autofocus>Appliquer « ${esc(m.nom)} » à la cave ?</h2>${notes.map(([c, t]) => `<p class="cf-alerte ${c === "erreur" ? "cf-alerte-erreur" : ""}">${t}</p>`).join("")}${r.erreur ? "" : dessinAsm(r, photoCuves(r, ETAT.E))}
    ${bloque ? "" : `<label class="cf-label asm-date">Date de l'assemblage<span class="cf-champ"><input type="date" name="date" value="${auj()}" max="${auj()}" required></span></label><p class="cf-aide">Le contenu de ces cuves sera mis à jour. Une erreur s'annule dans le journal de cave.</p>`}
    <div class="asm-a"><button class="cf-btn" value="non" formnovalidate>${bloque ? "Fermer" : "Annuler"}</button>${bloque ? "" : '<button class="cf-btn cf-btn-principal" value="oui">Appliquer à la cave</button>'}</div></form>`;
  d.addEventListener("click", e => { if (e.target === d) d.close("non"); });
  d.addEventListener("close", () => { const date = (d.querySelector('[name="date"]') || {}).value || auj(), oui = d.returnValue === "oui"; d.remove(); if (!oui) return;
    const o = { type: "assemblage", date, heure: date === auj() ? heureAct() : "23:00", qui: S.utilisateur, nom: m.nom, lot: m.a.lot || m.nom, pas: m.a.pas, sources: r.sources, cibles: r.cibles };
    if (enregistrerOp(o)) { m.a.op = o.id; sauver(); ui.flash = [{ txt: `« ${esc(m.nom)} » est appliqué. <a href="${lien("cuverie", { f: "occupees" })}">Voir la cuverie</a>`, cat: "ok" }]; } rendre(); scrollTo(0, 0); });
  d.showModal();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-asm]"); if (!b) return; const acte = b.dataset.asm;
  if (acte === "imprimer-brouillon") { const br = brouillon(), r = analyseRepartition(br, ETAT.E), n = document.querySelector('[data-form="memoriser-assemblage"] [name="nom"]'); imprimerAsm({ nom: (n && n.value.trim()) || br.nom || "Assemblage", date: auj(), qui: S.utilisateur, r }); return; }
  const m = memos().find(x => x.k === b.dataset.k); if (!m) return;
  if (acte === "imprimer") imprimerAsm(m);
  else if (acte === "appliquer") confirmerAsm(m);
  else if (acte === "reprendre") { const x = m.a; S.brouillon[S.app] = { nom: x.nom, lot: x.lot, pas: x.pas, sources: x.sources.map(s => ({ ...s })), cibles: x.cibles.map(c => ({ ...c })) }; sauver(); if (route().page === "assemblage") { rendre(); scrollTo(0, 0); } else aller("assemblage"); }
  else if (acte === "supprimer" && confirm(`Supprimer « ${m.nom} » ? La cave ne change pas.`)) { S.archives = S.archives.filter(a => a.id !== m.id); sauver(); flash("Assemblage supprimé."); const y = scrollY; if (route().page === "archives") aller("archives", { o: "repartitions" }); else { rendre(); scrollTo(0, y); } }
});
