/* Degrés : le suivi des classeurs « Degré Probable Sancerre » et « Degré Probable Menetou » (reçus le 28 décembre 2026).
   Densité de départ, correction de sucre, 1re analyse, correction de sucre, 2e analyse avec sucres résiduels. */
const PAR_DEGRE = { Rouge: 1.75, autre: 1.6 }; // kg de sucre par hL pour gagner 1 % vol.
const kgDegre = coul => coul === "Rouge" ? PAR_DEGRE.Rouge : PAR_DEGRE.autre;
const objectifDegre = () => S.reglages.objectif_degre || 12.5;
const cleDegre = c => `${S.campagne}|${c.id}|${ETAT.E[c.id].inst || ""}`;
const nombre = v => v !== null && v !== undefined && v !== "";
/* La fiche d'une cuve ; après un transfert, celle du vin d'origine sert de point de départ. */
function ficheDegre(c) {
  const T = S.degres || {}, e = ETAT.E[c.id], suivi = SUIVIS[e.inst], d0 = suivi && suivi.mesures.slice().sort((a, b) => (a.date + (a.heure || "")).localeCompare(b.date + (b.heure || ""))).find(m => nombre(m.densite));
  const f = T[cleDegre(c)] || (e.inst && Object.entries(T).filter(([k]) => k.startsWith(S.campagne + "|") && k.endsWith("|" + e.inst)).map(x => x[1]).sort((a, b) => (b.le || "").localeCompare(a.le || ""))[0]) || {};
  const part = kg => nombre(kg) && +f.vol && !T[cleDegre(c)] ? r2(kg * Math.min(1, e.vol / f.vol)) : kg; // le sucre suit la part de vin transférée
  return { ...f, sucre1: part(f.sucre1), sucre2: part(f.sucre2), vol: T[cleDegre(c)] ? f.vol : e.vol, densite: nombre(f.densite) ? f.densite : d0 ? d0.densite : null };
}
function calculDegre(f, coul) {
  const k = kgDegre(coul), vol = +f.vol || 0, dep = nombre(f.densite) ? degreProbable(f.densite, coul) : null, plus = (d, kg) => nombre(d) && nombre(kg) && vol ? d + kg / (vol * k) : null, faut = d => nombre(d) && vol && d < objectifDegre() ? (objectifDegre() - d) * k * vol : null;
  return { dep, prob1: plus(dep, f.sucre1), faut1: faut(dep), prob2: plus(f.analyse, f.sucre2), faut2: faut(f.analyse) };
}
const enDeg = v => nombre(v) ? `${nb(v, 2)} %` : '<span class="texte-3">—</span>';
function cuvesDegres() { return cuvesApp().filter(c => { const e = ETAT.E[c.id]; return e.vol > 0 && (String(e.mill).includes(String(S.campagne)) || (S.degres || {})[cleDegre(c)]); }); }
function vDegres(q) {
  const l = cuvesDegres(), sel = l.find(c => c.id === q.get("cuve")), coul = c => ETAT.E[c.id].couleur || "Autre", groupes = ["Blanc", "Rouge", "Rosé"].filter(x => l.some(c => coul(c) === x)).concat([...new Set(l.map(coul))].filter(x => !["Blanc", "Rouge", "Rosé"].includes(x)));
  const barre = `<div class="cf-barre"><h1>Degrés ${esc(S.campagne)}</h1><div class="cf-actions"><button class="cf-btn" data-act="xlsx-degres">Exporter (Excel)</button><button class="cf-btn" data-act="imprimer-outils">Imprimer</button></div></div>`;
  const lignes = groupes.map(g => {
    const cs = l.filter(c => coul(c) === g).map(c => { const f = ficheDegre(c); return { c, f, k: calculDegre(f, g) }; });
    const moy = lire => { const v = cs.filter(x => nombre(lire(x)) && +x.f.vol), t = v.reduce((a, x) => a + +x.f.vol, 0); return t ? v.reduce((a, x) => a + lire(x) * x.f.vol, 0) / t : null; };
    return `<tr class="groupe"><th colspan="7">${{ Blanc: "Blancs", Rouge: "Rouges", Rosé: "Rosés" }[g] || esc(g)}</th></tr>` + cs.map(({ c, f, k }) => { const h = lien("degres", { cuve: c.id }), s = (+f.sucre1 || 0) + (+f.sucre2 || 0); return `<tr data-href="${h}" ${sel === c ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${h}">${esc(c.nom)}</a><span class="texte-3 type">${esc(nomVin(ETAT.E[c.id]))}</span></td><td class="cf-nombre masquer-mobile">${hl(+f.vol)}</td><td class="cf-nombre">${enDeg(k.dep)}</td><td class="cf-nombre masquer-mobile">${enDeg(f.analyse)}</td><td class="cf-nombre masquer-mobile">${s ? nb(s, 0) + " kg" : '<span class="texte-3">—</span>'}</td><td class="cf-nombre"><strong>${enDeg(f.fini)}</strong></td><td class="cf-nombre">${nombre(f.sucres) ? nb(f.sucres, 2) + " g/L" : '<span class="texte-3">—</span>'}</td></tr>`; }).join("")
      + (cs.length > 1 ? `<tr class="moy"><td>Moyenne</td><td class="cf-nombre masquer-mobile">${hl(r2(cs.reduce((a, x) => a + (+x.f.vol || 0), 0)))}</td><td class="cf-nombre">${enDeg(moy(x => x.k.dep))}</td><td class="cf-nombre masquer-mobile">${enDeg(moy(x => x.f.analyse))}</td><td class="masquer-mobile"></td><td class="cf-nombre">${enDeg(moy(x => x.f.fini))}</td><td class="cf-nombre">${nombre(moy(x => x.f.sucres)) ? nb(moy(x => x.f.sucres), 2) + " g/L" : ""}</td></tr>` : "");
  }).join("");
  return { titre: "Degrés", barre, contenu: `<div class="zone"><div class="principal">${l.length ? `<table class="cf-tableau"><thead><tr><th>Cuve</th><th class="cf-nombre masquer-mobile">Volume</th><th class="cf-nombre">Départ</th><th class="cf-nombre masquer-mobile">1re analyse</th><th class="cf-nombre masquer-mobile">Sucre ajouté</th><th class="cf-nombre">Fini</th><th class="cf-nombre">Sucres</th></tr></thead><tbody>${lignes}</tbody></table>` : `<p class="vide">Aucun vin ${esc(S.campagne)} en cuve.</p>`}</div>${sel ? detailDegre(sel) : ""}</div>`, apres: () => { const f = document.querySelector('[data-form="degre-fiche"]'); if (f) majDegre(f); } };
}
function detailDegre(c) {
  const f = ficheDegre(c), e = ETAT.E[c.id], ch = (lib, n, u) => `<label class="cf-label">${lib}<span class="cf-champ"><input name="${n}" inputmode="decimal" autocomplete="off" value="${nombre(f[n]) ? String(f[n]).replace(".", ",") : ""}">${u ? `<span class="u-d">${u}</span>` : ""}</span></label>`;
  const etape = (t, champs, sortie, ouvert) => ouvert === undefined ? `<fieldset class="et-d"><legend>${t}</legend><div class="ligne-form">${champs}</div>${sortie ? `<p class="r-d" data-r="${sortie}" aria-live="polite"></p>` : ""}</fieldset>` : `<details class="et-d" ${ouvert ? "open" : ""}><summary>${t}</summary><div class="ligne-form">${champs}</div><p class="r-d" data-r="${sortie}" aria-live="polite"></p></details>`;
  return `<section class="cf-detail" aria-label="Degrés de la cuve"><div style="display:flex;align-items:flex-start"><div><div class="cf-meta">${esc(nomVin(e))}</div><h2>Cuve ${esc(c.nom)}</h2></div><a class="fermer" href="${lien("degres")}" aria-label="Fermer">×</a></div>
    <form data-form="degre-fiche" data-cuve="${c.id}" data-coul="${esc(e.couleur)}" autocomplete="off">
      ${etape("Départ", ch("Volume", "vol", "HL") + ch("Densité", "densite"), "dep")}
      ${etape("Ajouter du sucre", ch("Sucre ajouté", "sucre1", "kg"), "prob1", nombre(f.sucre1))}
      ${etape("1re analyse du labo", ch("Degré", "analyse", "% vol."), "")}
      ${etape("Ajouter du sucre", ch("Sucre ajouté", "sucre2", "kg"), "prob2", nombre(f.sucre2))}
      ${etape("2e analyse du labo", ch("Degré fini", "fini", "% vol.") + ch("Sucres résiduels", "sucres", "g/L"), "")}
      <p class="err-d cf-alerte cf-alerte-erreur" role="alert" hidden></p><button class="cf-btn cf-btn-principal">Enregistrer</button>
    </form></section>`;
}
const lireDegre = f => Object.fromEntries(["vol", "densite", "sucre1", "analyse", "sucre2", "fini", "sucres"].map(n => [n, num(f.elements[n].value)]));
function majDegre(f) {
  const v = lireDegre(f), k = calculDegre(v, f.dataset.coul), R = { dep: nombre(k.dep) ? `Degré probable : <strong>${nb(k.dep, 1)} % vol.</strong>` : nombre(v.densite) ? "Densité hors de la table (1040 à 1119)." : "" };
  const sucre = (base, faut, prob, quoi) => [faut ? `Il faut <strong>${nb(faut, 0)} kg</strong> pour atteindre ${nb(objectifDegre(), 1)} % vol.` : nombre(base) ? `Déjà à ${nb(objectifDegre(), 1)} % vol. ou plus.` : `Remplissez d'abord ${quoi}.`, nombre(prob) ? `Nouveau degré probable : <strong>${nb(prob, 2)} % vol.</strong>` : ""].filter(Boolean).join("<br>");
  R.prob1 = sucre(k.dep, k.faut1, k.prob1, "la densité"); R.prob2 = sucre(v.analyse, k.faut2, k.prob2, "la 1re analyse"); f.querySelectorAll("[data-r]").forEach(p => { if (p.dataset.r) p.innerHTML = R[p.dataset.r]; });
}
document.addEventListener("input", ev => { const f = ev.target.closest('[data-form="degre-fiche"]'); if (f) majDegre(f); });
document.addEventListener("submit", ev => {
  const f = ev.target; if (f.dataset.form !== "degre-fiche") return; ev.preventDefault();
  const v = lireDegre(f), c = cuveParId(f.dataset.cuve), err = f.querySelector(".err-d");
  const pb = [...f.querySelectorAll("input")].some(i => i.value.trim() && num(i.value) === null) ? "Un des champs n'est pas un nombre." : Object.values(v).some(x => x < 0) ? "Un des nombres est négatif." : !v.vol ? "Le volume manque." : nombre(v.densite) && (v.densite < 980 || v.densite > 1150) ? "La densité s'écrit comme 1095." : [v.analyse, v.fini].some(x => x > 20) ? "Un degré dépasse 20 % vol." : "";
  if (pb) { err.hidden = false; err.textContent = pb; return; }
  S.degres = S.degres || {}; S.degres[cleDegre(c)] = { ...v, cuve: c.id, lot: ETAT.E[c.id].lot, couleur: f.dataset.coul, qui: S.utilisateur, le: maintenant() }; sauver(); flash(`Degrés de la cuve ${esc(c.nom)} enregistrés.`); aller("degres");
});
function exporterDegres() {
  const lignes = cuvesDegres().map(c => { const f = ficheDegre(c), k = calculDegre(f, ETAT.E[c.id].couleur); return { Cuve: c.nom, Vin: ETAT.E[c.id].lot, Couleur: ETAT.E[c.id].couleur, "Volume (HL)": f.vol, "Densité de départ": f.densite, "Degré de départ": k.dep, "Sucre ajouté 1 (kg)": f.sucre1, "Degré probable 1": k.prob1 && r2(k.prob1), "1re analyse": f.analyse, "Sucre ajouté 2 (kg)": f.sucre2, "Degré probable 2": k.prob2 && r2(k.prob2), "Degré fini": f.fini, "Sucres résiduels (g/L)": f.sucres }; });
  xlsx(`Degres ${S.campagne} ${APP[S.app]}.xlsx`, { Degrés: lignes });
}
