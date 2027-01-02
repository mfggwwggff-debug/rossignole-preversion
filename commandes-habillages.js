/* Commandes : habillages (étiquette, contre-étiquette, capsule) et conditionnement de la commande. */
"use strict";
const habsPour = (client, garde) => S.habs.filter(h => h.id === garde || (!h.off && (!h.client || h.client === client)));
const optHabs = (client, sel, cid) => { const l = habsPour(client, sel).filter(h => h.id === sel || habConvient(h, cid)), o = h => `<option value="${esc(h.id)}" ${h.id === sel ? "selected" : ""}>${esc(h.nom)}</option>`, siens = l.filter(h => h.client), tous = l.filter(h => !h.client); return (siens.length ? `<optgroup label="Propres au client">${siens.map(o).join("")}</optgroup>` : "") + `<optgroup label="Pour tous">${tous.map(o).join("")}</optgroup>`; };
const habModifiable = o => ["nouvelle", "attente", "etiquetage"].includes(o.statut);
function celluleHab(o, l, i) { return habModifiable(o) ? `<div class="chab"><select data-ch="hab" data-k="hb-${o.id}-${i}" data-id="${o.id}" data-i="${i}" aria-label="Habillage">${optHabs(o.client, l.hab, l.cuvee)}</select>${alloc(l) > 1 ? `<button class="btn s" data-act="partager" data-id="${o.id}" data-i="${i}">Partager</button>` : ""}</div>` : `<span class="sous">${esc(hab(l.hab).nom)}</span>`; }
const celluleType = (o, l, i) => habModifiable(o) ? `<div class="chab"><select data-ch="type" data-k="ty-${o.id}-${i}" data-id="${o.id}" data-i="${i}" aria-label="Type de carton">${optTypes(typeDe(l).id)}</select></div>` : "";
/* ---------- Photos : étiquette, contre-étiquette et, rarement, macaron ou collerette.
   Elles restent dans cet appareil : le canal d'essai est public et n'accepte pas d'images. */
