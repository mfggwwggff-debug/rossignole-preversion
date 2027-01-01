/* La fiche « i » de l'écran de la cuverie : d'où vient le vin (parcelles, cuves, proportions), sa courbe et tout ce qui lui est arrivé.
   Tout se lit dans l'état recalculé : e.parts (les cuves qui ont versé dans celle-ci) et e.hist (les opérations subies par ce vin). */
const pcEh = x => x > 0 && x < .01 ? "< 1 %" : `${nb(x * 100, 0)} %`;
const jourEh = d => dateC(d).replace(/ \d{4}$/, "");
/* La date de la vendange quand elle est venue de Vigne, sinon celle de l'entrée en cuve */
function vendangesEh(ops) {
  const d = {};
  ops.filter(o => o.type === "entree").forEach(o => {
    const a = o.apport && (Domaine.d.apports || []).find(x => x.id === o.apport), nom = o.origine || o.lot || "?";
    (d[nom] = d[nom] || new Set()).add(a ? `Vendange du ${jourEh(a.date)}` : `Entrée du ${jourEh(o.date)}`);
  });
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, [...v].slice(0, 2).join(", ")]));
}
/* Parcelles à gauche, cuves qui ont versé au milieu, la cuve à droite */
function schemaEh(c, e, dates) {
  const total = e.parts.reduce((a, p) => a + p.vol, 0) || 1, teinte = (VINS[e.couleur] || ["#BDB6A9", "#9C9587"])[1];
  let sources = e.parts.filter(p => p.de && p.de !== c.id && p.vol > .005).sort((a, b) => b.vol - a.vol);
  const reste = {}; e.parts.filter(p => !p.de || p.de === c.id).forEach(p => Object.entries(p.compo).forEach(([o, x]) => { reste[o] = (reste[o] || 0) + x; }));
  if (sources.length > 6) { const autres = sources.splice(5), compo = {}; autres.forEach(p => Object.entries(p.compo).forEach(([o, x]) => { compo[o] = (compo[o] || 0) + x; })); sources.push({ de: "", n: autres.length, vol: autres.reduce((a, p) => a + p.vol, 0), compo, avant: [] }); }
  const direct = sources.length && Object.values(reste).some(x => x > .005);
  if (direct) sources.push({ direct: 1, vol: Object.values(reste).reduce((a, x) => a + x, 0), compo: { ...reste }, avant: [] });
  if (direct) Object.keys(reste).forEach(o => delete reste[o]);
  const poids = {}; [...sources.map(p => p.compo), reste].forEach(m => Object.entries(m).forEach(([o, x]) => { if (x > .005) poids[o] = (poids[o] || 0) + x; }));
  let parcelles = Object.keys(poids).sort((a, b) => poids[b] - poids[a]); const cachees = parcelles.length > 7 ? parcelles.splice(6) : [];
  const nomP = o => cachees.includes(o) ? "autres" : o; if (cachees.length) parcelles.push("autres");
  const L = 1150, n = Math.max(parcelles.length, sources.length, 1), H = Math.min(470, Math.max(200, n * 82)), hb = Math.min(82, H / n - 8);
  const place = (l, k) => H / l * (k + .5), XP = sources.length ? 0 : 160, LP = 330, XS = 455, LS = 280, XM = 875, LM = 270;
  const yP = o => place(parcelles.length, parcelles.indexOf(o)), yM = (k, l) => H / 2 + (l > 1 ? (k / (l - 1) - .5) * Math.min(150, H * .5) : 0);
  const lien = (x1, y1, x2, y2, part) => `<path d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" fill="none" stroke="${teinte}" stroke-opacity=".7" stroke-width="${(3 + part * 18).toFixed(1)}"/>`;
  const boite = (x, y, l, h, titre, sous, cls = "") => `<div class="eh-b ${cls}" style="left:${x}px;top:${y - h / 2}px;width:${l}px;height:${h}px;box-sizing:border-box"><b>${titre}</b>${h >= 54 && sous ? `<span>${sous}</span>` : ""}</div>`;
  const pct = (x, y, t) => `<span class="eh-pc" style="left:${x}px;top:${y}px">${t}</span>`;
  const directs = {}; Object.entries(reste).forEach(([o, x]) => { if (x > .005) directs[nomP(o)] = (directs[nomP(o)] || 0) + x; });
  const nbEntrees = sources.length + Object.keys(directs).length;
  let traits = "", pastilles = "", k = 0;
  sources.forEach((s, i) => {
    const ys = place(sources.length, i), dedans = {}; Object.entries(s.compo).forEach(([o, x]) => { if (x > .005) dedans[nomP(o)] = (dedans[nomP(o)] || 0) + x; });
    const t = Object.values(dedans).reduce((a, x) => a + x, 0) || 1, ym = yM(k++, nbEntrees);
    Object.entries(dedans).forEach(([o, x]) => { traits += lien(XP + LP, yP(o), XS, ys, x / t * s.vol / total); if (Object.keys(dedans).length > 1) pastilles += pct(XP + LP + 66, yP(o) + (ys - yP(o)) * .22, pcEh(x / t)); });
    traits += lien(XS + LS, ys, XM, ym, s.vol / total); pastilles += pct((XS + LS + XM) / 2, (ys + ym) / 2, pcEh(s.vol / total));
  });
  Object.entries(directs).forEach(([o, x]) => { const ym = yM(k++, nbEntrees), x1 = XP + LP; traits += lien(x1, yP(o), XM, ym, x / total); pastilles += pct((x1 + XM) / 2 + (sources.length ? 90 : 0), (yP(o) + ym) / 2, pcEh(x / total)); });
  const ailleurs = id => { const k = cuveParId(id); return k && k.app !== c.app ? ` (${APP[k.app]})` : ""; };
  const sousS = s => s.de ? `${hl(r2(s.vol))} ici${s.avant.length ? ` · avant : ${esc(s.avant.slice(-3).map(nomCuve).join(", "))}` : ""}` : `${hl(r2(s.vol))} ici`;
  return `<div class="eh-schema" style="width:${L}px;height:${H}px"><svg width="${L}" height="${H}" aria-hidden="true">${traits}</svg>
    ${parcelles.map(o => boite(XP, yP(o), LP, hb, o === "autres" ? `${cachees.length} autres origines` : esc(o), o === "autres" ? "" : esc(dates[o] || ""))).join("")}
    ${sources.map((s, i) => boite(XS, place(sources.length, i), LS, hb, s.de ? `${cuveParId(s.de) && cuveParId(s.de).genre ? "" : "Cuve "}${esc(nomCuve(s.de))}${ailleurs(s.de)}` : s.direct ? "Entré directement" : `${s.n} autres cuves`, sousS(s), s.direct ? "direct" : "")).join("")}
    ${boite(XM, H / 2, LM, Math.min(170, H), `Cuve ${esc(c.nom)}`, `${hl(e.vol)}${c.cap ? ` sur ${nb(c.cap)}` : ""}${e.etat ? `<br>${esc(e.etat)}` : ""}`, "moi")}${pastilles}</div>`;
}
/* Boutons de tri de l'historique des actions (demande du 01/01/2027) : seuls les types présents sont proposés */
const GENRES_EH = { mesure: "Mesures", apport: "Apports", transfert: "Transferts", assemblage: "Assemblages", entree: "Entrées", sortie: "Sorties", etat: "États", avant: "Avant le logiciel" };
function histoireEc(c) {
  const e = ETAT.E[c.id], ids = new Set(e.hist), ops = S.operations.filter(o => ids.has(o.id) && o.statut === "actif").sort(ordreOps), dates = vendangesEh(ops);
  const compo = Object.entries(e.compo).filter(([, v]) => v > .005).sort((a, b) => b[1] - a[1]), tot = compo.reduce((a, [, v]) => a + v, 0) || 1;
  const ligne = o => `<div class="eh-op ${o.type === "entree" && o.apport ? "vendange" : o.type}"><span>${jourEh(o.date)}</span><div><b>${o.type === "entree" && o.apport ? "Vendange" : TYPES[o.type]}</b><p>${resumeOp(o)}</p><small>${[o.qui && esc(o.qui), o.note && esc(o.note)].filter(Boolean).join(" · ")}</small></div></div>`;
  const avant = ops.flatMap(o => o.avant || []).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const genres = Object.keys(GENRES_EH).filter(g => g === "avant" ? avant.length : ops.some(o => o.type === g)), filtre = genres.includes(EC.filtre) ? EC.filtre : "";
  return `<header class="ec-tete"><h1>Cuve ${esc(c.nom)}, l'histoire du vin</h1><span>${esc([nomVin(e), partsAns(e) || (codeAn(e) ? "" : e.mill)].filter(Boolean).join(" · "))}</span>${boutonEc("fiche", "", "Fermer ×")}</header>
  <div class="eh-corps" style="${styleVin(e)};--vin:${(VINS[e.couleur] || ["#BDB6A9"])[0]}"><section class="eh-g"><h3>Historique du vin</h3>${schemaEh(c, e, dates)}
    <div class="eh-titre"><h3>Au total, par parcelle</h3><div role="group" aria-label="Affichage">${boutonEc("graphique", "", ICONE_BARRE, !EC.carte, 'aria-label="Graphique" title="Graphique"')}${boutonEc("carte", "", ICONE_CARTE, !!EC.carte, 'aria-label="Carte" title="Carte"')}</div></div>
    ${EC.carte ? `<div id="eh-carte"></div><p class="eh-hors" id="eh-hors" hidden></p>` : `<div class="eh-barre">${compo.map(([, v], i) => `<i style="width:${v / tot * 100}%;opacity:${1 - (i % 4) * .2}"></i>`).join("")}</div>`}
    <div class="eh-leg">${compo.slice(0, 10).map(([o, v]) => `<p><b>${pcEh(v / tot)}</b>${esc(o)} <span>${hl(r2(v))}</span></p>`).join("")}${compo.length > 10 ? `<p><span>${compo.length - 10} autres origines</span></p>` : ""}</div></section>
  <aside class="eh-d"><h3>Densité et température</h3><div class="eh-courbe">${courbe(mesuresEc(e), 440, 190)}</div>
    <h3>Historique des actions</h3><div class="ec-tri" role="group" aria-label="Type d'action">${boutonEc("filtre", "", "Tout", !filtre)}${genres.map(g => boutonEc("filtre", g, GENRES_EH[g], filtre === g)).join("")}</div>
    <div class="eh-liste">${ops.slice().reverse().filter(o => !filtre || o.type === filtre).map(ligne).join("")}${!filtre || filtre === "avant" ? avant.map(a => `<div class="eh-op avant"><span>${dateAvant(a)}</span><div><b>Avant le logiciel</b><p>${texteAvant(a)}</p></div></div>`).join("") : ""}${ops.length || avant.length ? "" : "<p>Rien de noté.</p>"}</div></aside></div>`;
}

