/* Commandes : « Ajouter une commande ». Tout se saisit en une fois, puis la commande part directement à l'étiquetage.
   La saisie en cours est gardée si la fenêtre est fermée ; « Annuler » l'efface. */
"use strict";
const ligneNeuve = () => ({ cuvee: actifs("cuvees")[0].id, hab: "", qte: "", type: "", imp: undefined });
const ajNeuve = () => ({ client: "", nouveau: false, nom: "", adr: "", adresse: 0, date: plusJ(5), transp: (actifs("transp")[0] || {}).nom || "", via: "", notes: "", export: false, etc: [], brouillon: null, lignes: [ligneNeuve()] });
const habDefaut = (client, cid) => { const l = habsPour(client).filter(h => habConvient(h, cid)); return (l.find(h => h.client === client && client) || l.find(h => h.id === "h1") || l[0] || { id: "h1" }).id; };
/* La saisie devient une commande : habillage et type de carton par défaut tant qu'on n'a rien choisi */
function ajCommande() {
  const a = ui.aj, client = a.nouveau ? "" : a.client;
  const lignes = a.lignes.map(l => {
    /* Sans choix : carton de 6, ou le carton à demies pour une demie */
    const demie = +cuv(l.cuvee).cl === 37.5 && actifs("types").find(x => /demi/i.test(x.nom));
    const t = typeDe({ cuvee: l.cuvee, carton: (S.types.find(x => x.id === l.type) || demie || {}).q || 6, type: l.type }), qte = Math.max(0, Math.round(+l.qte || 0));
    return { cuvee: l.cuvee, hab: habsPour(client).some(h => h.id === l.hab && habConvient(h, l.cuvee)) ? l.hab : habDefaut(client, l.cuvee), qte, alloc: qte, carton: +t.q, type: t.id, ...(l.imp !== undefined ? { imp: l.imp } : {}) };
  });
  return { client, lignes };
}
function ajImpressions(o, l) {
  const p = impDe(o, l), t = S.imps.filter(x => x === p || (!x.off && x.vin !== "mix")), va = x => (!x.vin || x.vin === l.cuvee) && (!x.carton || +x.carton === +l.carton) && (!x.client || x.client === o.client);
  const op = x => `<option value="${esc(x.id)}" ${x === p ? "selected" : ""}>${esc(x.nom)}</option>`, a = t.filter(va), b = t.filter(x => !va(x));
  return `${p === undefined ? `<option value="?" selected disabled>Impression à choisir</option>` : ""}${a.length ? `<optgroup label="Pour ce carton">${a.map(op).join("")}</optgroup>` : ""}${b.length ? `<optgroup label="Autres">${b.map(op).join("")}</optgroup>` : ""}<option value="" ${p === null ? "selected" : ""}>Sans impression</option>`;
}
/* Ce qu'il reste pour ce client : un client de passage ne touche pas à la réserve des habituels */
function ajStock(o, cid) {
  const c = cuv(cid), habituel = !ui.aj.nouveau && cli(o.client).hab, libre = Math.max(0, c.stock - reserved(cid) - (habituel ? 0 : c.res));
  const demande = o.lignes.reduce((s, l) => s + (l.cuvee === cid ? l.qte : 0), 0);
  return demande > libre ? `<span class="achoisir">${libre} disponibles, ${demande} demandées</span>` : `${libre} disponibles`;
}
function ajLigne(o, l, i) {
  const seule = o.lignes.length === 1, s = ui.aj.lignes[i];
  return `<div class="aj-l">
    <div class="aj-vin"><span class="aj-btl">${dessin(l.cuvee, 62, l.hab)}</span><div><select data-aj="cuvee" data-i="${i}" data-k="aj-cuvee-${i}" aria-label="Vin">${actifs("cuvees", l.cuvee).map(c => `<option value="${esc(c.id)}" ${c.id === l.cuvee ? "selected" : ""}>${esc(c.nom)} ${c.mill}</option>`).join("")}</select><small data-stock="${i}">${ajStock(o, l.cuvee)}</small></div></div>
    <label><span>Habillage</span><select data-aj="hab" data-i="${i}" data-k="aj-hab-${i}">${optHabs(o.client, l.hab, l.cuvee)}</select></label>
    <label><span>Bouteilles</span><input type="number" min="1" inputmode="numeric" data-aj="qte" data-i="${i}" data-k="aj-qte-${i}" value="${esc(s.qte)}"></label>
    <label><span>Type de carton</span><select data-aj="type" data-i="${i}" data-k="aj-type-${i}">${optTypes(l.type)}</select></label>
    <label class="aj-imp"><span>Impression carton</span><select data-aj="imp" data-i="${i}" data-k="aj-imp-${i}" ${impDe(o, l) === undefined ? 'class="achoisir"' : ""}>${ajImpressions(o, l)}</select></label>
    <div class="aj-n"><span>Cartons</span><b data-cartons="${i}">${l.qte ? nbCartons(l) : "—"}</b></div>
    <button type="button" class="aj-x" data-act="ajdel" data-i="${i}" aria-label="Retirer ce vin" ${seule ? "disabled" : ""}>×</button>
  </div>`;
}
function ajTotal(o) {
  const pleines = { ...o, lignes: o.lignes.filter(l => l.qte) };
  if (!pleines.lignes.length) return "";
  return `<b>${pluriel(totBt(pleines), "bouteille")} · ${pluriel(totCartons(pleines), "carton")}</b> · ${enPalette(pleines) ? "palette" : "vrac"}`;
}
function ajContenu() {
  if (ui.aj.brouillon) return panneauEtc();
  const a = ui.aj, o = ajCommande(), clients = actifs("clients").slice().sort((x, y) => x.nom.localeCompare(y.nom));
  const champ = (k, lib, val, plus = "") => `<label class="aj-c">${lib}<input data-aj="${k}" data-k="aj-${k}" value="${esc(val)}" ${plus}></label>`;
  return `<h3>Ajouter une commande</h3>
    <div class="aj-tete">${a.nouveau ? `<div class="aj-nv">${champ("nom", "Nom du client", a.nom, 'type="text" autocomplete="off"')}<label class="aj-c">Adresse${champAdresse('data-aj="adr" data-k="aj-adr"', a.adr)}</label></div>` : `<label class="aj-c">Client<select data-aj="client" data-k="aj-client"><option value="" disabled ${a.client ? "" : "selected"}>Choisir le client</option>${clients.map(c => `<option value="${esc(c.id)}" ${c.id === a.client ? "selected" : ""}>${esc(c.nom)} — ${esc(c.ville)}</option>`).join("")}</select></label>`}
      <button type="button" class="btn" data-act="ajnv">${a.nouveau ? "Client existant" : "Nouveau client"}</button>${champ("date", "Pour le", a.date, 'type="date"')}</div>
    ${ajAdresse()}
    <div class="aj-exp"><label class="cx"><input type="checkbox" data-aj="export" data-k="aj-export" ${a.export ? "checked" : ""}> Export</label><button type="button" class="btn" data-act="etcouvrir">Étiquettes cartons${a.etc.length ? ` · ${a.etc.length}` : ""}</button></div>
    <div class="aj-lignes"><div class="aj-titres" aria-hidden="true"><span>Vin</span><span>Habillage</span><span>Bouteilles</span><span>Type de carton</span><span>Impression carton</span><span>Cartons</span></div>${o.lignes.map((l, i) => ajLigne(o, l, i)).join("")}</div>
    <button type="button" class="btn" data-act="ajplus">+ Ajouter un vin</button>
    <div class="aj-bas2"><label class="aj-c"><span class="aj-ic">${ico("enl", 22)} Transport</span><select data-aj="transp" data-k="aj-transp">${actifs("transp", "").map(t => `<option ${t.nom === a.transp ? "selected" : ""}>${esc(t.nom)}</option>`).join("")}</select></label>${champ("via", "À livrer chez (groupage)", a.via, `type="text" placeholder="Seulement si ce n'est pas chez le client"`)}</div>
    <label class="aj-c">Consignes pour l'étiquetage<textarea rows="2" data-aj="notes" data-k="aj-notes" placeholder="Variantes de dernière minute, cartons à part…">${esc(a.notes)}</textarea></label>
    <p id="ajErr" class="cf-alerte cf-alerte-erreur" role="alert" hidden></p>
    <div class="actions"><span id="ajTot">${ajTotal(o)}</span><span class="sp"></span><button class="btn" data-act="ajannul">Annuler</button><button class="btn p" data-act="mok">Créer la commande</button></div>`;
}
/* L'adresse de livraison d'un client connu : une de sa fiche, ou une nouvelle qui y sera ajoutée */
function ajAdresse() {
  const a = ui.aj; if (a.nouveau || !a.client) return "";
  const l = adressesDe(cli(a.client)), neuve = !l.length || a.adresse === "new";
  return `<div class="aj-adr">${l.length ? `<label class="aj-c">Adresse de livraison<select data-aj="adresse" data-k="aj-adresse">${l.map((x, i) => `<option value="${i}" ${+a.adresse === i && !neuve ? "selected" : ""}>${esc(adrTxt(x))}</option>`).join("")}<option value="new" ${neuve ? "selected" : ""}>Nouvelle adresse…</option></select></label>` : ""}${neuve ? `<label class="aj-c">Nouvelle adresse${champAdresse('data-aj="adr" data-k="aj-adr"', a.adr)}</label>` : ""}</div>`;
}
/* Redessine le formulaire sans le refermer, et rend la main au champ où l'on était */
function ajRedessiner() {
  const m = $("#mbox"), k = document.activeElement && document.activeElement.dataset.k, y = m.scrollTop;
  m.innerHTML = ajContenu(); m.scrollTop = y;
  if (k) { const el = m.querySelector(`[data-k="${k}"]`); if (el) el.focus({ preventScroll: true }); }
}
function newOrderModal() {
  if (!ui.aj) ui.aj = ajNeuve();
  modal(ajContenu()); $("#mbox").classList.add("large", "aj");
  modalOk = ajCreer;
}
function ajCreer() {
  const a = ui.aj, o = ajCommande(), erreur = t => { const e = $("#ajErr"); e.hidden = false; e.textContent = t; e.scrollIntoView({ block: "nearest" }); return false; };
  const nom = a.nom.trim();
  if (a.nouveau ? !nom : !a.client) return erreur(a.nouveau ? "Indiquez le nom du client." : "Choisissez le client.");
  if (a.nouveau && S.clients.some(c => c.nom.toLowerCase() === nom.toLowerCase())) return erreur(`${nom} est déjà dans la liste des clients.`);
  if (!a.date) return erreur("Indiquez pour quel jour.");
  if (o.lignes.some(l => !l.qte)) return erreur("Indiquez le nombre de bouteilles de chaque vin, ou retirez la ligne.");
  let client = a.client, adresse = adrLire(a.adr);
  if (a.nouveau) { client = "c" + uid(); emit("par", { liste: "clients", fiche: { id: client, nom, ville: adresse ? adresse.ville : "", adresses: adresse ? [adresse] : [], email: "", hab: false, pro: true } }); }
  else {
    const fiche = cli(client), l = adressesDe(fiche);
    if (l.length && a.adresse !== "new") adresse = l[+a.adresse] || l[0];
    else if (adresse) { const deja = l.find(x => adrTxt(x).toLowerCase() === adrTxt(adresse).toLowerCase()); if (deja) adresse = deja; else emit("par", { liste: "clients", fiche: { id: client, nom: fiche.nom, ville: (l[0] || adresse).ville, adresses: [...l, adresse] } }); }
  }
  const oid = "o" + uid();
  emit("order_create", { order: { id: oid, client, souhaitee: a.date, lignes: o.lignes, notes: a.notes.trim(), transp: a.transp, via: a.via.trim(), ...(adresse ? { adresse } : {}), statut: "etiquetage", ...(a.export ? { export: true } : {}), ...(a.etc.length ? { etc: a.etc } : {}) } });
  ui.aj = null; ui.pcTab = "cmd"; ui.filtre = "actives"; ui.order = oid; render(true); toast("Commande envoyée à l'étiquetage");
}
const ajMaj = el => {
  const k = el.dataset.aj, a = ui.aj; if (!k || !a) return false;
  if (el.dataset.i !== undefined) a.lignes[+el.dataset.i][k] = el.value; else a[k] = el.type === "checkbox" ? el.checked : el.value;
  return true;
};
/* Pendant la frappe, seuls le nombre de cartons, le stock et le total bougent */
document.addEventListener("input", e => {
  if (!ajMaj(e.target) || e.target.dataset.aj !== "qte") return;
  const o = ajCommande();
  o.lignes.forEach((l, i) => { $(`[data-cartons="${i}"]`).textContent = l.qte ? nbCartons(l) : "—"; $(`[data-stock="${i}"]`).innerHTML = ajStock(o, l.cuvee); });
  $("#ajTot").innerHTML = ajTotal(o);
});
document.addEventListener("change", e => {
  const el = e.target; if (!ajMaj(el)) return; const k = el.dataset.aj;
  /* Un autre vin, carton ou client : l'impression repasse sur celle qui correspond */
  if (k === "cuvee" || k === "type") ui.aj.lignes[+el.dataset.i].imp = undefined;
  if (k === "client") { ui.aj.adresse = 0; ui.aj.adr = ""; }
  if (k === "client") ui.aj.lignes.forEach(l => { l.hab = ""; l.imp = undefined; });
  if (["client", "adresse", "cuvee", "hab", "type", "imp"].includes(k)) ajRedessiner();
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || !ui.aj) return; const act = b.dataset.act;
  if (act === "ajplus") { ui.aj.lignes.push(ligneNeuve()); ajRedessiner(); }
  else if (act === "ajdel") { ui.aj.lignes.splice(+b.dataset.i, 1); ajRedessiner(); }
  else if (act === "ajnv") { ui.aj.nouveau = !ui.aj.nouveau; ajRedessiner(); }
  else if (act === "ajannul") { ui.aj = null; closeModal(); }
});