const VUES = [["etq", "Étiquette"], ["contre", "Contre-étiquette"], ["plus", "Macaron ou collerette"]];
const vuesDe = id => String(id).startsWith("imp") ? [["carton", "Carton imprimé"]] : VUES;
const PHOTOS = {}; let basePhotos = null;
const ouvrirPhotos = () => basePhotos || (basePhotos = new Promise((ok, ko) => { const r = indexedDB.open("cf-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("habillages"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
async function ecrirePhoto(cle, img) { if (img) PHOTOS[cle] = img; else delete PHOTOS[cle]; const b = await ouvrirPhotos(); await new Promise((ok, ko) => { const t = b.transaction("habillages", "readwrite"), m = t.objectStore("habillages"); if (img) m.put(img, cle); else m.delete(cle); t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error); }); }
ouvrirPhotos().then(b => { const c = b.transaction("habillages").objectStore("habillages").openCursor(); c.onsuccess = () => { const x = c.result; if (x) { PHOTOS[x.key] = x.value; x.continue(); } else if (Object.keys(PHOTOS).length) render(); }; }).catch(() => {});
/* Réduite à 1400 points de côté au plus : lisible en grand, légère à garder */
async function reduirePhoto(f) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const x = c.getContext("2d"); x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .86); } finally { URL.revokeObjectURL(u); } }
function blocPhotos(id) {
  const k = id || "nouveau"; const bt = (v, lib, cls) => `<button type="button" class="${cls}" data-act="rsvouvrir" data-cle="${esc(k)}:${v}">${lib}</button>`;
  return `<div class="cf-label">Photos<div class="photos">${vuesDe(k).map(([v, nom]) => { const p = PHOTOS[`${k}:${v}`]; return p ? `<figure><button type="button" data-act="phvoir" data-id="${esc(k)}" data-v="${v}" aria-label="Agrandir : ${nom}"><img src="${p}" alt="${nom}"></button><figcaption>${nom}</figcaption></figure>` : v === "plus" ? "" : bt(v, `<span>Ajouter</span>${nom}`, "ph-vide"); }).join("")}</div>${PHOTOS[`${k}:plus`] || vuesDe(k) !== VUES ? "" : bt("plus", "Ajouter un macaron ou une collerette", "ph-plus")}</div>`;
}
function photosPrepa(id) { const l = vuesDe(id).filter(([v]) => PHOTOS[`${id}:${v}`]); return l.length ? `<div class="photos prepa">${l.map(([v, nom]) => `<figure><button type="button" data-act="phvoir" data-lecture="1" data-id="${esc(id)}" data-v="${v}" aria-label="Agrandir : ${nom}"><img src="${PHOTOS[`${id}:${v}`]}" alt="${nom}"></button><figcaption>${nom}</figcaption></figure>`).join("")}</div>` : ""; }
document.addEventListener("click", e => {
  const b = e.target.closest('[data-act="phvoir"], [data-act="phsup"]'); if (!b) return; const { id, v } = b.dataset, cle = `${id}:${v}`;
  if (b.dataset.act === "phsup") { ecrirePhoto(cle, null).catch(() => {}); closeModal(); majPhotos(id); toast("Photo retirée"); return; }
  modal(`<h3>${vuesDe(id).find(x => x[0] === v)[1]}</h3><img class="ph-grand" src="${PHOTOS[cle]}" alt=""><div class="actions">${b.dataset.lecture ? "" : `<button class="btn cf-btn-danger" data-act="phsup" data-id="${esc(id)}" data-v="${v}">Retirer</button><button type="button" class="btn" data-act="rsvouvrir" data-cle="${esc(cle)}">Changer</button>`}<span class="sp"></span><button class="btn p" data-act="mclose">Fermer</button></div>`);
});
const majPhotos = id => { const z = document.querySelector("[data-photos]"); if (z && z.dataset.photos === id) z.innerHTML = blocPhotos(id === "nouveau" ? "" : id); };
document.addEventListener("change", async e => {
  const i = e.target; if (!i.dataset || !i.dataset.photo || !i.files[0]) return; const cle = i.dataset.photo, f = i.files[0]; let img;
  try { img = await reduirePhoto(f); } catch (x) { toast("Cette image ne peut pas être lue. Essayez une photo JPEG ou PNG."); return; }
  try { await ecrirePhoto(cle, img); toast("Photo ajoutée"); } catch (x) { toast("Photo visible, mais cet appareil n'a pas pu la garder"); }
  if ($("#modal").contains(i)) closeModal(); majPhotos(cle.slice(0, cle.lastIndexOf(":")));
});
const composition = h => [["Étiquette", h.etq], ["Contre-étiquette", h.contre], ["Capsule", h.caps]].filter(x => x[1]);
function detailHab(l) { const h = hab(l.hab), c = composition(h); return `<div class="thab"><div><span>Habillage</span><b>${esc(h.nom)}</b></div>${c.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}${h.note ? `<div><span>À savoir</span><b>${esc(h.note)}</b></div>` : ""}</div>${photosPrepa(h.id)}`; }
function partagerModal(o, i) {
  const l = o.lignes[i], n = l.qte, autres = habsPour(o.client).filter(h => h.id !== l.hab && habConvient(h, l.cuvee));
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
function texteMelanges(o) { const m = melanges(o); return m.length ? `<ul class="melanges">${m.map(x => `<li><b>Carton de ${x.q} :</b> ${x.c.map(([i, n]) => `${n} ${cuvLib(o.lignes[i].cuvee)}, ${esc(hab(o.lignes[i].hab).nom)}`).join(" + ")}${x.c.reduce((a, y) => a + y[1], 0) < x.q ? " (incomplet)" : ""}${texteImpMix(o, x.q)}</li>`).join("")}</ul>` : ""; }
function blocCond(o) {
  const c = enPalette(o) ? "palette" : "vrac";
  if (!habModifiable(o)) return `<p class="cond-l"><b>${c === "palette" ? "Palette" : "Vrac"}</b>${o.mix ? ", cartons mélangés" : ""}${o.via ? `, à livrer chez <b>${esc(o.via)}</b>` : ""}</p>${texteMelanges(o)}`;
  return `<div class="cond">${sousSeuil(o) ? `<div class="cond-v"><span>Conditionnement</span><b>Vrac</b><small>Moins de ${S.reglages.palMin} cartons</small></div>` : `<label>Conditionnement<select data-ch="cond" data-k="cd-${o.id}" data-id="${o.id}"><option value="palette" ${c === "palette" ? "selected" : ""}>Palette</option><option value="vrac" ${c === "vrac" ? "selected" : ""}>Vrac (cartons sans palette)</option></select></label>`}<label>À livrer chez (groupage)<input type="text" value="${esc(o.via || "")}" data-ch="via" data-k="vi-${o.id}" data-id="${o.id}" placeholder="Si ce n'est pas chez le client"></label><label class="cx"><input type="checkbox" data-ch="mix" data-id="${o.id}" ${o.mix ? "checked" : ""}> Mélanger les vins pour finir les cartons</label></div>${texteMelanges(o)}`;
}
/* ---------- Page Habillages */
function pcHabs() { return `<div class="cf-barre"><h1>Habillages</h1><div class="cf-actions"><button class="btn p" data-act="hab" data-id="nouveau">Nouvel habillage</button></div></div>` + corpsHabs(); }
function corpsHabs() {
  const l = S.habs.slice().sort((a, b) => !!a.off - !!b.off || a.nom.localeCompare(b.nom)); const h = ui.hab === "nouveau" ? { id: "", nom: "" } : S.habs.find(x => x.id === ui.hab) || (voletAuto() ? l[0] : null); const usage = id => S.orders.filter(o => ACTIVE_ST.includes(o.statut) && o.lignes.some(x => x.hab === id)).length;
  const ch = (n, lib, aide, v) => `<label class="cf-label">${lib}<input type="text" name="${n}" value="${esc(v || "")}" placeholder="${aide}" ${n === "nom" ? "required" : ""}></label>`;
  return `<div class="corps"><div class="liste"><table class="cf-tableau"><thead><tr><th>Habillage</th><th>Pour</th><th>Étiquette</th><th>Contre-étiquette</th><th class="cf-nombre">En cours</th></tr></thead><tbody>${l.map(x => `<tr data-act="hab" data-id="${esc(x.id)}" ${h && h.id === x.id ? 'aria-selected="true"' : ""} ${x.off ? 'style="opacity:.55"' : ""}><td class="cf-principal wrap"><span class="dom-nom">${vignetteHab(x)}<span>${esc(x.nom)}${x.off ? " (retiré)" : ""}</span></span></td><td class="wrap">${x.client ? esc(cli(x.client).nom) : "Tous les clients"}</td><td class="wrap">${esc(x.etq || "—")}</td><td class="wrap">${esc(x.contre || "—")}</td><td class="cf-nombre">${usage(x.id) || "—"}</td></tr>`).join("")}</tbody></table></div>
    ${h ? `<section class="cf-detail"><div class="v-tete"><h2>${h.id ? esc(h.nom) : "Nouvel habillage"}</h2>${croixVolet}</div><form data-habform="${esc(h.id)}" class="fhab">${ch("nom", "Nom", "Ex. : Classique", h.nom)}<label class="cf-label">Pour quel client<select name="client"><option value="">Tous les clients</option>${S.clients.map(c => `<option value="${esc(c.id)}" ${c.id === h.client ? "selected" : ""}>${esc(c.nom)}</option>`).join("")}</select></label>${champsDom(h)}${ch("etq", "Étiquette", "Laquelle poser", h.etq)}${ch("contre", "Contre-étiquette", "Laquelle poser", h.contre)}${ch("caps", "Capsule", "Facultatif", h.caps)}${ch("note", "À savoir", "Ex. : poser à la main", h.note)}<div data-photos="${esc(h.id || "nouveau")}">${blocPhotos(h.id)}</div><div class="actions"><button class="btn p">Enregistrer</button>${h.id && h.id !== "h1" ? `<button type="button" class="btn" data-act="haboff" data-id="${esc(h.id)}">${h.off ? "Remettre" : "Retirer"}</button>` : ""}</div></form></section>` : ""}</div>`;
}
document.addEventListener("submit", e => { const f = e.target; if (f.dataset.habform === undefined) return; e.preventDefault(); const v = k => f.elements[k].value.trim(); const id = f.dataset.habform || "h" + uid(); if (!v("nom")) return; emit("hab_save", { hab: { id, nom: v("nom"), client: v("client") || null, etq: v("etq"), contre: v("contre"), caps: v("caps"), note: v("note"), img: v("img"), imgc: v("imgc") } }); if (!f.dataset.habform) VUES.forEach(([k]) => { const p = PHOTOS[`nouveau:${k}`]; if (p) { ecrirePhoto(`${id}:${k}`, p).catch(() => {}); ecrirePhoto(`nouveau:${k}`, null).catch(() => {}); } }); ui.hab = id; render(true); toast("Habillage enregistré"); });
