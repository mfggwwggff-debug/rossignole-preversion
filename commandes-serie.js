/* Tablette : on choisit les commandes en attente, elles forment une série avec le total des bouteilles à sortir. */
"use strict";
const FINIES = ["prete", "enlevement", "expediee"];
function commencerSerie(S, ids, t) {
  const enc = S.serie.filter(id => { const o = S.orders.find(x => x.id === id); return o && o.statut === "encours"; });
  const base = enc.length ? S.serie : S.orders.filter(o => o.statut === "encours").map(o => o.id);
  const neuves = ids.filter(id => { const o = S.orders.find(x => x.id === id); return o && ["etiquetage", "encours"].includes(o.statut); });
  S.serie = [...new Set([...base, ...neuves])];
  neuves.forEach(id => { const o = S.orders.find(x => x.id === id); if (o.statut === "etiquetage") { o.statut = "encours"; o.hist.push({ t, txt: "Préparation commencée" }); S.log.push({ t, txt: `Commande ${o.num} · préparation commencée` }); } });
}
/* La série garde ses commandes finies tant que tout n'est pas terminé : les totaux ne bougent pas en route */
function maSerie() { const enc = S.orders.filter(o => o.statut === "encours"); if (!enc.length) return []; return S.orders.filter(o => o.statut === "encours" || (S.serie.includes(o.id) && FINIES.includes(o.statut))); }
const enAttente = () => S.orders.filter(o => o.statut === "etiquetage").sort((a, b) => a.souhaitee < b.souhaitee ? -1 : 1);
function besoins(l) {
  const v = new Map(); l.forEach(o => o.lignes.forEach(x => { const n = alloc(x); if (!n) return; if (!v.has(x.cuvee)) v.set(x.cuvee, { id: x.cuvee, tot: 0, fait: 0, ct: 0, cf: 0, habs: new Map() }); const c = v.get(x.cuvee); if (!c.habs.has(x.hab)) c.habs.set(x.hab, { id: x.hab, tot: 0, fait: 0, ct: 0, cf: 0, cmd: [] }); const h = c.habs.get(x.hab), f = x.et ? n : 0; c.tot += n; c.fait += f; h.tot += n; h.fait += f; const q = nbCartons(x), z = Math.min(q, x.faits || 0); c.ct += q; c.cf += z; h.ct += q; h.cf += z; h.cmd.push([o, n]); }));
  return [...v.values()].sort((a, b) => S.cuvees.findIndex(c => c.id === a.id) - S.cuvees.findIndex(c => c.id === b.id));
}
function tableauBesoins(l) {
  const b = besoins(l), tot = b.reduce((a, c) => a + c.tot, 0), fait = b.reduce((a, c) => a + c.fait, 0); const cartons = {}; l.forEach(o => { [...new Set(o.lignes.map(x => +x.carton))].forEach(q => { const k = o.lignes.filter(x => +x.carton === q); cartons[q] = (cartons[q] || 0) + (o.mix ? k.reduce((a, x) => a + Math.floor(alloc(x) / q), 0) + melanges(o).filter(m => m.q === q).length : k.reduce((a, x) => a + nbCartons(x), 0)); }); });
  const etiq = x => x.tot - x.fait ? `<b>${x.tot - x.fait}</b> à poser` : `<span class="cf-statut cf-statut-ok">Posées</span>`, carts = x => x.cf >= x.ct ? `<span class="cf-statut cf-statut-ok">Faits</span>` : `<b>${x.cf}</b> sur ${x.ct}`;
  return `<div class="besoins"><table><thead><tr><th>Vin et habillage</th><th>Pour</th><th class="n">Bouteilles</th><th class="n">1. Étiquettes</th><th class="n">2. Cartons</th></tr></thead>${b.map(c => `<tbody><tr class="vin"><td colspan="2">${btl(c.id)}${cuvLib(c.id)}</td><td class="n"><b>${c.tot}</b></td><td class="n et">${etiq(c)}</td><td class="n ca">${carts(c)}</td></tr>${[...c.habs.values()].map(h => { const x = hab(h.id); return `<tr class="hb"><td>${esc(x.nom)}<small>${esc([x.etq && "étiquette " + x.etq, x.contre && "contre-étiquette " + x.contre].filter(Boolean).join(", "))}</small></td><td>${h.cmd.map(([o, n]) => `${esc(cli(o.client).nom)}${h.cmd.length > 1 ? ` (${n})` : ""}`).join("<br>")}</td><td class="n">${h.tot}</td><td class="n et">${etiq(h)}</td><td class="n ca">${carts(h)}</td></tr>`; }).join("")}</tbody>`).join("")}<tfoot><tr><td colspan="2">Total</td><td class="n">${tot}</td><td class="n et">${tot - fait ? `${tot - fait} à poser` : ""}</td><td class="n ca">${b.reduce((a, c) => a + c.cf, 0)} sur ${b.reduce((a, c) => a + c.ct, 0)}</td></tr></tfoot></table><p class="cartons">Cartons à prévoir : ${Object.entries(cartons).map(([q, n]) => `<b>${n}</b> de ${q}`).join(", ")}</p>${impressionsSerie(l)}</div>`;
}
function vSerie() {
  const sel = enAttente().filter(o => ui.sel.has(o.id)), l = maSerie();
  if (sel.length) return `<div class="cf-barre"><h1>${sel.length} commande${sel.length > 1 ? "s" : ""} choisie${sel.length > 1 ? "s" : ""}</h1><div class="cf-actions"><button class="btn grand" data-act="selvide">Annuler</button><button class="btn p grand" data-act="serie">${l.length ? "Ajouter à ma préparation" : "Commencer la préparation"}</button></div></div>${tableauBesoins(sel)}`;
  if (!l.length) return `<div class="empty" style="font-size:18px">${enAttente().length ? "Cochez les commandes à préparer : le total des bouteilles à sortir s'affiche ici." : "Aucune commande à préparer pour le moment."}</div>`;
  return `<div class="cf-barre"><h1>Ma préparation</h1><span class="muted" style="font-size:16px">${l.length} commande${l.length > 1 ? "s" : ""}, ${l.filter(o => o.statut !== "encours").length} prête(s)</span></div>${tableauBesoins(l)}`;
}
function vTab() {
  ui.sel = ui.sel || new Set(); const l = maSerie(), att = enAttente(); [...ui.sel].forEach(id => { if (!att.some(o => o.id === id)) ui.sel.delete(id); });
  const dans = new Set(l.map(o => o.id)); const ready = S.orders.filter(o => o.statut === "prete" && !dans.has(o.id)).slice(-4); const o = ui.tabOrder && !ui.sel.size ? ord(ui.tabOrder) : null; const vue = o && ["etiquetage", "encours", "prete"].includes(o.statut) ? o : null;
  const corps = x => `<div class="l1"><span class="cl">${esc(cli(x.client).nom)}</span><span class="sp"></span>${x.statut === "etiquetage" && !x.pb ? "" : stat(x)}</div><div class="l2">Réf. ${x.num} · ${totBt(x)} bouteilles · pour le ${fmtD(x.souhaitee)}${x.souhaitee <= TODAY() && x.statut !== "prete" ? ` · <b class="urgent">urgent</b>` : ""}</div>${x.statut === "encours" ? `<div class="cf-progression" style="margin-top:10px"><span style="width:${progress(x) * 100}%"></span></div>` : ""}`;
  const item = x => `<button class="tcmd ${flashIds.has(x.id) ? "flash" : ""}" data-act="torder" data-id="${x.id}" ${vue && vue.id === x.id ? 'aria-selected="true"' : ""}>${corps(x)}</button>`;
  const choix = x => `<div class="tchoix ${flashIds.has(x.id) ? "flash" : ""}"><label><input type="checkbox" data-sel="${x.id}" ${ui.sel.has(x.id) ? "checked" : ""} aria-label="Choisir la commande ${x.num}"></label><button class="tcmd" data-act="torder" data-id="${x.id}" ${vue && vue.id === x.id ? 'aria-selected="true"' : ""}>${corps(x)}</button></div>`;
  return `<div class="tab">${TABLETTE ? "" : `<button class="m-bureau" data-act="view" data-v="pc">‹ Commandes</button>`}<aside class="tliste"><div class="tete"><img src="img/logo.png" alt="Cherrier Frères"><div class="meta">Poste d'étiquetage</div></div>
      ${l.length ? `<h3>Ma préparation · ${l.length}</h3><button class="tcmd tot" data-act="tserie" ${!vue && !ui.sel.size ? 'aria-selected="true"' : ""}><span class="cl">Bouteilles à préparer</span></button>${l.map(item).join("")}` : ""}
      <h3 class="hatt"><span>En attente · ${att.length}</span>${att.length > 1 ? `<button class="btn s" data-act="seltout">${ui.sel.size === att.length ? "Tout décocher" : "Tout cocher"}</button>` : ""}</h3>${att.map(choix).join("") || `<div class="empty" style="padding:16px 20px">Les commandes confirmées au bureau arrivent ici.</div>`}
      ${ready.length ? `<h3>Prêtes</h3>${ready.map(item).join("")}` : ""}</aside><div class="tdet">${vue ? tabDetail(vue) : vSerie()}</div></div>`;
}
document.addEventListener("change", e => { const id = e.target.dataset.sel; if (!id) return; if (e.target.checked) ui.sel.add(id); else ui.sel.delete(id); ui.tabOrder = null; render(true); });
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "tserie") { ui.tabOrder = null; ui.sel.clear(); render(true); } else if (a === "selvide") { ui.sel.clear(); render(true); } else if (a === "seltout") { const l = enAttente(); if (ui.sel.size === l.length) ui.sel.clear(); else l.forEach(o => ui.sel.add(o.id)); ui.tabOrder = null; render(true); }
  else if (a === "serie") { const ids = [...ui.sel]; ui.sel.clear(); ui.tabOrder = null; emit("serie", { ids }); toast("Préparation commencée"); } });
