/* Commandes : habillages (étiquette, contre-étiquette, capsule) et conditionnement de la commande. */
"use strict";
const habsPour = (client, garde) => S.habs.filter(h => h.id === garde || (!h.off && (!h.client || h.client === client)));
const optHabs = (client, sel) => { const l = habsPour(client, sel), o = h => `<option value="${esc(h.id)}" ${h.id === sel ? "selected" : ""}>${esc(h.nom)}</option>`, siens = l.filter(h => h.client), tous = l.filter(h => !h.client); return (siens.length ? `<optgroup label="Propres au client">${siens.map(o).join("")}</optgroup>` : "") + `<optgroup label="Pour tous">${tous.map(o).join("")}</optgroup>`; };
const habModifiable = o => ["nouvelle", "attente", "etiquetage"].includes(o.statut);
function celluleHab(o, l, i) { return habModifiable(o) ? `<div class="chab"><select data-ch="hab" data-k="hb-${o.id}-${i}" data-id="${o.id}" data-i="${i}" aria-label="Habillage">${optHabs(o.client, l.hab)}</select>${alloc(l) > 1 ? `<button class="btn s" data-act="partager" data-id="${o.id}" data-i="${i}">Partager</button>` : ""}</div>` : `<span class="sous">${esc(hab(l.hab).nom)}</span>`; }
const composition = h => [["Étiquette", h.etq], ["Contre-étiquette", h.contre], ["Capsule", h.caps]].filter(x => x[1]);
function detailHab(l) { const h = hab(l.hab), c = composition(h); return `<div class="thab"><div><span>Habillage</span><b>${esc(h.nom)}</b></div>${c.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}${h.note ? `<div><span>À savoir</span><b>${esc(h.note)}</b></div>` : ""}</div>`; }
function partagerModal(o, i) {
  const l = o.lignes[i], n = l.qte, autres = habsPour(o.client).filter(h => h.id !== l.hab);
  modal(`<h3>Partager ${n} bouteilles de ${cuvLib(l.cuvee)}</h3><p class="muted">Une partie garde l'habillage « ${esc(hab(l.hab).nom)} ». Choisissez l'autre habillage et le nombre de bouteilles à y passer.</p><div class="grid2"><div><label>Autre habillage</label><select id="ptHab">${autres.map(h => `<option value="${esc(h.id)}">${esc(h.nom)}</option>`).join("")}</select></div><div><label>Bouteilles à y passer</label><input type="number" id="ptQte" min="1" max="${n - 1}" value="${Math.floor(n / 2 / l.carton) * l.carton || Math.floor(n / 2)}"></div></div><p id="ptErr" class="cf-alerte cf-alerte-erreur" hidden></p><div class="actions"><span class="sp"></span><button class="btn" data-act="mclose">Annuler</button><button class="btn p" data-act="mok">Partager</button></div>`);
  modalOk = () => { const q = Math.round(+$("#ptQte").value); if (!(q > 0 && q < n)) { const e = $("#ptErr"); e.hidden = false; e.textContent = `Indiquez un nombre entre 1 et ${n - 1}.`; return false; } emit("line_split", { id: o.id, i, qte: q, hab: $("#ptHab").value }); };
}
function partagerLigne(o, p) {
  const l = o.lignes[p.i], q = Math.round(+p.qte); if (!l || !(q > 0 && q < l.qte)) return; const a = alloc(l), b = Math.min(q, a);
  const n = { ...normLine({ ...l, hab: String(p.hab), qte: q, alloc: b }), mises: l.mises ? [...l.mises] : undefined }; Object.assign(l, { qte: l.qte - q, alloc: a - b, ce: false, et: false, ca: false, faits: 0 }); o.lignes.splice(p.i + 1, 0, n);
}
/* ---------- Palette ou vrac, cartons mélangés, livraison */
/* Sous le seuil (10 cartons), c'est toujours du vrac */
const sousSeuil = o => totCartons(o) < S.reglages.palMin;
const enPalette = o => !sousSeuil(o) && o.cond !== "vrac";
function melanges(o) {
  if (!o.mix) return []; const out = [];
  [...new Set(o.lignes.map(l => +l.carton))].forEach(q => { let c = [], n = 0; o.lignes.forEach((l, i) => { if (+l.carton !== q) return; let r = alloc(l) % q; while (r > 0) { const p = Math.min(r, q - n); c.push([i, p]); n += p; r -= p; if (n === q) { out.push({ q, c }); c = []; n = 0; } } }); if (n) out.push({ q, c }); }); return out;
}
function texteMelanges(o) { const m = melanges(o); return m.length ? `<ul class="melanges">${m.map(x => `<li><b>Carton de ${x.q} :</b> ${x.c.map(([i, n]) => `${n} ${cuvLib(o.lignes[i].cuvee)}, ${esc(hab(o.lignes[i].hab).nom)}`).join(" + ")}${x.c.reduce((a, y) => a + y[1], 0) < x.q ? " (incomplet)" : ""}</li>`).join("")}</ul>` : ""; }
function blocCond(o) {
  const c = enPalette(o) ? "palette" : "vrac";
  if (!habModifiable(o)) return `<p class="cond-l"><b>${c === "palette" ? "Palette" : "Vrac"}</b>${o.mix ? ", cartons mélangés" : ""}${o.via ? `, à livrer chez <b>${esc(o.via)}</b>` : ""}</p>${texteMelanges(o)}`;
  return `<div class="cond">${sousSeuil(o) ? `<div class="cond-v"><span>Conditionnement</span><b>Vrac</b><small>Moins de ${S.reglages.palMin} cartons</small></div>` : `<label>Conditionnement<select data-ch="cond" data-k="cd-${o.id}" data-id="${o.id}"><option value="palette" ${c === "palette" ? "selected" : ""}>Palette</option><option value="vrac" ${c === "vrac" ? "selected" : ""}>Vrac (cartons sans palette)</option></select></label>`}<label>À livrer chez (groupage)<input type="text" value="${esc(o.via || "")}" data-ch="via" data-k="vi-${o.id}" data-id="${o.id}" placeholder="Si ce n'est pas chez le client"></label><label class="cx"><input type="checkbox" data-ch="mix" data-id="${o.id}" ${o.mix ? "checked" : ""}> Mélanger les vins pour finir les cartons</label></div>${texteMelanges(o)}`;
}
/* ---------- Page Habillages */
function pcHabs() { return `<div class="cf-barre"><h1>Habillages</h1><div class="cf-actions"><button class="btn p" data-act="hab" data-id="nouveau">Nouvel habillage</button></div></div>` + corpsHabs(); }
function corpsHabs() {
  const l = S.habs.slice().sort((a, b) => !!a.off - !!b.off || a.nom.localeCompare(b.nom)); const h = ui.hab === "nouveau" ? { id: "", nom: "" } : S.habs.find(x => x.id === ui.hab) || l[0]; const usage = id => S.orders.filter(o => ACTIVE_ST.includes(o.statut) && o.lignes.some(x => x.hab === id)).length;
  const ch = (n, lib, aide, v) => `<label class="cf-label">${lib}<input type="text" name="${n}" value="${esc(v || "")}" placeholder="${aide}" ${n === "nom" ? "required" : ""}></label>`;
  return `<div class="corps"><div class="liste"><table class="cf-tableau"><thead><tr><th>Habillage</th><th>Pour</th><th>Étiquette</th><th>Contre-étiquette</th><th class="cf-nombre">En cours</th></tr></thead><tbody>${l.map(x => `<tr data-act="hab" data-id="${esc(x.id)}" ${h && h.id === x.id ? 'aria-selected="true"' : ""} ${x.off ? 'style="opacity:.55"' : ""}><td class="cf-principal wrap">${esc(x.nom)}${x.off ? " (retiré)" : ""}</td><td class="wrap">${x.client ? esc(cli(x.client).nom) : "Tous les clients"}</td><td class="wrap">${esc(x.etq || "—")}</td><td class="wrap">${esc(x.contre || "—")}</td><td class="cf-nombre">${usage(x.id) || "—"}</td></tr>`).join("")}</tbody></table></div>
    <section class="cf-detail"><h2>${h.id ? esc(h.nom) : "Nouvel habillage"}</h2><form data-habform="${esc(h.id)}" class="fhab">${ch("nom", "Nom", "Ex. : Classique", h.nom)}<label class="cf-label">Pour quel client<select name="client"><option value="">Tous les clients</option>${S.clients.map(c => `<option value="${esc(c.id)}" ${c.id === h.client ? "selected" : ""}>${esc(c.nom)}</option>`).join("")}</select></label>${ch("etq", "Étiquette", "Laquelle poser", h.etq)}${ch("contre", "Contre-étiquette", "Laquelle poser", h.contre)}${ch("caps", "Capsule", "Facultatif", h.caps)}${ch("note", "À savoir", "Ex. : poser à la main", h.note)}<div class="actions"><button class="btn p">Enregistrer</button>${h.id && h.id !== "h1" ? `<button type="button" class="btn" data-act="haboff" data-id="${esc(h.id)}">${h.off ? "Remettre" : "Retirer"}</button>` : ""}</div></form></section></div>`;
}
document.addEventListener("submit", e => { const f = e.target; if (f.dataset.habform === undefined) return; e.preventDefault(); const v = k => f.elements[k].value.trim(); const id = f.dataset.habform || "h" + uid(); if (!v("nom")) return; emit("hab_save", { hab: { id, nom: v("nom"), client: v("client") || null, etq: v("etq"), contre: v("contre"), caps: v("caps"), note: v("note") } }); ui.hab = id; render(true); toast("Habillage enregistré"); });
