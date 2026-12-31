/* Commandes : Paramètres (clients, vins, habillages, types de carton, cartons et palettes, transporteurs). Rien ne s'efface : on retire. */
"use strict";
const PAR = { clients: ["Clients", "Ajouter un client"], cuvees: ["Vins", "Ajouter un vin"], habs: ["Habillages", "Nouvel habillage"], imps: ["Impressions carton", "Nouvelle impression"], types: ["Types de carton", "Ajouter un type de carton"], cartons: ["Cartons et palettes", ""], transp: ["Transporteurs", "Ajouter un transporteur"] };
/* Évènement « par » : enregistre une fiche ; un transporteur renommé suit dans les enlèvements */
function appliquerPar(S, p, t) {
  if (!PAR[p.liste] || !p.fiche || !p.fiche.id) return; const l = S[p.liste], x = l.find(y => y.id === p.fiche.id), avant = x && x.nom; if (x) Object.assign(x, p.fiche); else l.push({ ...(p.liste === "cuvees" ? { stock: 0, res: 0, kg: 1.3, coul: "blanc" } : {}), ...p.fiche });
  if (p.liste === "transp" && avant && avant !== p.fiche.nom) S.orders.forEach(o => { if (o.enl && o.enl.tr === avant) o.enl.tr = p.fiche.nom; if (o.transp === avant) o.transp = p.fiche.nom; }); S.log.push({ t, txt: "Paramètres : " + (p.fiche.nom || avant) });
}
const actifs = (l, garde) => S[l].filter(x => !x.off || x.id === garde);
function pcPar() {
  const c = PAR[ui.par] ? ui.par : "clients", bt = PAR[c][1]; const tabs = `<nav class="cf-onglets" aria-label="Paramètres">${Object.entries(PAR).map(([k, [lib]]) => `<a href="#" data-act="parl" data-v="${k}" ${k === c ? 'aria-current="page"' : ""}>${lib}</a>`).join("")}</nav>`;
  const tete = `<div class="cf-barre"><h1>Paramètres</h1>${bt ? `<div class="cf-actions"><button class="btn p" data-act="${c === "habs" ? "hab" : c === "imps" ? "imp" : "par"}" data-id="nouveau">${bt}</button></div>` : ""}</div>${tabs}`; if (c === "habs") return tete + corpsHabs(); if (c === "imps") return tete + corpsImps(); if (c === "cartons") return tete + parCartons();
  const l = S[c].slice().sort((a, b) => !!a.off - !!b.off || (c === "cuvees" ? 0 : a.nom.localeCompare(b.nom))), s = ui.parId === "nouveau" ? { id: "", nom: "" } : l.find(x => x.id === ui.parId);
  const T = { clients: ["Client", "Ville", "Mail"], cuvees: ["Vin", "Couleur"], types: ["Type de carton", "Bouteilles"], transp: ["Transporteur"] }[c], R = { clients: x => [x.ville + (adressesDe(x).length > 1 ? ` (${adressesDe(x).length} adresses)` : ""), x.email], cuvees: x => [NOM_COUL[x.coul]], types: x => [x.q], transp: () => [] }[c];
  const ch = (n, lib, v, plus = "") => `<label class="cf-label">${lib}<input name="${n}" value="${esc(v ?? "")}" ${plus || 'type="text"'}></label>`, cx = (n, lib, v) => `<label class="cx"><input type="checkbox" name="${n}" ${v ? "checked" : ""}> ${lib}</label>`;
  const F = !s ? "" : ch("nom", "Nom", s.nom, 'type="text" required') + (c === "clients" ? blocAdresses(s) + ch("email", "Mail", s.email, 'type="email"') + cx("hab", "Client régulier, servi sur la réserve", s.hab) + cx("pro", "Professionnel", s.pro) : c === "cuvees" ? ch("mill", "Millésime", s.mill, 'type="number" min="1990" max="2100" required') + `<label class="cf-label">Bouteille<select name="cl">${Object.entries(NOM_CL).map(([k, v]) => `<option value="${k}" ${+k === +(s.cl || 75) ? "selected" : ""}>${v}</option>`).join("")}</select></label><label class="cf-label">Couleur<select name="coul">${Object.entries(NOM_COUL).map(([k, v]) => `<option value="${k}" ${k === s.coul ? "selected" : ""}>${v}</option>`).join("")}</select></label>` + ch("kg", "Poids d'une bouteille pleine (kg)", s.kg || 1.3, 'type="number" min="0.5" max="5" step="0.05"') : c === "types" ? `<label class="cf-label">Bouteilles par carton<select name="q">${FORMATS.map(q => `<option value="${q}" ${q === +(s.q || 6) ? "selected" : ""}>${q}</option>`).join("")}</select></label>` : "");
  return `${tete}<div class="corps"><div class="liste"><table class="cf-tableau"><thead><tr>${T.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${l.map(x => `<tr data-act="par" data-id="${esc(x.id)}" ${s === x ? 'aria-selected="true"' : ""} ${x.off ? 'style="opacity:.55"' : ""}><td class="cf-principal wrap">${esc(x.nom)}${c === "cuvees" ? " " + x.mill : ""}${x.off ? " (retiré)" : ""}</td>${R(x).map(y => `<td class="wrap">${esc(y || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <section class="cf-detail">${s ? `<h2>${s.id ? esc(s.nom) : bt.replace("Ajouter un ", "Nouveau ")}</h2><form data-parform="${esc(s.id)}" data-liste="${c}" class="fhab">${F}<div class="actions"><button class="btn p">Enregistrer</button>${s.id ? `<button type="button" class="btn" data-act="paroff" data-id="${esc(s.id)}" data-v="${c}">${s.off ? "Remettre dans la liste" : "Retirer de la liste"}</button>` : ""}</div></form>` : `<h2>${PAR[c][0]}</h2><p class="muted">Choisissez une ligne pour la modifier.</p>`}</section></div>`;
}
/* Le type de carton d'une ligne : celui choisi au bureau, sinon celui qui va avec la contenance (« 24 demi » pour les demies) */
function typeDe(l) {
  const q = +l.carton || 6, choisi = S.types.find(x => x.id === l.type && +x.q === q); if (choisi) return choisi;
  const t = S.types.filter(x => !x.off && +x.q === q), demi = +cuv(l.cuvee).cl === 37.5;
  return (demi && t.find(x => /demi/i.test(x.nom))) || t.find(x => /^\d+$/.test(x.nom)) || t[0] || { id: "", nom: String(q), q };
}
/* Un nom fait d'un seul chiffre se lit mal seul : « Carton 12 » */
const nomType = t => /^\d+$/.test(t.nom) ? `Carton ${t.nom}` : t.nom;
const optTypes = sel => actifs("types", sel).map(t => `<option value="${esc(t.id)}" ${t.id === sel ? "selected" : ""}>${esc(nomType(t))}</option>`).join("");
const NOM_CL = { 75: "75 cl", 37.5: "Demi, 37,5 cl", 150: "Magnum, 150 cl" };
const NOM_COUL = { blanc: "Blanc", rouge: "Rouge", rose: "Rosé" };
function parCartons() {
  const R = S.reglages, d = x => `${nb1(x.L)} × ${nb1(x.l)} × ${nb1(x.h)} cm`; const L = [...FORMATS.map(q => [`Carton de ${q}`, d(R.cartons[q])]), ["Palette, hauteur chargée comprise", d(R.palette)], ["Poids maximal d'une palette", `${R.palette.kg} kg`], ["Toujours en vrac", `Moins de ${R.palMin} cartons`]];
  return `<div class="liste"><table class="cf-tableau"><thead><tr><th>Élément</th><th>Valeur</th></tr></thead><tbody>${L.map(([a, b]) => `<tr data-act="dims"><td class="cf-principal">${a}</td><td>${b}</td></tr>`).join("")}</tbody></table><form class="cherche" data-seuil style="padding:18px var(--espace-7)"><label>Donner un lot à partir de (bouteilles)<input type="number" min="1" id="seuilLot" value="${R.lotMin}"></label><button class="btn">Enregistrer</button></form></div>`;
}
const nb1 = v => (+v).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
document.addEventListener("submit", e => {
  const f = e.target; if (f.dataset.parform === undefined) return; e.preventDefault(); const c = f.dataset.liste, v = k => f.elements[k].value.trim(), id = f.dataset.parform || c.charAt(0) + uid(); if (!v("nom")) return;
  if (S[c].some(x => x.id !== id && x.nom.toLowerCase() === v("nom").toLowerCase() && (c !== "cuvees" || x.mill === +v("mill")))) { toast(`${v("nom")} est déjà dans la liste`); return; }
  const fiche = { id, nom: v("nom"), ...(c === "clients" ? { ...(a => ({ ville: a.length ? a[0].ville : "", adresses: a }))([...f.querySelectorAll('[name="adr"]')].map(x => adrLire(x.value)).filter(Boolean)), email: v("email"), hab: f.elements.hab.checked, pro: f.elements.pro.checked } : c === "cuvees" ? { mill: +v("mill"), coul: v("coul"), cl: +v("cl") || 75, kg: +v("kg") || 1.3 } : c === "types" ? { q: +v("q") || 6 } : {}) }; emit("par", { liste: c, fiche }); ui.parId = id; render(true); toast("Enregistré");
});
