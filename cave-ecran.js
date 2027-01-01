/* L'écran tactile de la cuverie de Sancerre : le plan des cuves (ou la liste), une fiche, et la mesure au pavé numérique.
   Tout passe par le même journal que le reste de Cave. Après deux minutes sans rien toucher, on revient au plan et le nom choisi s'efface. */
"use strict";
const EC = { lieu: "Cuverie", vue: "plan", sel: null, mode: "fiche", champ: "densite", densite: "", temp: "", etat: "", cuvee: "", nom: "", qui: "", err: "", retour: false };
const REPOS = 120000, LIEUX_EC = { "Cuverie": "Cuverie", "Réception vendange": "Réception Vendange", "Cave fûts": "Cave futs", "Enterrée": "Enterrée" };
const affichage = () => !!Domaine.utilisateur().affichage;
/* Les salles du plan, à la taille de l'écran. Les cuves viennent du plan de Cave ; « x0 » et « w » disent quelle partie on montre.
   « rang » écarte les cuves rondes de la réception, en pixels, pour les dessiner plus grandes sans changer leur ordre. */
const SALLES = {
  "Cuverie": { plan: 1, x0: 0, w: 777, h: 226, L: 1360, R: 47, murs: [[[0, 125], [0, 0], [777, 0], [777, 92]], [[777, 128], [777, 226], [174, 226]], [[100, 226], [0, 226], [0, 200]]], mots: [["Vers les bouteilles", 8, 154], ["Vers la cave fûts", 676, 106]] },
  "Réception vendange": { plan: 0, x0: 0, w: 1000, h: 236, L: 1360, R: 62, rang: { P11: 80, P10: 216, P9: 367, F2: 503, F1: 639, P8: 790, P7: 926, P6: 1062, P5: 1198, P12: 80, P13: 80, F7: 790, F8: 926, T2: 1062, T3: 1198 }, murs: [[[190, 0], [0, 0], [0, 236], [1000, 236], [1000, 0], [280, 0]]], mots: [] },
  "Cave fûts": { plan: 1, x0: 777, w: 223, h: 226, L: 652, R: 74, murs: [[[777, 92], [777, 0], [1000, 0], [1000, 226], [777, 226], [777, 128]]], mots: [["Vers la cuverie", 783, 106], ["6 fûts", 936, 78]], futs: true },
};
/* L'écran garde la forme de la fenêtre, pour ne laisser aucune bande : 1920 × 1080 au moins, plus large ou plus haut si la fenêtre l'est.
   Le plan prend la place gagnée. Au-delà de ces limites (téléphone debout, fenêtre très étroite), on centre comme avant. */
const TAILLE_EC = { l: 1920, h: 1080 };
function taillerEc() {
  const ech = Math.min(innerWidth / 1920, innerHeight / 1080) || 1, l = Math.min(2640, innerWidth / ech), h = Math.min(1440, innerHeight / ech), st = document.documentElement.style;
  st.setProperty("--ec-l", l + "px"); st.setProperty("--ec-h", h + "px"); if (Math.abs(l - TAILLE_EC.l) < 1 && Math.abs(h - TAILLE_EC.h) < 1) return;
  Object.assign(TAILLE_EC, { l, h });
  /* Seul le plan est redessiné : la fiche ouverte et ce qui est en train d'être tapé ne bougent pas */
  document.querySelectorAll(".ec-scene.part").forEach(n => n.remove()); const s = document.querySelector('.ec-scene[data-vue="plan"]'); if (s) s.innerHTML = planEc();
}
const cuvesEc = l => cuvesApp("S").filter(c => c.loc === LIEUX_EC[l]);
const boutonEc = (acte, v, texte, oui, plus = "") => `<button type="button" data-ec="${acte}" data-v="${esc(v)}" ${oui !== undefined ? `aria-pressed="${!!oui}"` : ""} ${plus}>${texte}</button>`;
const quandEc = m => m.date === auj() ? `aujourd'hui${m.heure ? " à " + heure(m.heure) : ""}` : `le ${dateC(m.date)}`;
/* Les mesures du vin qui est dans la cuve, y compris celles prises avant un transfert. Une cuve vide les garde dans le journal, mais n'en montre plus. */
const mesuresEc = e => e.vol > 0 ? e.mesures : [];
const venueDe = (c, m) => m.cuve !== c.id ? `, dans la cuve ${esc(nomCuve(m.cuve))}` : "";
/* « SB 26 Saint-Satur » s'écrit sur deux lignes dans la cuve ; les noms longs sont raccourcis */
function lotCourt(lot) { const t = String(lot || "").replace(/^Sancerre (blanc|rosé|rouge)/, (_, c) => ({ blanc: "Blanc", rosé: "Rosé", rouge: "Rouge" }[c])).replace(/\b20(\d\d)\b/, "$1").replace("Saint-", "St-").split(" "); const a = t.length > 1 && /^\d+$/.test(t[1]) ? t.splice(0, 2).join(" ") : t.shift(); const b = t.join(" "); return [a, b.length > 9 ? b.slice(0, 8) + "…" : b]; }

