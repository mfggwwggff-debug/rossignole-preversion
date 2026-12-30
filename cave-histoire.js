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
  const poids = {}; [...sources.map(p => p.compo), reste].forEach(m => Object.entries(m).forEach(([o, x]) => { if (x > .005) poids[o] = (poids[o] || 0) + x; }));
  let parcelles = Object.keys(poids).sort((a, b) => poids[b] - poids[a]); const cachees = parcelles.length > 7 ? parcelles.splice(6) : [];
  const nomP = o => cachees.includes(o) ? "autres" : o; if (cachees.length) parcelles.push("autres");
  const L = 1150, n = Math.max(parcelles.length, sources.length, 1), H = Math.min(470, Math.max(200, n * 82)), hb = Math.min(82, H / n - 8);
  const place = (l, k) => H / l * (k + .5), XP = sources.length ? 0 : 160, LP = 290, XS = 430, LS = 290, XM = 870, LM = 280;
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
  const sousS = s => s.de ? `${hl(r2(s.vol))} ici${s.avant.length ? ` · avant : ${esc(s.avant.slice(-3).map(nomCuve).join(", "))}` : ""}` : `${hl(r2(s.vol))} ici`;
  return `<div class="eh-schema" style="width:${L}px;height:${H}px"><svg width="${L}" height="${H}" aria-hidden="true">${traits}</svg>
    ${parcelles.map(o => boite(XP, yP(o), LP, hb, o === "autres" ? `${cachees.length} autres origines` : esc(o), o === "autres" ? "" : esc(dates[o] || ""))).join("")}
    ${sources.map((s, i) => boite(XS, place(sources.length, i), LS, hb, s.de ? `${cuveParId(s.de) && cuveParId(s.de).genre ? "" : "Cuve "}${esc(nomCuve(s.de))}` : `${s.n} autres cuves`, sousS(s))).join("")}
    ${boite(XM, H / 2, LM, Math.min(170, H), `Cuve ${esc(c.nom)}`, `${hl(e.vol)}${c.cap ? ` sur ${nb(c.cap)}` : ""}${e.etat ? `<br>${esc(e.etat)}` : ""}`, "moi")}${pastilles}</div>`;
}
function histoireEc(c) {
  const e = ETAT.E[c.id], ids = new Set(e.hist), ops = S.operations.filter(o => ids.has(o.id) && o.statut === "actif").sort(ordreOps), dates = vendangesEh(ops);
  const compo = Object.entries(e.compo).filter(([, v]) => v > .005).sort((a, b) => b[1] - a[1]), tot = compo.reduce((a, [, v]) => a + v, 0) || 1;
  const ligne = o => `<div class="eh-op ${o.type === "entree" && o.apport ? "vendange" : o.type}"><span>${jourEh(o.date)}</span><div><b>${o.type === "entree" && o.apport ? "Vendange" : TYPES[o.type]}</b><p>${resumeOp(o)}</p><small>${[o.qui && esc(o.qui), o.note && esc(o.note)].filter(Boolean).join(" · ")}</small></div></div>`;
  return `<header class="ec-tete"><h1>Cuve ${esc(c.nom)}, l'histoire du vin</h1><span>${esc(nomVin(e))}</span>${boutonEc("fiche", "", "Fermer ×")}</header>
  <div class="eh-corps" style="${styleVin(e)};--vin:${(VINS[e.couleur] || ["#BDB6A9"])[0]}"><section class="eh-g"><h3>Historique du vin</h3>${schemaEh(c, e, dates)}
    <h3>Au total, par parcelle</h3><div class="eh-barre">${compo.map(([, v], i) => `<i style="width:${v / tot * 100}%;opacity:${1 - (i % 4) * .2}"></i>`).join("")}</div>
    <div class="eh-leg">${compo.slice(0, 10).map(([o, v]) => `<p><b>${pcEh(v / tot)}</b>${esc(o)} <span>${hl(r2(v))}</span></p>`).join("")}${compo.length > 10 ? `<p><span>${compo.length - 10} autres origines</span></p>` : ""}</div></section>
  <aside class="eh-d"><h3>Densité et température</h3><div class="eh-courbe">${courbe(mesuresEc(e), 440, 190)}</div>
    <h3>Historique des actions</h3><div class="eh-liste">${ops.slice().reverse().map(ligne).join("") || "<p>Rien de noté.</p>"}</div></aside></div>`;
}