/* ---------- La carte des parcelles d'où vient le vin. Les contours sont ceux de Vigne ; la photo aérienne (IGN) demande internet,
   sans elle les contours restent affichés sur fond uni. */
const ICONE_BARRE = '<svg width="30" height="30" viewBox="0 0 22 22" aria-hidden="true"><path d="M2 8h18v6H2z M9 8v6 M15 8v6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const ICONE_CARTE = '<svg width="30" height="30" viewBox="0 0 22 22" aria-hidden="true"><path d="M2 5l6-2 6 2 6-2v14l-6 2-6-2-6 2z M8 3v14 M14 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function donneesVigne() {
  try { return (typeof CF !== "undefined" && CF.lire ? CF.lire("vigne") : JSON.parse(localStorage.getItem("cf-vigne-v1")) || DONNEES_VIGNE) || {}; } catch (e) { return typeof DONNEES_VIGNE !== "undefined" ? DONNEES_VIGNE : {}; }
}
const memeNom = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
let carteEh = null;
function dessinerCarte(c) {
  if (carteEh) { carteEh.remove(); carteEh = null; }
  const el = document.getElementById("eh-carte"); if (!el) return;
  if (typeof L === "undefined") { el.textContent = "La carte n'a pas pu se charger."; return; }
  const v = donneesVigne(), parcelles = v.parcelles || [], e = ETAT.E[c.id], compo = Object.entries(e.compo).filter(([, x]) => x > .005), tot = compo.reduce((a, [, x]) => a + x, 0) || 1;
  const contour = p => (v.contours && p.id in v.contours ? v.contours[p.id] : typeof CONTOURS !== "undefined" ? CONTOURS[p.id] : null) || null;
  const point = p => { const g = String(p.gps || "").split(",").map(Number); return g.length === 2 && g.every(Number.isFinite) && g[0] ? g : null; };
  const map = carteEh = L.map(el, { zoomSnap: .5, maxZoom: 19, zoomControl: false }).setView([47.352, 2.806], 13); L.control.zoom({ zoomInTitle: "Rapprocher", zoomOutTitle: "Éloigner" }).addTo(map); map.attributionControl.setPrefix(false);
  L.tileLayer("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg", { maxNativeZoom: 19, maxZoom: 19, attribution: "© IGN" }).addTo(map);
  const cadre = L.latLngBounds([]), hors = [], vues = new Set();
  compo.sort((a, b) => b[1] - a[1]).forEach(([nom, x]) => {
    const noms = nom.split(" + "), trouvees = parcelles.filter(p => noms.some(n => memeNom(p.nom) === memeNom(n))), texte = `${esc(nom)} · ${pcEh(x / tot)}`; let posee = false;
    trouvees.forEach(p => {
      vues.add(p.id); const parts = contour(p), pt = point(p), style = { color: "#FFCB3D", weight: 4, fillColor: "#FFCB3D", fillOpacity: .4 };
      const forme = parts && parts.length ? L.featureGroup(parts.map(([, r]) => L.polygon(r, style))) : pt ? L.featureGroup([L.circleMarker(pt, { ...style, radius: 11 })]) : null;
      if (!forme) return; forme.addTo(map); cadre.extend(forme.getBounds());
      if (!posee) L.tooltip({ permanent: true, direction: "top", className: "eh-etiq" }).setLatLng(forme.getBounds().getCenter()).setContent(texte).addTo(map);
      posee = true;
    });
    if (!posee) hors.push(texte);
  });
  /* Les autres parcelles du domaine, en pointillés, pour se repérer même sans la photo */
  parcelles.filter(p => !vues.has(p.id) && p.actif !== 0).forEach(p => (contour(p) || []).forEach(([, r]) => L.polygon(r, { color: "#8F887C", weight: 1.5, dashArray: "4 4", fill: false, interactive: false }).addTo(map)));
  if (cadre.isValid()) map.fitBounds(cadre.pad(.35), { maxZoom: 17, animate: false });
  const z = document.getElementById("eh-hors"); if (z && hors.length) { z.hidden = false; z.innerHTML = `Pas sur la carte : ${hors.join(", ")}.`; }
}