/* Fermentation : des bulles pétillent sur la partie remplie du contour. Le délai suit l'horloge, pour qu'un nouveau dessin ne les fasse pas repartir. */
function bullesEc(L, H, carre, n, teinte, cle) {
  const m = 5, R = L / 2 - m, a = L / 2 - m, h = H - 2 * m, tour = 4 * a + 2 * h, graine = [...cle].reduce((x, k) => x * 31 + k.charCodeAt(0) >>> 0, 7), hasard = i => { const x = Math.sin(graine % 9973 + i * 78.233) * 43758.5453; return x - Math.floor(x); }, nombre = Math.max(4, Math.round(n / 9));
  const point = f => { if (!carre) return [L / 2 - R * Math.sin(f * 2 * Math.PI), L / 2 + R * Math.cos(f * 2 * Math.PI)]; let d = f * tour; if (d < a) return [L / 2 - d, H - m]; d -= a; if (d < h) return [m, H - m - d]; d -= h; if (d < 2 * a) return [m + d, m]; d -= 2 * a; if (d < h) return [L - m, m + d]; return [L - m - (d - h), H - m]; };
  return Array.from({ length: nombre }, (_, i) => { const [x, y] = point((i + .15 + .7 * hasard(i)) / nombre * n / 100), duree = 1.7 + 1.5 * hasard(i + 40); return `<circle class="bulle" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2.4 + 2.4 * hasard(i + 80)).toFixed(1)}" style="stroke:color-mix(in srgb, ${teinte} 62%, #1E1E1E);animation-duration:${duree.toFixed(2)}s;animation-delay:-${((performance.now() / 1000 + 9 * hasard(i + 120)) % duree).toFixed(2)}s"/>`; }).join("");
}

/* Un nom donné à la main : deux lignes dans une cuve carrée, une seule dans une ronde */
function nomCourt(nom, carre, max) { const coupe = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t, mots = nom.split(/\s+/); if (!carre) return [coupe(nom, max)]; let a = mots.shift(); while (mots.length && (a + " " + mots[0]).length <= max) a += " " + mots.shift(); return [a, ...(mots.length ? nomCourt(mots.join(" "), mots.length > 1, max) : [])].slice(0, 3).map(t => coupe(t, max)); }
function cuveEc(c, g) {
  const e = ETAT.E[c.id], p = e.vol > 0, L = Math.round(g.l), H = Math.round(g.h), m = 5, R = L / 2 - m, ici = EC.sel === c.id, petit = !g.carre && L < 110, [a, b] = lotCourt(e.lot), code = codeCuvee(e);
  const tour = g.carre ? `M${L / 2} ${H - m}H${m}V${m}H${L - m}V${H - m}Z` : `M${L / 2} ${L / 2 + R}A${R} ${R} 0 1 1 ${L / 2} ${L / 2 - R}A${R} ${R} 0 1 1 ${L / 2} ${L / 2 + R}Z`, n = p ? c.cap ? Math.min(100, Math.max(3, e.vol / c.cap * 100)) : 60 : 0;
  return `<button type="button" class="ec-c ${!g.carre && L > 110 ? "g" : ""} ${p ? "" : "v"} ${ici ? "ici" : ""}" data-ec="cuve" data-v="${esc(c.id)}" data-forme="${g.carre ? "carre" : "rond"}" aria-pressed="${ici}" aria-label="Cuve ${esc(c.nom)}, ${p ? `${esc(nomOuLot(e))}, ${nb(e.vol)} hectolitres` : "vide"}" style="${styleVin(e)};${g.x !== undefined ? `position:absolute;left:${Math.round(g.x)}px;top:${Math.round(g.y)}px;` : ""}width:${L}px;height:${H}px"><svg width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" aria-hidden="true"><path class="bord${c.flexible ? " fl" : ""}" d="${tour}"/>${p ? `<path class="creux" d="${tour}"/><path class="jauge" d="${tour}" pathLength="100" stroke="${(VINS[e.couleur] || ["#BDB6A9"])[0]}" stroke-dasharray="${n} 100"/>${enFermentation(e) ? bullesEc(L, H, g.carre, n, (VINS[e.couleur] || ["#BDB6A9"])[0], c.id) : ""}` : ""}</svg><b>${esc(c.nom)}</b>${p ? `<strong>${nb(e.vol, 0)} HL</strong>${anCourt(e) ? `<em class="an">${anneesDe(e).length > 1 ? anCourt(e) : e.mill}</em>` : ""}${code ? `<span class="cd${code.length > 5 ? g.carre ? " l" : " l r" : ""}">${code}</span>` : e.nom ? nomCourt(e.nom, g.carre, g.carre ? Math.max(6, Math.floor((L - 26) / 7.6)) : petit ? 7 : 9).map(t => `<span class="nm">${esc(t)}</span>`).join("") : `<span>${esc(petit ? a.split(" ")[0].slice(0, 6) : a)}</span>${g.carre && b ? `<span>${esc(b)}</span>` : ""}`}` : `<span>vide</span>${c.cap ? `<span>${nb(c.cap, 0)} HL</span>` : ""}`}</button>`;
}
function planEc(l) {
  const P = SALLES[EC.lieu], cuves = cuvesEc(EC.lieu), placees = new Set(); let html = "";
  if (P) {
    const k = (TAILLE_EC.l - 556) / 1364, L = Math.round(P.L * k), H = Math.round(652 * (TAILLE_EC.h - 206) / 874), sx = (L - 12) / P.w, sy = (H - 12) / P.h, px = x => 6 + (x - P.x0) * sx, py = y => 6 + y * sy, piece = PLANS[P.plan];
    const dessins = piece.cuves.filter(([, x]) => x >= P.x0 && x < P.x0 + P.w).map(([nom, x, y, a, b]) => { const c = cuves.find(k => k.nom === nom); if (!c) return ""; placees.add(c.id); const q = placeCuve(c.id), [qx, qy] = q || [x, y]; return cuveEc(c, b ? { x: px(qx) + 3, y: py(qy), l: a * sx - 6, h: b * sy, carre: true } : { x: (!q && P.rang && P.rang[nom] * k || px(qx)) - P.R, y: py(qy) - P.R, l: P.R * 2, h: P.R * 2 }); }).join("");
    html = `<div class="ec-salle" style="width:${L}px;height:${H}px"><svg width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" aria-hidden="true"><path d="${P.murs.map(t => t.map(([x, y], i) => `${i ? "L" : "M"}${px(x)} ${py(y)}`).join("")).join("")}"/></svg>${P.mots.map(([t, x, y]) => `<span class="mot" style="left:${Math.round(px(x))}px;top:${Math.round(py(y) - 8)}px">${t}</span>`).join("")}${P.futs ? piece.futs.map(([x, y]) => `<i class="fut" style="left:${Math.round(px(x) - 13)}px;top:${Math.round(py(y + 6) - 23)}px"></i>`).join("") : ""}${dessins}</div>`;
  }
  const autres = cuves.filter(c => !placees.has(c.id)); if (autres.length) html += `<div class="ec-rang">${autres.map(c => cuveEc(c, { l: 130, h: P ? 112 : 190, carre: true })).join("")}</div>`;
  return html;
}
const listeEc = () => `<div class="ec-liste">${cuvesEc(EC.lieu).slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true })).map(c => { const e = ETAT.E[c.id], p = e.vol > 0; return `<button type="button" style="${styleVin(e)}" data-ec="cuve" data-v="${esc(c.id)}" class="${p ? "" : "v"} ${EC.sel === c.id ? "ici" : ""}" aria-pressed="${EC.sel === c.id}">${dessinCuve(c, e)}<b>${esc(c.nom)}</b><strong>${p ? hl(e.vol) : "vide"}</strong><span>${p ? esc(codeAn(e) || nomOuLot(e)) : c.cap ? hl(c.cap) : "plafond mobile"}</span></button>`; }).join("")}</div>`;

