/* Accueil commun : ce qui attend dans chaque logiciel, et la recherche par numéro de lot. */
"use strict";
Domaine.barre(null);
const { esc } = Domaine; let u = Domaine.utilisateur();
const lire = (cle, defaut) => { try { const d = JSON.parse(localStorage.getItem(cle)); if (d && d.version === defaut.version) return d; } catch (e) { /* jamais ouvert ici */ } return defaut; };
const V = lire("cf-vigne-v1", DONNEES_VIGNE), C = lire("cf-cave-v1", DONNEES_CAVE);
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const dateL = iso => { if (!iso) return ""; const [y, m, j] = iso.split("-").map(Number); return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${y}`; };
const nb = (v, d = 0) => Number(v || 0).toLocaleString("fr-FR", { maximumFractionDigits: d });
const nomCuve = id => (C.cuves.find(c => c.id === id || c.nom === id) || {}).nom || String(id).replace(/^[SM]:/, "");
const lienLot = n => `<a href="#/lot?n=${encodeURIComponent(n)}">${esc(n)}</a>`;

function faits() {
  const D = Domaine.relire(); const signales = (V.signalements || []).filter(x => x.statut !== "regle").length; const t = V.travaux, enCours = t.filter(x => x.statut === "encours").length, prevus = t.filter(x => x.statut === "prevu").length;
  const imm = D.tracteurs.filter(x => x.immobilise).length, pieces = D.pieces.filter(p => p.qte <= p.seuil).length, vend = D.apports.filter(a => a.statut === "attente").length, an = String(new Date().getFullYear()), mises = D.mises.filter(m => m.date.startsWith(an)).length, r = D.resume;
  const li = (n, un, pl, url) => `<li><a href="${url}"><b>${n}</b> ${n > 1 ? pl : un}</a></li>`;
  return {
    vigne: ["#7E9A5A", li(enCours, "travail en cours", "travaux en cours", "vigne.html#/travaux?o=encours") + li(prevus, "prévu", "prévus", "vigne.html#/travaux?o=prevu") + (signales ? li(signales, "signalement", "signalements", "vigne.html#/signalements") : "") + li(V.parcelles.filter(p => p.actif).length, "parcelle", "parcelles", "vigne.html#/parcelles")],
    atelier: ["#7C93A6", li(D.tracteurs.length, "engin", "engins", "atelier.html#/garage") + li(imm, "immobilisé", "immobilisés", "atelier.html#/garage") + li(pieces, "pièce à commander", "pièces à commander", "atelier.html#/pieces")],
    cave: ["#A35464", li(vend, "vendange à encuver", "vendanges à encuver", "cave.html#/vendanges") + li(mises, "mise cette année", "mises cette année", "cave.html#/mises") + li(C.cuves.filter(c => c.actif && !c.genre).length, "cuve", "cuves", "cave.html#/cuverie")],
    commandes: ["#D3A072", u.tablette ? li(r.etiquetage, "commande à préparer", "commandes à préparer", "commandes.html#tab") : li(r.etiquetage, "à l'étiquetage", "à l'étiquetage", "commandes.html#pc") + li(r.pretes, "prête à enlever", "prêtes à enlever", "commandes.html#pc")],
  };
}
/* Lot de commande → mise → cuves → parcelles → traitements */
function traitementsDe(noms, app, mill) {
  const ap = app === "S" ? "SANCERRE" : "MENETOU-SALON"; const deb = `${mill - 1}-11-01`, fin = `${mill}-10-31`; const l = [];
  V.traitements.filter(t => t.statut === "actif" && t.date >= deb && t.date <= fin).forEach(t => { const p = t.parcelles.filter(x => noms.includes(x.parcelle_nom) && x.appellation === ap); if (p.length) l.push({ t, p }); });
  return l.sort((a, b) => a.t.date.localeCompare(b.t.date));
}
function blocMise(m) {
  if (m.inconnue) return `<section class="etape"><h3>Mise ${esc(m.num)}</h3><p>Cette mise n'est pas connue sur cet appareil.</p></section>`;
  const tot = m.compo.reduce((a, c) => a + c[1], 0) || 1, mill = +(m.lib.match(/(\d{4})$/) || [])[1]; const noms = m.compo.flatMap(c => c[0].split(" + ")); const tr = mill && noms.length ? traitementsDe(noms, m.app, mill) : []; const op = m.op && C.operations.find(o => o.id === m.op);
  return `<section class="etape"><h3>Mise en bouteille<small>${dateL(m.date)}</small></h3><div><p><strong>${esc(m.num)}</strong>, ${esc(m.lib)}</p><p>${nb(m.bouteilles)} bouteilles, ${nb(m.vol, 2)} hL${m.exemple ? " (exemple inventé)" : ""}</p>${op && op.statut === "annule" ? `<p class="err">Cette mise a été annulée dans Cave.</p>` : ""}</div></section>
    <section class="etape"><h3>Cuves</h3><p>${m.cuves.length ? m.cuves.map(c => `<strong>${esc(nomCuve(c))}</strong>`).join(", ") : "Non renseignées pour cette mise."}${m.op && u.apps.includes("cave") ? ` · <a href="cave.html#/journal?id=${m.op}">voir au journal de cave</a>` : ""}</p></section>
    <section class="etape"><h3>Parcelles</h3>${noms.length ? `<table><tbody>${m.compo.flatMap(([g, v]) => g.split(" + ").map((n, i, l) => [n, v, l.length, i])).map(([n, v, k, i]) => { const p = V.parcelles.find(x => x.nom === n && x.appellation === (m.app === "S" ? "SANCERRE" : "MENETOU-SALON")); return `<tr><td><strong>${esc(Domaine.titre(n))}</strong></td><td>${p ? `${esc(p.cepage || "")}, ${esc(Domaine.titre(p.commune || p.ilot || ""))}` : ""}</td>${k === 1 ? `<td class="n">${nb(v / tot * 100)} %</td>` : i ? "" : `<td class="n" rowspan="${k}">${nb(v / tot * 100)} % à elles ${k}</td>`}</tr>`; }).join("")}</tbody></table>` : `<p>Non renseignées pour cette mise.</p>`}</section>
    <section class="etape"><h3>Traitements${mill ? `<small>millésime ${mill}</small>` : ""}</h3><div>${tr.length ? `<p>${tr.length} traitement${tr.length > 1 ? "s" : ""} sur ces parcelles.</p><details ${tr.length < 7 ? "open" : ""}><summary>Voir la liste</summary><div class="defile"><table><thead><tr><th>Date</th><th>Produits</th><th>Parcelles</th></tr></thead><tbody>${tr.map(({ t, p }) => `<tr><td>${u.apps.includes("vigne") ? `<a href="vigne.html#/traitements?annee=${t.date.slice(0, 4)}&id=${t.id}">${dateL(t.date)}</a>` : dateL(t.date)}</td><td>${esc(t.produits.map(x => x.produit_nom).join(", "))}</td><td>${esc(p.map(x => Domaine.titre(x.parcelle_nom)).join(", "))}</td></tr>`).join("")}</tbody></table></div></details>` : `<p>${noms.length && mill ? "Aucun traitement trouvé dans les cahiers pour ce millésime." : "Impossible à retrouver sans les parcelles."}</p>`}</div></section>`;
}
function trace(q) {
  const r = Domaine.chercherLot(q); const cmd = !r && Domaine.d.lots.find(l => String(l.commande) === q.trim()); const x = cmd ? Domaine.chercherLot(cmd.num) : r;
  if (!x) return `<p class="err" role="alert">Aucun lot « ${esc(q)} ». Vérifiez le numéro sur le carton ou la bouteille.</p>`;
  if (x.type === "commande") return `<div class="trace"><section class="etape"><h3>Commande<small>${dateL(x.lot.date)}</small></h3><div><p><strong>Lot ${esc(x.lot.num)}</strong>, commande ${esc(x.lot.commande)}, ${esc(x.lot.client)}</p><table><tbody>${x.lot.lignes.map(l => `<tr><td>${esc(l.cuvee)}</td><td class="n">${nb(l.qte)} bouteilles</td><td>${l.mises.map(lienLot).join(", ") || "mise non indiquée"}${l.box ? `, box ${l.box.map(b => String(b.split("/").pop()).padStart(2, "0")).sort().join(", ")}` : ""}</td></tr>`).join("")}</tbody></table></div></section>${x.mises.map(blocMise).join("")}</div>`;
  return `<div class="trace">${blocMise(x.mise)}<section class="etape"><h3>Parti chez</h3><div>${x.lots.length ? `<table><tbody>${x.lots.map(l => `<tr><td>${lienLot(l.num)}</td><td>${esc(l.client)}</td><td class="n">${nb(l.lignes.filter(y => y.mises.includes(x.mise.num)).reduce((a, y) => a + y.qte, 0))} bouteilles</td></tr>`).join("")}</tbody></table>` : `<p>Aucun lot de commande pour cette mise.</p>`}${(b => b.length ? `<table><thead><tr><th>Box</th><th>Commande</th><th>Client</th></tr></thead><tbody>${b.map(y => `<tr><td>${String(y.n).padStart(2, "0")}</td><td>${esc(y.commande)}</td><td>${esc(y.client)}</td></tr>`).join("")}</tbody></table>` : "")((Domaine.d.box || []).filter(y => y.mise === x.mise.num).sort((a, c) => a.n - c.n))}</div></section></div>`;
}
/* Installer sur le téléphone : bouton sur Android, marche à suivre sur iPhone */
let invite = null; const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const blocInstaller = () => document.documentElement.classList.contains("appli") || !matchMedia("(pointer: coarse)").matches ? "" : `<section class="installer"><img src="img/app/icone-192.png" alt=""><div><h2>Installer l'application</h2>${invite ? `<p>L'icône s'ajoute à votre écran d'accueil.</p><button class="btn" id="installer">Installer</button>` : iphone ? `<ol><li>Touchez le bouton Partager de Safari (le carré avec une flèche).</li><li>Choisissez « Sur l'écran d'accueil ».</li><li>Touchez « Ajouter ».</li></ol>` : `<p>Ouvrez le menu de Chrome (les trois points), puis « Ajouter à l'écran d'accueil » ou « Installer l'application ».</p>`}</div></section>`;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; rendre(); }); window.addEventListener("appinstalled", () => { invite = null; rendre(); });
document.addEventListener("click", e => { if (e.target.id === "installer" && invite) { const i = invite; invite = null; i.prompt(); } });
/* Grappe, tracteur, cuve, carton */
const ICONES = {
  vigne: '<path d="M12 6.4V3c1.8-1.2 4-1.1 5.6.3-1.3 1.7-3.6 2.4-5.6 1.6"/><circle cx="8" cy="9" r="2.1"/><circle cx="12" cy="9" r="2.1"/><circle cx="16" cy="9" r="2.1"/><circle cx="10" cy="12.8" r="2.1"/><circle cx="14" cy="12.8" r="2.1"/><circle cx="12" cy="16.6" r="2.1"/>',
  atelier: '<circle cx="7.5" cy="15.5" r="4.5"/><circle cx="7.5" cy="15.5" r="1.4"/><circle cx="19" cy="17.5" r="2.5"/><path d="M12 16.5h4.5M5.5 11.4V5h6.2l1.8 5h5.2c1 0 1.8.8 1.8 1.8v3.6M4.5 5h8.2M16.8 10V6.4"/>',
  cave: '<path d="M6 7.2C6 5.6 8.6 4.4 12 4.4s6 1.2 6 2.8v10.6c0 .7-.5 1.2-1.2 1.2H7.2c-.7 0-1.2-.5-1.2-1.2zM8.4 19v2.2M15.6 19v2.2M12 4.4V2.6M10.4 2.6h3.2M6 10.6c2 1 4 -1 6 0s4 1 6 0"/><circle cx="12" cy="15.4" r="1.5"/>',
  commandes: '<path d="M3.5 8 12 3.8 20.5 8v8.6L12 20.8 3.5 16.6zM3.5 8 12 12.2 20.5 8M12 12.2v8.6M7.6 6l8.6 4.2v3.2"/>'
};
function choixEcran() {
  const e = Domaine.d.ecran;
  document.getElementById("page").innerHTML = `<div class="tete"><img src="img/logo.png" alt="Cherrier Frères — Sancerre, Menetou-Salon"><div><h1>Quel écran ici ?</h1><p>Cet appareil s'en souviendra et rouvrira toujours le même.</p></div></div>
    <div class="ecrans">${Object.entries(Domaine.ECRANS).map(([k, x]) => `<button type="button" data-ecran="${k}" ${k === e ? 'aria-current="true"' : ""}><small>${x.lieu}</small><strong>${x.nom}</strong><span>${x.dit}</span></button>`).join("")}</div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-ecran]"); if (!b) return; Domaine.modifier(d => { d.ecran = b.dataset.ecran; }); location.href = Domaine.ECRANS[b.dataset.ecran].url; });
function rendre() {
  u = Domaine.utilisateur();
  if (u.affichage) return choixEcran();
  if (location.hash === "#/admin") return espaceAdmin();
  const f = faits(); const [p, qs] = location.hash.replace(/^#\/?/, "").split("?"); const q = p === "lot" ? new URLSearchParams(qs).get("n") || "" : "";
  document.getElementById("page").innerHTML = `<div class="tete"><img src="img/logo.png" alt="Cherrier Frères — Sancerre, Menetou-Salon"><div><h1>Bonjour ${esc(u.nom)}</h1><p>${esc(u.role)}</p></div></div>
    <div class="apps">${u.apps.map(k => { const a = Domaine.APPS[k], url = u.tablette ? "commandes.html#tab" : a.url; return `<section class="app" style="--c:${f[k][0]}"><svg class="ico" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[k]}</svg><h2><a href="${url}">${a.nom}</a></h2><ul>${f[k][1]}</ul></section>`; }).join("")}</div>
    ${u.droit === "Administrateur" ? `<section class="admin-acces"><div><h2>Espace des admins</h2><p>Les personnes du domaine, leurs droits et les logiciels qu'elles ouvrent.</p></div><a class="btn b2" href="#/admin">Gérer les droits</a></section>` : ""}
    ${blocInstaller()}
    <section class="lot" id="lot"><h2>Retrouver un lot</h2><p>Tapez le numéro inscrit sur la bouteille ou le carton. On remonte jusqu'à la mise, aux cuves, aux parcelles et à leurs traitements.</p><form><input name="n" value="${esc(q)}" placeholder="Ex. : L26-021" aria-label="Numéro de lot" autocomplete="off"><button class="btn">Chercher</button></form><p class="essais">À essayer : ${lienLot("L26-021")} (une commande), ${lienLot("M26-01")} (une mise).</p>${q ? trace(q) : ""}</section><section class="affichage"><h2>Affichage</h2>${Mode.boutons()}</section>`;
  if (q) document.getElementById("lot").scrollIntoView();
}
document.addEventListener("submit", e => { if (!e.target.n) return; e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; const h = "#/lot?n=" + encodeURIComponent(n); if (location.hash === h) rendre(); else location.hash = h; });
document.addEventListener("click", e => { if (e.target.id !== "zero" || !confirm("Tout remettre à zéro ? Vos essais seront effacés. Les commandes le seront sur tous les appareils.")) return;
  const qui = u.id; Domaine.remettreAZero(); Domaine.modifier(d => { d.utilisateur = qui; });
  const ev = [{ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), t: Date.now(), d: "accueil", type: "reset", p: {} }]; try { localStorage.setItem("rossi2-ev-principale", JSON.stringify(ev)); localStorage.setItem("rossi2-out-principale", JSON.stringify(ev)); } catch (err) { /* stockage refusé */ }
  location.hash = ""; location.reload(); });
window.addEventListener("hashchange", rendre);
rendre();
