/* Commandes : impressions carton. Ce que la machine imprime sur chaque carton, selon le vin, la taille du carton et le client.
   Une ligne de commande prend toute seule l'impression qui correspond ; on peut en choisir une autre, ou aucune. */
"use strict";
const impId = id => S.imps.find(x => x.id === id);
/* La plus précise l'emporte : le client compte plus que le vin, le vin plus que la taille. Deux à égalité : on demande. */
function impAuto(o, vin, q) {
  const n = x => (x.client ? 4 : 0) + (x.vin ? 2 : 0) + (x.carton ? 1 : 0);
  const l = S.imps.filter(x => !x.off && (!x.client || x.client === o.client) && (vin === "mix" ? x.vin === "mix" : !x.vin || x.vin === vin) && (!x.carton || +x.carton === +q)).sort((a, b) => n(b) - n(a));
  return l.length && (l.length === 1 || n(l[0]) > n(l[1])) ? l[0] : null;
}
/* undefined : à choisir ; null : carton sans impression */
const impDe = (o, l) => l.imp === "" ? null : l.imp && impId(l.imp) || impAuto(o, l.cuvee, l.carton) || undefined;
const vinImp = x => x.vin === "mix" ? "Cartons mélangés" : x.vin ? `${cuv(x.vin).nom} ${cuv(x.vin).mill}` : "Tous les vins";
const nomImp = p => p ? esc(p.nom) : p === null ? "Sans impression" : "À choisir";
function celluleImp(o, l, i) {
  const p = impDe(o, l), va = x => (!x.vin || x.vin === l.cuvee) && (!x.carton || +x.carton === +l.carton) && (!x.client || x.client === o.client), t = S.imps.filter(x => x === p || (!x.off && x.vin !== "mix")), op = x => `<option value="${esc(x.id)}" ${x === p ? "selected" : ""}>${esc(x.nom)}</option>`, a = t.filter(va), b = t.filter(x => !va(x));
  if (!habModifiable(o)) return `<span class="sous">Impression : ${nomImp(p)}</span>`;
  return `<div class="chab cimp"><select data-ch="imp" data-k="im-${o.id}-${i}" data-id="${o.id}" data-i="${i}" aria-label="Impression carton" ${p === undefined ? 'class="achoisir"' : ""}>${p === undefined ? `<option value="?" selected disabled>Impression à choisir</option>` : ""}${a.length ? `<optgroup label="Pour ce carton">${a.map(op).join("")}</optgroup>` : ""}${b.length ? `<optgroup label="Autres">${b.map(op).join("")}</optgroup>` : ""}<option value="" ${p === null ? "selected" : ""}>Sans impression</option></select>${p === undefined ? `<button class="btn s" data-act="impcreer" data-id="${o.id}" data-i="${i}">Créer</button>` : ""}</div>`;
}
/* Poste d'étiquetage : ce qu'il faut mettre en place sur la machine */
const apercuImp = p => p.texte ? `<pre class="imp-carton" aria-label="Texte imprimé">${esc(p.texte)}</pre>` : "";
function detailImp(o, l) {
  const p = impDe(o, l);
  return `<div class="thab timp"><div><span>Impression carton</span><b ${p === undefined ? 'class="achoisir"' : ""}>${p === undefined ? "À choisir au bureau" : nomImp(p)}</b></div>${p && p.prog ? `<div><span>Dans la machine</span><b>${esc(p.prog)}</b></div>` : ""}${p && p.note ? `<div><span>À savoir</span><b>${esc(p.note)}</b></div>` : ""}${p ? apercuImp(p) : ""}</div>${p ? photosPrepa(p.id) : ""}`;
}
/* Pour une série : chaque impression une seule fois, avec le nombre de cartons */
function impressionsSerie(l) {
  const m = new Map(), plus = (p, q, n) => { if (!n) return; const k = `${p ? p.id : p === null ? "sans" : "?"}|${q}`; if (!m.has(k)) m.set(k, { p, q, n: 0 }); m.get(k).n += n; };
  l.forEach(o => { o.lignes.forEach(x => plus(impDe(o, x), +x.carton, o.mix ? Math.floor(alloc(x) / x.carton) : nbCartons(x))); melanges(o).forEach(x => plus(impAuto(o, "mix", x.q) || undefined, x.q, 1)); });
  return m.size ? `<table class="imp-serie"><thead><tr><th>Impressions carton</th><th>Dans la machine</th><th class="n">Cartons</th></tr></thead><tbody>${[...m.values()].map(x => `<tr><td><b ${x.p === undefined ? 'class="achoisir"' : ""}>${x.p === undefined ? "À choisir au bureau" : nomImp(x.p)}</b></td><td>${x.p && x.p.prog ? esc(x.p.prog) : "—"}</td><td class="n"><b>${x.n}</b> de ${x.q}</td></tr>`).join("")}</tbody></table>` : "";
}
const texteImpMix = (o, q) => { const p = impAuto(o, "mix", q); return p ? ` · impression ${esc(p.nom)}` : ""; };
/* ---------- Page Impressions carton, et le même contenu dans Paramètres */
function pcImps() { return `<div class="cf-barre"><h1>Impressions carton</h1><div class="cf-actions"><button class="btn p" data-act="imp" data-id="nouveau">Nouvelle impression</button></div></div>` + corpsImps(); }
function corpsImps() {
  const l = S.imps.slice().sort((a, b) => !!a.off - !!b.off || a.nom.localeCompare(b.nom)), h = ui.imp === "nouveau" ? { id: "", nom: "", ...(ui.impPre || {}) } : S.imps.find(x => x.id === ui.imp) || l[0] || { id: "", nom: "" };
  const usage = x => S.orders.filter(o => ACTIVE_ST.includes(o.statut) && (o.lignes.some(y => impDe(o, y) === x) || melanges(o).some(y => impAuto(o, "mix", y.q) === x))).length;
  const ch = (n, lib, aide) => `<label class="cf-label">${lib}<input type="text" name="${n}" value="${esc(h[n] || "")}" placeholder="${aide}" ${n === "nom" ? "required" : ""}></label>`, op = (v, t, s) => `<option value="${esc(v)}" ${String(v) === String(s || "") ? "selected" : ""}>${esc(t)}</option>`;
  return `<div class="corps"><div class="liste"><table class="cf-tableau"><thead><tr><th>Impression</th><th>Vin</th><th>Carton</th><th>Pour</th><th class="cf-nombre">En cours</th></tr></thead><tbody>${l.map(x => `<tr data-act="imp" data-id="${esc(x.id)}" ${h.id === x.id ? 'aria-selected="true"' : ""} ${x.off ? 'style="opacity:.55"' : ""}><td class="cf-principal wrap">${esc(x.nom)}${x.off ? " (retirée)" : ""}</td><td class="wrap">${esc(vinImp(x))}</td><td>${x.carton ? `${x.carton} bouteilles` : "Toutes tailles"}</td><td class="wrap">${x.client ? esc(cli(x.client).nom) : "Tous les clients"}</td><td class="cf-nombre">${usage(x) || "—"}</td></tr>`).join("")}</tbody></table>${l.length ? "" : `<div class="empty">Aucune impression pour l'instant.</div>`}</div>
    <section class="cf-detail"><h2>${h.id ? esc(h.nom) : "Nouvelle impression"}</h2><form data-impform="${esc(h.id)}" class="fhab">${ch("nom", "Nom", "Ex. : Sancerre blanc, carton de 6")}
      <label class="cf-label">Vin<select name="vin">${op("", "Tous les vins", h.vin)}${actifs("cuvees", h.vin).map(c => op(c.id, `${c.nom} ${c.mill}`, h.vin)).join("")}${op("mix", "Cartons mélangés", h.vin)}</select></label>
      <label class="cf-label">Taille du carton<select name="carton">${op("", "Toutes les tailles", h.carton)}${FORMATS.map(q => op(q, `${q} bouteilles`, h.carton)).join("")}</select></label>
      <label class="cf-label">Pour quel client<select name="client">${op("", "Tous les clients", h.client)}${actifs("clients", h.client).map(c => op(c.id, c.nom, h.client)).join("")}</select></label>
      <label class="cf-label">Texte imprimé<textarea name="texte" rows="4" placeholder="Ce qui est écrit sur le carton, ligne par ligne">${esc(h.texte || "")}</textarea></label>
      ${ch("prog", "Dans la machine", "Nom ou numéro à choisir")}${ch("note", "À savoir", "Ex. : imprimer sur deux côtés")}<div data-photos="${esc(h.id || "imp-nouveau")}">${blocPhotos(h.id || "imp-nouveau")}</div><div class="actions"><button class="btn p">Enregistrer</button>${h.id ? `<button type="button" class="btn" data-act="impoff" data-id="${esc(h.id)}">${h.off ? "Remettre" : "Retirer"}</button>` : ""}</div></form></section></div>`;
}
document.addEventListener("submit", e => {
  const f = e.target; if (f.dataset.impform === undefined) return; e.preventDefault(); const v = k => f.elements[k].value.trim(), id = f.dataset.impform || "imp" + uid(); if (!v("nom")) return;
  if (S.imps.some(x => x.id !== id && x.nom.toLowerCase() === v("nom").toLowerCase())) { toast(`${v("nom")} est déjà dans la liste`); return; }
  emit("imp_save", { imp: { id, nom: v("nom"), vin: v("vin"), carton: +v("carton") || "", client: v("client"), texte: v("texte"), prog: v("prog"), note: v("note") } });
  if (!f.dataset.impform) { const p = PHOTOS["imp-nouveau:carton"]; if (p) { ecrirePhoto(`${id}:carton`, p).catch(() => {}); ecrirePhoto("imp-nouveau:carton", null).catch(() => {}); } }
  ui.imp = id; ui.impPre = null; render(true); toast("Impression enregistrée");
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const { act, id } = b.dataset;
  if (act === "imp") { ui.imp = id; ui.impPre = null; render(true); }
  else if (act === "impoff") { const x = impId(id); emit("imp_save", { imp: { ...x, off: !x.off } }); }
  else if (act === "impcreer") { const o = ord(id), l = o.lignes[+b.dataset.i], c = cuv(l.cuvee); ui.impPre = { nom: `${c.nom} ${c.mill}, carton de ${l.carton}`, vin: l.cuvee, carton: +l.carton }; ui.imp = "nouveau"; ui.pcTab = "imps"; render(true); }
});
document.addEventListener("change", e => { const s = e.target; if (s.dataset.ch === "imp") emit("line_patch", { id: s.dataset.id, i: +s.dataset.i, patch: { imp: s.value } }); });