/* À droite : ce qui demande un coup d'œil, la fiche d'une cuve, ou la mesure */
function reposEc() {
  const E = ETAT.E, l = cuvesApp("S").filter(c => LIEUX_EC && E[c.id].vol > 0), ferm = l.filter(c => enFermentation(E[c.id])), ici = cuvesEc(EC.lieu), hier = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return Domaine.jourIso(d); })();
  const a = [...ferm.map(c => { const m = mesuresEc(E[c.id]).slice(-1)[0]; return !m || m.date < hier ? [c, `${c.nom} à mesurer`, m ? `Dernière mesure ${quandEc(m)}` : "Aucune mesure"] : null; }), ...l.map(c => { const m = manqueCuve(c, E[c.id]); return m ? [c, `${c.nom} à compléter`, `Il manque ${hl(m)}`] : null; })].filter(Boolean);
  return `<h2>À regarder</h2>${a.length ? `<div class="ec-al">${a.slice(0, 6).map(([c, t, d]) => boutonEc("aller", c.id, `<b>${esc(t)}</b><span>${esc(d)}</span>`)).join("")}${a.length > 6 ? `<p>et ${a.length - 6} autres</p>` : ""}</div>` : `<p class="ec-ok">Rien à signaler. Touchez une cuve pour voir sa fiche.</p>`}
  <div class="ec-nb"><p><b>${ici.filter(c => enFermentation(E[c.id])).length}</b>en fermentation ici</p><p><b>${ici.filter(c => !(E[c.id].vol > 0)).length}</b>vides ici</p></div>`;
}
function ficheEc(c) {
  const e = ETAT.E[c.id], p = e.vol > 0, mes = mesuresEc(e), m = mes.slice(-1)[0], mq = manqueCuve(c, e);
  return `<header><div><h2>Cuve ${esc(c.nom)}</h2><p>${p ? `${codeAn(e) ? `<b>${esc(codeAn(e))}</b>, ` : ""}${e.nom ? `<b>${esc(e.nom)}</b><br>` : ""}${esc(e.lot)}${anneesDe(e).length ? `<br><b>${esc(partsAns(e) || "Millésime " + e.mill)}</b>` : ""}` : "Vide"}${c.flexible ? ", plafond mobile" : ""}</p></div>${p ? boutonEc("histoire", "", "i", undefined, 'class="x ec-i" aria-label="Toute l’histoire du vin"') : ""}${boutonEc("fermer", "", "×", undefined, 'class="x" aria-label="Fermer"')}</header>
  <div class="ec-vol"><b>${p ? hl(e.vol) : c.cap ? hl(c.cap) : ""}</b><span>${p ? `${c.cap ? `sur ${hl(c.cap)}` : ""}` : "de place"}</span></div>${p && e.etat ? `<p class="ec-etat" style="${styleVin(e)}">${esc(e.etat)}</p>` : ""}${mq ? `<p class="ec-mq">Il manque ${hl(mq)} pour que la cuve soit pleine.</p>` : ""}
  ${m ? `<div class="ec-m"><p>${m.densite ? `<b>${nb(m.densite, 1)}</b> de densité` : ""}${num(m.temp) !== null ? `${m.densite ? ", " : ""}<b>${nb(m.temp, 1)} °C</b>` : ""}</p><p>Mesuré ${quandEc(m)}${m.qui ? ` par ${esc(m.qui)}` : ""}${venueDe(c, m)} ${boutonEc("corriger", m.id, "Modifier", undefined, 'class="ec-mod"')}</p>${mes.length > 1 ? courbe(mes, 440, mq ? 150 : e.nom ? 200 : 230) : ""}</div>` : p ? `<p class="ec-ok">Aucune mesure pour ce vin.</p>` : ""}
  ${p ? ajoutEc(e) : ""}
  <div class="ec-act">${p ? boutonEc("noter", "", "Noter une mesure", undefined, 'class="p"') + boutonEc("etats", "", avantCuvee(e.etat) ? "État et nom" : "État et cuvée") + boutonEc("saisir", "transfert", "Transférer") + boutonEc("saisir", "apport", "Ajouter un produit", undefined, 'class="large"') : boutonEc("saisir", "transfert", "Recevoir un transfert", undefined, 'class="p"')}${boutonEc("actions", "", "Liste des actions", undefined, 'class="large"')}</div>`;
}
/* Tout ce qui a été fait sur une cuve, avec un tri par type. Ce qui a été noté avant le logiciel suit le vin. */
const GENRES = { mesure: "Mesures", apport: "Apports", transfert: "Transferts", assemblage: "Assemblages", entree: "Entrées", sortie: "Sorties", etat: "États", avant: "Avant le logiciel" };
function actionsCuve(c) {
  const e = ETAT.E[c.id], ops = S.operations.filter(o => o.statut === "actif" && cuvesOp(o).includes(c.id)).sort(ordreOps).reverse();
  const suit = S.operations.filter(o => o.statut === "actif" && o.avant && (e.vol > 0 ? e.hist.includes(o.id) : o.cuve === c.id));
  return [...ops.map(o => ({ genre: o.type, titre: TYPES[o.type], quand: `${dateC(o.date)}${o.qui ? `, ${esc(o.qui)}` : ""}`, texte: resumeOp(o) })),
    ...suit.flatMap(o => o.avant).sort((a, b) => (b.date || "").localeCompare(a.date || "")).map(a => ({ genre: "avant", titre: "Avant le logiciel", quand: dateAvant(a), texte: texteAvant(a) }))];
}
function actionsEc(c) {
  const l = actionsCuve(c), la = Object.keys(GENRES).filter(g => l.some(x => x.genre === g)), f = la.includes(EC.filtre) ? EC.filtre : "", vu = l.filter(x => !f || x.genre === f);
  return `<header><div><h2>Actions, cuve ${esc(c.nom)}</h2><p>${ETAT.E[c.id].vol > 0 ? esc(nomVin(ETAT.E[c.id])) : "Vide"}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <div class="ec-tri" role="group" aria-label="Type d'action">${boutonEc("filtre", "", `Tout (${l.length})`, !f)}${la.map(g => boutonEc("filtre", g, GENRES[g], f === g)).join("")}</div>
  <div class="ec-liste-act">${vu.map(x => `<p><b>${esc(x.titre)}</b> <span>${x.quand}</span><br>${x.texte}</p>`).join("") || "<p>Rien de noté sur cette cuve.</p>"}</div>`;
}
/* Le dernier produit ajouté à ce vin dans cette cuve, avec de quoi le corriger */
function ajoutEc(e) {
  const o = S.operations.filter(x => corrigeable(x) && x.type === "apport" && e.ops.includes(x.id) && x.date >= e.depuis).sort(ordreOps).pop();
  return o ? `<div class="ec-m"><p>Ajouté ${quandEc(o)} : <b>${esc(o.produit)}</b> ${nb(o.dose)} ${esc((prodParNom(o.produit) || {}).unite || "")} ${boutonEc("corriger", o.id, "Modifier", undefined, 'class="ec-mod"')}</p></div>` : "";
}
const quiEc = titre => `<div class="ec-qui" role="group" aria-label="${titre}">${Domaine.quiCave().map(n => boutonEc("qui", n, esc(n), EC.qui === n)).join("")}</div>`;
const champEc = (k, nom, u) => `<button type="button" class="ec-ch ${EC.champ === k ? "ici" : ""}" data-ec="champ" data-v="${k}" aria-pressed="${EC.champ === k}"><span>${nom}</span><b>${esc(EC[k])}${EC[k] && u ? " " + u : ""}</b></button>`;
const paveEc = () => `<div class="ec-pave">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "x"].map(k => boutonEc("touche", k, k === "x" ? "⌫" : k, undefined, k === "x" ? 'aria-label="Effacer"' : k === "," ? 'aria-label="Virgule"' : "")).join("")}</div>`;
function apportEc(c) {
  const o = S.operations.find(x => x.id === EC.corrige), autres = o.cuves.filter(id => id !== c.id).map(nomCuve), prods = [...new Set([...S.produits.filter(p => p.actif).map(p => p.nom), o.produit])];
  return `<header><div><h2>Modifier l'ajout, cuve ${esc(c.nom)}</h2><p>${autres.length ? `Cet ajout concerne aussi ${esc(autres.join(", "))}.` : esc(nomVin(ETAT.E[c.id]))}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <label class="ec-nom"><span>Produit</span><select data-ec-produit>${opts(prods, EC.produit)}</select></label>
  <div class="ec-2">${champEc("dose", "Dose", esc((prodParNom(EC.produit) || {}).unite || ""))}</div>
  ${paveEc()}${quiEc("Qui corrige")}
  <p class="ec-err" role="alert">${esc(EC.err)}</p>${boutonEc("enregistrer", "", "Enregistrer la correction", undefined, 'class="p"')}${boutonEc("effacer", "", "Effacer cette saisie")}`;
}
document.addEventListener("change", ev => { if (ev.target.matches("[data-ec-produit]")) { EC.produit = ev.target.value; rendre(); } });
function mesureEc(c) {
  const corr = EC.corrige;
  return `<header><div><h2>${corr ? "Modifier la mesure" : "Mesure"}, cuve ${esc(c.nom)}</h2><p>${esc(nomVin(ETAT.E[c.id]))}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <div class="ec-2">${champEc("densite", "Densité")}${champEc("temp", "Température", "°C")}</div>
  ${paveEc()}${quiEc(corr ? "Qui corrige" : "Qui mesure")}
  <p class="ec-err" role="alert">${esc(EC.err)}</p>${boutonEc("enregistrer", "", corr ? "Enregistrer la correction" : "Enregistrer", undefined, 'class="p"')}${corr ? boutonEc("effacer", "", "Effacer cette saisie") : ""}`;
}
/* Changer l'état : l'état, puis la cuvée une fois la malolactique passée */
const opEtatEc = () => { const e = ETAT.E[EC.sel], cu = avantCuvee(EC.etat) ? "" : EC.cuvee; return { type: "etat", date: auj(), heure: heureAct(), qui: EC.qui, cuve: EC.sel, etat: EC.etat, ...(cu && cu !== (codeCuvee(e) || "non") ? { cuvee: cu } : {}), ...(EC.nom.trim() !== e.nom ? { nomVin: EC.nom.trim() } : {}) }; };
function etatEc(c) {
  const e = ETAT.E[c.id], cu = cuveesPour(e.appel || c.app, e.couleur), mq = EC.etat && EC.etat !== e.etat ? incompletesApres(opEtatEc())[0] : null, choisi = EC.cuvee || "non", nom = cu.find(x => x[3] === choisi);
  return `<header><div><h2>État, cuve ${esc(c.nom)}</h2><p>${esc(nomVin(e))}</p></div>${boutonEc("fiche", "", "×", undefined, 'class="x" aria-label="Revenir à la cuve"')}</header>
  <label class="ec-nom"><span>Nom du vin (facultatif)</span><input data-ec-nom maxlength="30" autocomplete="off" enterkeyhint="done" value="${esc(EC.nom)}" placeholder="${esc(e.lot)}"></label>
  <div class="ec-etats" role="group" aria-label="État">${liste("etat").map(x => boutonEc("etat", x, esc(x), EC.etat === x)).join("")}</div>
  ${avantCuvee(EC.etat) ? "" : `<div class="ec-cuv"><h3>Cuvée${nom ? ` : ${esc(nom[1])}` : ""}</h3><div role="group" aria-label="Cuvée">${cu.map(x => boutonEc("cuvee", x[3], x[3], choisi === x[3], `title="${esc(x[1])}"`)).join("")}${boutonEc("cuvee", "non", "Pas encore", choisi === "non")}</div></div>`}
  ${(m => m.length ? `<p class="ec-mq">${m.join("<br>")}</p>` : "")([EC.etat === "Prêt à la mise" && choisi === "non" ? "La cuvée n'est pas encore choisie." : "", mq ? `La cuve doit être pleine, il manque ${hl(mq.m)}.` : ""].filter(Boolean))}
  <div class="ec-qui" role="group" aria-label="Qui change l'état">${Domaine.quiCave().map(n => boutonEc("qui", n, esc(n), EC.qui === n)).join("")}</div>
  <p class="ec-err" role="alert">${esc(EC.err)}</p>${boutonEc("etatok", "", "Enregistrer", undefined, 'class="p"')}`;
}
taillerEc(); addEventListener("resize", taillerEc);
let minuteurEc = null;
function rendreEcran() {
  S.app = "S"; const c = EC.sel && cuveParId(EC.sel), avis = ui.flash.splice(0).slice(-1)[0], d = new Date();
  /* Les panneaux sont empilés : « À regarder », la fiche par-dessus, puis la mesure ou l'état. Fermer découvre celui du dessous. */
  const volets = [reposEc(), ...(c ? [ficheEc(c)] : []), ...(c && EC.mode === "mesure" ? [mesureEc(c)] : c && EC.mode === "apport" ? [apportEc(c)] : c && EC.mode === "etat" && ETAT.E[c.id].vol > 0 ? [etatEc(c)] : c && EC.mode === "actions" ? [actionsEc(c)] : [])], avant = avantEc();
  if (c && EC.mode === "histoire" && ETAT.E[c.id].vol > 0) { document.getElementById("app").innerHTML = `<div class="sc-fond"><div class="sc ec eh">${histoireEc(c)}</div></div>`; dessinerCarte(c); return; }
  document.getElementById("app").innerHTML = `<div class="sc-fond"><div class="sc ec${EC.edit ? " edit" : ""}"><header class="ec-tete"><h1>Cuverie de Sancerre</h1><span id="ec-h">${JOURS[d.getDay()]} ${dateC(auj())}, ${heure(heureAct())}</span><nav>${affichage() ? '<a href="./#ecran">Changer d\'écran</a>' : `<a href="${lien("cuverie")}">Quitter cet écran</a>`}</nav></header>
    <main>${EC.edit ? barreEdition() : `<nav aria-label="Emplacement">${Object.keys(LIEUX_EC).map(l => boutonEc("lieu", l, l, EC.lieu === l)).join("")}<div class="ec-vue" role="group" aria-label="Affichage">${boutonEc("vue", "liste", "Liste", EC.vue === "liste")}${boutonEc("vue", "plan", "Plan", EC.vue === "plan")}</div></nav>`}<div class="ec-scene" data-lieu="${esc(EC.lieu)}" data-vue="${EC.vue}">${EC.vue === "plan" ? planEc() : listeEc()}</div></main>
    <aside aria-live="polite" data-cuve="${c ? esc(c.id) : ""}">${volets.map((v, i) => `<div class="ec-f" ${i < volets.length - 1 ? "inert" : ""}>${v}</div>`).join("")}</aside>${avis ? `<p class="ec-avis ${avis.cat === "erreur" ? "non" : ""}" role="status">${avis.txt}</p>` : ""}</div></div>`;
  document.title = "Écran de la cuverie — Domaine, préversion"; const a = document.querySelector(".ec-avis"); if (a) setTimeout(() => { a.classList.add("sort"); setTimeout(() => a.remove(), 260); }, 4000);
  if (avant) glisserEc(avant);
}

