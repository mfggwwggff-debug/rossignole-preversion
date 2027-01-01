/* Tags NFC des cuves (demande du 30/12/2026).
   Chaque tag porte un lien « cave.html#/tag?n=12 » : un numéro, pas le nom d'une cuve. Le logiciel retient quelle cuve porte quel numéro (S.tags),
   on colle donc n'importe quel tag, on le scanne et on touche la cuve. La page ouverte reprend la fiche et les saisies de l'écran de la cuverie.
   Le partage entre appareils des mesures, états, transferts, produits et tags est en bas du fichier. */
"use strict";
const TG = { n: null, app: "S", choix: null, changer: false, vue: "", delai: 0 };
const numTag = n => String(n).padStart(3, "0");
const tagsCave = () => S.tags || (S.tags = {});
const tagDe = id => Object.keys(tagsCave()).find(n => tagsCave()[n] === id);
const lienTag = n => `${location.origin}${location.pathname}${salleCave !== "principale" ? "?salle=" + salleCave : ""}#/tag?n=${n}`;
const prochainTag = () => { let n = 1; while (tagsCave()[n]) n++; return n; };

/* ---------- Mouvements. La page est redessinée à chaque geste : une animation ne part que si la vue change (data-anim). ---------- */
const calmeTg = matchMedia("(prefers-reduced-motion: reduce)");
const ONDES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8.5a6 6 0 0 1 0 7"/><path d="M10 6a10 10 0 0 1 0 12"/><path d="M14 3.5a14 14 0 0 1 0 17"/></svg>';
const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="coche" pathLength="1" d="M4.5 12.5l5 5L19.5 7"/></svg>';
/* Le voile du scan (ou de la validation) couvre la page un instant puis s'efface vers le haut ; un toucher le passe. */
function voile(titre, sous, teinte, ok) {
  document.querySelectorAll(".tg-voile").forEach(v => v.remove());
  const v = document.createElement("div"); v.className = "tg-voile" + (ok ? " ok" : ""); v.setAttribute("aria-hidden", "true"); v.style.setProperty("--teinte", teinte || "#D9A7B0");
  v.innerHTML = `<div class="tg-rond"><i></i><i></i><i></i>${ok ? COCHE : ONDES}</div><b>${esc(titre)}</b><span>${esc(sous)}</span>`;
  v.addEventListener("click", () => v.remove()); v.addEventListener("animationend", ev => { if (ev.target === v) v.remove(); }); document.body.appendChild(v); setTimeout(() => v.remove(), 1600);
  TG.delai = calmeTg.matches ? 0 : ok ? 800 : 680;
}
window.addEventListener("hashchange", () => { if (!/^#\/(tag|saisie)/.test(location.hash)) Object.assign(TG, { n: null, vue: "" }); });

/* ---------- La page ouverte par un scan ---------- */
function rendreTag(q) {
  const n = +q.get("n") || null, id = n ? tagsCave()[n] : q.get("c"), c = id && cuveParId(id), cle = n ? "n" + n : "c" + id;
  const scan = TG.n !== cle;
  if (scan) { Object.assign(TG, { n: cle, vue: "", choix: null, changer: false, app: c ? c.app : S.app }); Object.assign(EC, { sel: null, mode: "fiche", err: "" }); }
  const avis = ui.flash.splice(0).slice(-1)[0], toast = avis ? `<p class="ec-avis ${avis.cat === "erreur" ? "non" : ""}" role="status">${avis.txt}</p>` : "";
  let corps;
  if (!c || TG.changer) corps = n ? choixCuve(n, c) : `<div class="ec-f"><h2>Cuve introuvable</h2><a class="tg-lien" href="${lien("cuverie")}">Voir la cuverie</a></div>`;
  else {
    S.app = c.app; if (EC.sel !== c.id) Object.assign(EC, { sel: c.id, mode: "fiche" });
    if (!EC.qui && !affichage()) EC.qui = Domaine.utilisateur().nom;
    const e = ETAT.E[c.id];
    if (EC.mode === "etat" && !(e.vol > 0)) EC.mode = "fiche";
    const dernieres = S.operations.filter(o => o.statut === "actif" && cuvesOp(o).includes(c.id)).sort(ordreOps).slice(-4).reverse();
    corps = `<div class="ec-f">${EC.mode === "mesure" ? mesureEc(c) : EC.mode === "apport" ? apportEc(c) : EC.mode === "etat" ? etatEc(c) : EC.mode === "actions" ? actionsEc(c) : `${ficheEc(c)}
      <section class="tg-hist"><h3>Dernières opérations</h3>${dernieres.map(o => `<p><b>${esc(TYPES[o.type])}</b> <span>${dateC(o.date)}${o.qui ? `, ${esc(o.qui)}` : ""}</span><br>${resumeOp(o)}</p>`).join("") || "<p>Aucune.</p>"}</section>`}</div>`;
  }
  const vue = !c || TG.changer ? TG.choix ? "confirme" : "choix-" + TG.app : EC.mode, avant = TG.vue; TG.vue = vue;
  if (scan) { const e = c && ETAT.E[c.id]; voile(c ? "Cuve " + c.nom : "Tag " + numTag(n || 0), c ? (e.vol > 0 ? nomOuLot(e) : "Vide") : "Nouveau tag", e && e.vol > 0 ? (VINS[e.couleur] || [])[0] : "", false); }
  const anim = vue === avant ? "" : vue === "fiche" ? (avant === "mesure" || avant === "etat" ? "retour" : "fiche") : vue.startsWith("choix") ? (avant.startsWith("choix") ? "appellation" : "choix") : "panneau";
  const delai = TG.delai; TG.delai = 0;
  if (anim === "panneau" || anim === "retour") window.scrollTo(0, 0);
  document.getElementById("app").innerHTML = `<div class="ec tg" data-anim="${anim}" style="--delai:${delai}ms"><header class="tg-tete"><span>${c ? `${esc(APP[c.app])}, ${esc(c.loc)}` : "Cave"}</span>${n ? `<span>Tag ${numTag(n)}</span>` : ""}</header><aside>${corps}</aside>
    <footer class="tg-pied"><a href="${lien("cuverie", c ? { cuve: c.id } : null)}">Ouvrir Cave</a>${c && n && !TG.changer ? `<button type="button" data-tg="changer">Changer la cuve du tag</button>` : ""}</footer>${toast}</div>`;
  const vol = c && vue === "fiche" && document.querySelector(".ec.tg .ec-vol"), e = c && ETAT.E[c.id];
  if (vol && e.vol > 0 && c.cap) vol.insertAdjacentHTML("afterend", `<div class="tg-niveau" style="--teinte:${(VINS[e.couleur] || ["#BDB6A9"])[0]};--n:${Math.min(1, e.vol / c.cap)}"><i></i></div>`);
  if (toast) setTimeout(() => { const a = document.querySelector(".ec-avis"); if (a) a.remove(); }, 4000);
  document.title = (c ? "Cuve " + c.nom : "Nouveau tag") + " — Cave, préversion";
}
/* Chaque cuve montre son niveau dans la couleur de son vin */
function boutonCuve(c, actuelle) {
  const e = ETAT.E[c.id], plein = e.vol > 0, part = plein ? c.cap ? Math.min(1, e.vol / c.cap) : .6 : 0;
  return `<button type="button" data-tg="cuve" data-v="${esc(c.id)}" aria-pressed="${!!actuelle && actuelle.id === c.id}" style="--i:${Math.min(20, rangTg++)}${plein ? `;--teinte:${(VINS[e.couleur] || ["#BDB6A9"])[0]};--n:${part}` : ""}"><u></u><b>${esc(c.nom)}</b>${tagDe(c.id) ? `<i>tag ${numTag(tagDe(c.id))}</i>` : ""}</button>`;
}
let rangTg = 0, attenteTg = false;
function choixCuve(n, actuelle) {
  rangTg = 0;
  if (TG.choix) { const c = cuveParId(TG.choix), autre = tagDe(c.id);
    return `<div class="ec-f"><header><div><h2>Tag ${numTag(n)} sur la cuve ${esc(c.nom)} ?</h2><p>${esc(APP[c.app])}, ${esc(c.loc)}</p></div></header>${autre && +autre !== n ? `<p class="ec-mq">Cette cuve porte déjà le tag ${numTag(autre)}, qui sera libéré.</p>` : ""}<button type="button" class="p tg-oui" data-tg="poser">Oui, c'est cette cuve</button><button type="button" data-tg="retour">Choisir une autre cuve</button></div>`; }
  const l = cuvesApp(TG.app).slice().sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true })), lieux = [...new Set(l.map(c => c.loc))];
  return `<div class="ec-f"><header><div><h2>Tag ${numTag(n)}</h2><p>${actuelle ? `Actuellement sur la cuve ${esc(actuelle.nom)}. Touchez la nouvelle cuve.` : "Ce tag n'est pas encore attribué. Touchez la cuve sur laquelle vous le collez."}</p></div></header>
    <div class="tg-app" data-app="${TG.app}" role="group" aria-label="Appellation">${Object.entries(APP).map(([k, v]) => `<button type="button" data-tg="app" data-v="${k}" aria-pressed="${TG.app === k}">${v}</button>`).join("")}</div>
    <div class="tg-grilles">${lieux.map(lieu => `<h3>${esc(lieu)}</h3><div class="tg-cuves">${l.filter(c => c.loc === lieu).map(c => boutonCuve(c, actuelle)).join("")}</div>`).join("")}</div>
    ${actuelle ? `<button type="button" data-tg="garder">Annuler</button>` : ""}</div>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-tg]"); if (!b || attenteTg) return; const a = b.dataset.tg, v = b.dataset.v, { q } = route(), n = +q.get("n") || null;
  if (a === "app") TG.app = v; else if (a === "cuve") { /* la cuve touchée se colore avant de passer à la confirmation */
    b.parentNode.parentNode.querySelectorAll('[aria-pressed="true"]').forEach(x => x.setAttribute("aria-pressed", "false")); b.setAttribute("aria-pressed", "true"); attenteTg = true;
    setTimeout(() => { attenteTg = false; if (route().page !== "tag") return; TG.choix = v; window.scrollTo(0, 0); rendre(); }, 320); return; } else if (a === "retour") TG.choix = null;
  else if (a === "changer") { TG.changer = true; window.scrollTo(0, 0); } else if (a === "garder") TG.changer = false;
  else if (a === "poser" && n) { poserTag(n, TG.choix); voile(`Cuve ${nomCuve(TG.choix)}`, `Tag ${numTag(n)} posé`, "#9CCB6B", true); Object.assign(TG, { choix: null, changer: false }); window.scrollTo(0, 0); }
  else if (a === "retirer") { if (!confirm(`Retirer le tag ${numTag(v)} de la cuve ${nomCuve(tagsCave()[v])} ?`)) return; poserTag(+v, null); flash(`Tag ${numTag(v)} retiré.`); }
  else if (a === "copier") { const t = lienTag(prochainTag()); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { flash("Lien copié."); rendre(); }, () => { flash("Copie impossible : sélectionnez le lien à la main.", "erreur"); rendre(); }); return; }
  else if (a === "ecrire") { const k = prochainTag(); flash(`Approchez le tag ${numTag(k)} du téléphone.`); rendre(); new NDEFReader().write({ records: [{ recordType: "url", data: lienTag(k) }] }).then(() => { flash(`Tag écrit. Collez-le, puis scannez-le pour choisir sa cuve.`); rendre(); }, () => { flash("Le tag n'a pas été écrit. Vérifiez que le NFC est activé et réessayez.", "erreur"); rendre(); }); return; }
  rendre();
});
function poserTag(n, id) {
  const t = tagsCave(); if (id) { const autre = tagDe(id); if (autre && +autre !== n) { delete t[autre]; partager({ k: "tag", n: +autre, cuve: null }); } t[n] = id; } else delete t[n];
  partager({ k: "tag", n, cuve: id || null }); sauver();
}

/* ---------- Paramètres › Tags NFC ---------- */
function parTags() {
  const l = [...cuvesApp("S"), ...cuvesApp("M")], poses = l.filter(c => tagDe(c.id)).length, n = prochainTag();
  return `<div class="zone"><div class="principal"><div class="tg-ajout"><h2>Ajouter un tag</h2>
    <ol><li>Écrire ce lien sur un tag vierge (une seule fois par tag).<code>${esc(lienTag(n))}</code><span class="cf-actions"><button type="button" class="cf-btn" data-tg="copier">Copier le lien</button>${"NDEFReader" in window ? `<button type="button" class="cf-btn cf-btn-principal" data-tg="ecrire">Écrire sur le tag</button>` : ""}<a class="cf-btn" href="${lien("tag", { n })}">Simuler le scan</a></span></li>
    <li>Coller le tag sur la cuve.</li><li>Le scanner avec le téléphone et toucher la cuve. C'est fini.</li></ol>
    <p class="texte-3">Sur iPhone, le lien s'écrit avec une application gratuite comme NFC Tools. Sur Android avec Chrome, le bouton « Écrire sur le tag » apparaît ici.</p></div>
    <p class="tg-compte">${poses} cuve${poses > 1 ? "s" : ""} sur ${l.length} avec un tag</p>
    <table class="cf-tableau"><thead><tr><th>Cuve</th><th>Emplacement</th><th>Tag</th><th></th></tr></thead><tbody>${l.sort((a, b) => !tagDe(a.id) - !tagDe(b.id)).map(c => { const t = tagDe(c.id); return `<tr><td class="cf-principal">${esc(c.nom)}</td><td>${esc(APP[c.app])}, ${esc(c.loc)}</td><td>${t ? numTag(t) : "—"}</td><td><a class="cf-btn" href="${lien("tag", t ? { n: t } : { c: c.id })}">Voir la fiche</a>${t ? ` <button type="button" class="cf-btn" data-tg="retirer" data-v="${t}">Retirer</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>`;
}

/* ---------- Partage entre appareils (préversion) : même service public que Commandes (ntfy.sh, gardé environ 12 h).
   Sont partagés : mesures, changements d'état, transferts, produits ajoutés, leurs annulations et les tags,
   ainsi que le stock de départ et la remise à zéro de la cuverie. */
const salleCave = ((new URLSearchParams(location.search).get("salle") || "principale").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24)) || "principale";
const CANAL = "https://ntfy.sh/rossignole-cave-m8x4-" + salleCave, FILE = "cf-cave-out-" + salleCave, DEPUIS = "domaine-cave-depuis";
const PARTAGES = ["mesure", "etat", "transfert", "apport"];
const uidOp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
let sortie = (() => { try { return JSON.parse(localStorage.getItem(FILE)) || []; } catch (e) { return []; } })(), envoi = false, pret = false;
const garderSortie = () => { try { localStorage.setItem(FILE, JSON.stringify(sortie)); } catch (e) { /* stockage indisponible */ } };
function partager(m) { sortie.push({ ...m, id: uidOp(), t: Date.now() }); garderSortie(); envoyer(); }
async function envoyer() {
  if (envoi) return; envoi = true;
  try { while (sortie.length) { const r = await fetch(CANAL, { method: "POST", body: JSON.stringify(sortie[0]) }); if (!r.ok) throw new Error(r.status); sortie.shift(); garderSortie(); } envoi = false; }
  catch (e) { setTimeout(() => { envoi = false; envoyer(); }, 15000); }
}
/* Appelé à chaque enregistrement de Cave : part ce qui est nouveau depuis l'ouverture de la page */
function partagerSaisies() {
  if (!pret) return;
  S.operations.forEach(o => {
    if (!o.u) { o.u = uidOp(); if (PARTAGES.includes(o.type) || o.motif === "Stock initial") partager({ k: "op", op: o }); else o.u = "local"; }
    else if (o.statut === "annule" && !o.ua && o.u !== "local") { o.ua = 1; partager({ k: "annule", u: o.u, par: o.annule_par || "", motif: o.motif_annulation || "" }); }
  });
}
const cuveOk = id => typeof id === "string" && !!cuveParId(id);
const avantOk = l => l === undefined || (Array.isArray(l) && l.every(a => a && typeof a.action === "string" && typeof a.texte === "string" && /^(\d{4}-\d\d-\d\d)?$/.test(a.date)));
const stockOk = o => o.type === "entree" && o.motif === "Stock initial" && cuveOk(o.cuve) && o.vol > 0 && typeof o.origine === "string" && (o.venu === undefined || (Array.isArray(o.venu) && o.venu.every(cuveOk))) && avantOk(o.avant);
const opOk = o => o && (PARTAGES.includes(o.type) || stockOk(o)) && typeof o.u === "string" && /^\d{4}-\d\d-\d\d$/.test(o.date) && (o.type === "transfert" ? Array.isArray(o.lignes) && o.lignes.every(l => cuveOk(l.de) && cuveOk(l.vers) && l.vol > 0)
  : o.type === "entree" ? stockOk(o) : o.type === "apport" ? Array.isArray(o.cuves) && o.cuves.every(cuveOk) : cuveOk(o.cuve) && ["densite", "temp", "tchap", "remontage"].every(k => o[k] === undefined || o[k] === null || Number.isFinite(o[k])));
function recevoir(m) {
  let depuis = 0; try { depuis = +localStorage.getItem(DEPUIS) || 0; } catch (e) { /* rien */ }
  if (!m || !(m.t > depuis)) return;
  const recent = Date.now() - m.t < 60000; let txt = "";
  if (m.k === "op" && opOk(m.op) && !S.operations.some(o => o.u === m.op.u)) {
    const o = { ...m.op, id: nouvelId(S.operations), statut: "actif" }; delete o.ua; delete o.rang; delete o.corrige;
    const orig = o.corrige_u && S.operations.find(x => x.u === o.corrige_u); if (orig) Object.assign(o, { rang: orig.rang || orig.id, corrige: orig.id });
    const test = calculerEtat([...S.operations, o]); if (test.anomalies.length > calculerEtat().anomalies.length) return;
    S.operations.push(o); txt = `Reçu${o.qui ? " de " + esc(o.qui) : ""} : ${resumeOp(o)}`;
  } else if (m.k === "annule") { const o = S.operations.find(x => x.u === m.u && x.statut === "actif"); if (!o) return; Object.assign(o, { statut: "annule", ua: 1, annule_par: m.par, motif_annulation: m.motif, annule_le: maintenant() }); }
  else if (m.k === "tag" && Number.isInteger(m.n) && m.n > 0 && (m.cuve === null || cuveOk(m.cuve))) { const t = tagsCave(); if ((t[m.n] || null) === m.cuve) return; if (m.cuve) t[m.n] = m.cuve; else delete t[m.n]; }
  else if (m.k === "zero") {
    if (!garderSauvegarde(String(m.qui || ""))) return; pret = false; viderCave(); pret = true; try { localStorage.setItem(DEPUIS, m.t); } catch (e) { /* rien */ }
    txt = `Cuverie remise à zéro${m.qui ? " par " + esc(m.qui) : ""}.`;
  }
  else return;
  pret = false; sauver(); pret = true;
  if (recent && txt) flash(txt);
  /* On ne redessine pas un formulaire en cours de saisie */
  if (["ecran", "tag", "cuverie", "journal", "fermentations", "referentiels"].includes(route().page) && !document.activeElement.matches("input, select, textarea")) rendre();
}
function brancherPartage() {
  S.operations.forEach(o => { if (!o.u) o.u = "local"; }); sauver(); pret = true; envoyer(); window.addEventListener("online", envoyer);
  if (!("EventSource" in window)) return;
  const sain = (k, v) => typeof v === "string" ? v.replace(/[<>]/g, "").replace(/"/g, "”") : v; /* le canal est public */
  new EventSource(CANAL + "/sse?since=all").onmessage = ev => { try { const m = JSON.parse(ev.data); if (m.event === "message") recevoir(JSON.parse(m.message, sain)); } catch (e) { /* message illisible */ } };
}