/* ---------- Mouvements. L'écran est redessiné à chaque geste : on garde l'ancien panneau (ou l'ancien plan) le temps qu'il sorte. */
const COURBE = "cubic-bezier(.32, .72, 0, 1)", DUREE = 420, DUREE_REPOS = 750;
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const posX = n => { const t = getComputedStyle(n).transform; return t === "none" ? 0 : new DOMMatrix(t).m41; };
const bouger = (n, de, a, ms = DUREE) => n.animate(calme.matches ? { opacity: [de ? 0 : 1, a ? 0 : 1] } : { transform: [`translateX(${de})`, `translateX(${a || 0})`] }, { duration: calme.matches ? 200 : ms, easing: COURBE, fill: a ? "forwards" : "none" });
function avantEc() {
  const cote = document.querySelector(".ec > aside"), scene = document.querySelector(".ec-scene"); if (!cote || !scene) return null;
  const volet = cote.querySelector(".ec-f:not(.part):last-of-type") || cote.lastElementChild;
  return { volet, x: posX(volet), niveau: cote.querySelectorAll(".ec-f:not(.part)").length, cuve: cote.dataset.cuve, scene, lieu: scene.dataset.lieu, vue: scene.dataset.vue };
}
function sortir(n, parent, de, vers, ms, avantQui = null) { n.classList.add("part"); n.inert = true; n.setAttribute("aria-hidden", "true"); n.style.transform = ""; n.getAnimations().forEach(a => a.cancel()); parent.insertBefore(n, avantQui); if (vers === null) return n; bouger(n, de, vers, ms).onfinish = () => n.remove(); return n; }
function glisserEc(av) {
  const cote = document.querySelector(".ec > aside"), scene = document.querySelector(".ec-scene"), volets = cote.querySelectorAll(".ec-f"), haut = volets[volets.length - 1], ms = EC.repos ? DUREE_REPOS : EC.elan || DUREE; EC.repos = false; EC.elan = 0;
  if (volets.length < av.niveau && !(cote.dataset.cuve && cote.dataset.cuve !== av.cuve)) sortir(av.volet, cote, `${av.x}px`, "100%", ms);
  else if (volets.length > av.niveau) bouger(haut, "100%", 0, ms);
  else if (cote.dataset.cuve !== av.cuve) { const ancien = sortir(av.volet, cote, 0, null, ms, haut); bouger(haut, "100%", 0, ms).onfinish = () => ancien.remove(); }
  else if (av.x && volets.length > 1) bouger(haut, `${av.x}px`, 0, 260);
  if (cote.dataset.cuve && cote.dataset.cuve !== av.cuve) { const s = document.querySelector(".ec-c.ici svg, .ec-liste .ici svg"); if (s && !calme.matches) s.animate({ transform: ["scale(.9)", "scale(1)"] }, { duration: 260, easing: "cubic-bezier(.23, 1, .32, 1)" }); }
  /* Les emplacements se suivent dans l'ordre des boutons, la liste est à gauche du plan */
  const rang = Object.keys(LIEUX_EC), sens = Math.sign(rang.indexOf(EC.lieu) - rang.indexOf(av.lieu)) || (EC.vue === av.vue ? 0 : EC.vue === "plan" ? 1 : -1);
  if (sens) { sortir(av.scene, scene.parentNode, 0, `calc(${-sens * 100}% - ${sens * 40}px)`, ms); bouger(scene, `calc(${sens * 100}% + ${sens * 40}px)`, 0, ms); }
}
/* Une fiche se pousse vers la droite, au doigt ou à la souris, pour la refermer. Comme « × » : la mesure ramène à la fiche, la fiche au plan. */
let prise = null, pousse = false;
document.addEventListener("pointerdown", ev => {
  if (prise) return; pousse = false; const n = ev.target.closest(".ec-f:not(.part):not([inert])"); if (!n || ev.target.closest("input") || n === n.parentNode.firstElementChild || ev.button) return;
  prise = { n, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, base: 0, dx: 0, v: 0, x: ev.clientX, t: ev.timeStamp };
});
document.addEventListener("pointermove", ev => {
  const p = prise; if (!p || ev.pointerId !== p.id) return; if (!p.n.isConnected) { prise = null; return; }
  const ech = p.n.getBoundingClientRect().width / p.n.offsetWidth || 1;
  if (!pousse) {
    const dx = ev.clientX - p.x0, dy = ev.clientY - p.y0; if (Math.hypot(dx, dy) < 10) return; if (Math.abs(dy) > Math.abs(dx)) { prise = null; return; }
    pousse = true; p.base = posX(p.n); p.n.getAnimations().forEach(a => a.cancel()); p.x0 = ev.clientX; try { p.n.setPointerCapture(p.id); } catch (e) { /* doigt déjà levé */ }
  }
  const dt = ev.timeStamp - p.t; if (dt > 0) { p.v = .6 * (ev.clientX - p.x) / ech / dt + .4 * p.v; p.x = ev.clientX; p.t = ev.timeStamp; }
  const d = p.base + (ev.clientX - p.x0) / ech; p.dx = d > 0 ? d : d / 6; p.n.style.transform = `translateX(${p.dx}px)`;
});
const lacher = ev => {
  const p = prise; if (!p || ev.pointerId !== p.id) return; prise = null; if (!pousse || !p.n.isConnected) return;
  const l = p.n.offsetWidth, v = ev.timeStamp - p.t > 80 ? 0 : p.v;
  if (ev.type === "pointerup" && p.dx > 0 && (v > .5 || (p.dx > l * .35 && v > -.2))) { EC.err = ""; EC.elan = Math.round(Math.min(DUREE, Math.max(180, (l - p.dx) / Math.max(v, .8)))); if (p.n.parentNode.querySelectorAll(".ec-f:not(.part)").length > 2) EC.mode = "fiche"; else EC.sel = null; rendre(); }
  else { p.n.style.transform = ""; bouger(p.n, `${p.dx}px`, 0, 260); }
};
document.addEventListener("pointerup", lacher); document.addEventListener("pointercancel", lacher);
/* Le nom se garde à chaque lettre : l'écran peut être redessiné sans le perdre */
document.addEventListener("input", ev => { if (ev.target.matches("[data-ec-nom]")) EC.nom = ev.target.value; });
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.matches("[data-ec-nom]")) ev.target.blur(); });
/* Le clic qui suit un glissé ne doit rien déclencher */
document.addEventListener("click", ev => { if (pousse) { pousse = false; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
function reposer() { clearTimeout(minuteurEc); minuteurEc = setTimeout(() => {
  const { page } = route(); if (page === "ecran") { Object.assign(EC, { edit: null, sel: null, mode: "fiche", vue: "plan", lieu: "Cuverie", densite: "", temp: "", qui: "", err: "", repos: true }); rendre(); } else if (affichage()) { EC.sel = null; EC.qui = ""; location.hash = "#/ecran"; }
}, route().page === "ecran" ? REPOS : REPOS * 3); }
["pointerdown", "keydown", "input"].forEach(t => document.addEventListener(t, () => { if (document.body.classList.contains("ecran") || affichage()) reposer(); }));
setInterval(() => { const h = document.getElementById("ec-h"); if (h) h.textContent = `${JOURS[new Date().getDay()]} ${dateC(auj())}, ${heure(heureAct())}`; }, 10000);

document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-ec]"); if (!b || (EC.edit && b.dataset.ec !== "sortir")) return; const a = b.dataset.ec, v = b.dataset.v; EC.err = "";
  if (a === "lieu") Object.assign(EC, { lieu: v, sel: null }); else if (a === "vue") EC.vue = v;
  else if (a === "cuve") Object.assign(EC, { sel: v, mode: "fiche", densite: "", temp: "" });
  else if (a === "aller") Object.assign(EC, { sel: v, mode: "fiche", lieu: Object.keys(LIEUX_EC).find(k => LIEUX_EC[k] === cuveParId(v).loc) || EC.lieu });
  else if (a === "histoire") Object.assign(EC, { mode: "histoire", carte: false }); else if (a === "carte") EC.carte = true; else if (a === "graphique") EC.carte = false; else if (a === "fermer") EC.sel = null; else if (a === "fiche") EC.mode = "fiche";
  else if (a === "actions") Object.assign(EC, { mode: "actions", filtre: "" }); else if (a === "filtre") EC.filtre = v;
  else if (a === "noter") Object.assign(EC, { mode: "mesure", champ: "densite", densite: "", temp: "", corrige: null, neuf: {} });
  else if (a === "corriger") {
    const o = S.operations.find(x => x.id === +v), t = x => x === null || x === undefined ? "" : String(x).replace(".", ",");
    if (corrigeable(o)) Object.assign(EC, { corrige: o.id }, o.type === "mesure" ? { mode: "mesure", champ: "densite", densite: t(o.densite), temp: t(o.temp), neuf: { densite: true, temp: true } } : { mode: "apport", champ: "dose", dose: t(o.dose), produit: o.produit, neuf: { dose: true } });
  }
  else if (a === "effacer") {
    const o = S.operations.find(x => x.id === EC.corrige);
    EC.err = !corrigeable(o) ? "Cette saisie n'est plus modifiable." : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && confirm("Effacer cette saisie ? Elle restera au journal, barrée.") && effacerOp(o, EC.qui)) Object.assign(EC, { mode: "fiche", corrige: null });
  }
  else if (a === "etats") { const e = ETAT.E[EC.sel]; Object.assign(EC, { mode: "etat", etat: e.etat, cuvee: codeCuvee(e) || "non", nom: e.nom }); }
  else if (a === "etat") EC.etat = v; else if (a === "cuvee") EC.cuvee = v;
  else if (a === "champ") EC.champ = v; else if (a === "qui") EC.qui = v;
  else if (a === "touche") { const t = (EC.neuf || {})[EC.champ] && v !== "x" ? "" : EC[EC.champ]; if (EC.neuf) EC.neuf[EC.champ] = false; EC[EC.champ] = v === "x" ? t.slice(0, -1) : v === "," && (!t || t.includes(",")) ? t : (t + v).slice(0, 6); }
  else if (a === "etatok") {
    const e = ETAT.E[EC.sel], o = opEtatEc(); EC.err = o.etat === e.etat && !o.cuvee && o.nomVin === undefined ? "Changez l'état, la cuvée ou le nom." : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && enregistrerOp(o)) { ui.flash = [{ txt: `Cuve ${esc(cuveParId(EC.sel).nom)} : ${esc(o.etat)}${o.cuvee && o.cuvee !== "non" ? `, ${o.cuvee}` : ""}${o.nomVin ? `, « ${esc(o.nomVin)} »` : ""}.`, cat: "ok" }]; EC.mode = "fiche"; }
  }
  else if (a === "saisir") { EC.retour = route().page === "tag" ? location.hash : true; aller("saisie", v === "transfert" && !(ETAT.E[EC.sel].vol > 0) ? { type: v, vers: EC.sel } : { type: v, cuve: EC.sel }); return; }
  else if (a === "enregistrer" && EC.mode === "apport") {
    const o = S.operations.find(x => x.id === EC.corrige), dose = num(EC.dose);
    EC.err = !corrigeable(o) ? "Cette saisie n'est plus modifiable." : !(dose > 0) ? "Tapez la dose." : dose === o.dose && EC.produit === o.produit ? "Rien n'a changé." : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && corrigerOp(o, { dose, produit: EC.produit }, EC.qui)) Object.assign(EC, { mode: "fiche", corrige: null });
  }
  else if (a === "enregistrer") {
    const densite = num(EC.densite), temp = num(EC.temp);
    EC.err = densite === null && temp === null ? "Tapez la densité ou la température." : densite !== null && (densite < 980 || densite > 1150) ? `Densité ${nb(densite)} : elle doit être entre 980 et 1150.` : temp !== null && temp > 45 ? `Température ${nb(temp)} °C : vérifiez le chiffre.` : !EC.qui ? "Touchez votre nom." : "";
    if (!EC.err && EC.corrige) {
      const o = S.operations.find(x => x.id === EC.corrige);
      EC.err = !corrigeable(o) ? "Cette saisie n'est plus modifiable." : densite === o.densite && temp === o.temp ? "Rien n'a changé." : "";
      if (!EC.err && corrigerOp(o, { densite, temp }, EC.qui)) Object.assign(EC, { mode: "fiche", corrige: null, densite: "", temp: "" });
    }
    else if (!EC.err && enregistrerOp({ type: "mesure", date: auj(), heure: heureAct(), qui: EC.qui, cuve: EC.sel, densite, temp, tchap: null, remontage: null, mode: null })) { ui.flash = [{ txt: `Mesure de la cuve ${esc(cuveParId(EC.sel).nom)} enregistrée.`, cat: "ok" }]; Object.assign(EC, { mode: "fiche", densite: "", temp: "" }); }
  }
  rendre();
});
