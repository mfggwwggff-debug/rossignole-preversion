/* Écran de la cuverie : déplacer les cuves du plan, comme les icônes d'un téléphone. Un appui long, les cuves tremblent,
   on les fait glisser, puis « Terminé ». Réservé aux administrateurs : sur l'écran partagé, un admin tape son code.
   Seules les cuves déplacées sont gardées (S.plan), dans les coordonnées du plan de la salle. */
"use strict";
const APPUI = 600;
let appui = null, traine = null;
/* La place d'une cuve : celle qu'on lui a donnée, sinon celle du plan d'origine */
const placeCuve = id => (EC.edit ? EC.edit.pos[id] : (S.plan || {})[id]) || null;
const estAdmin = () => Domaine.utilisateur().droit === "Administrateur";

function ouvrirEdition() {
  EC.edit = { pos: JSON.parse(JSON.stringify(S.plan || {})) }; EC.sel = null; EC.mode = "fiche"; rendre();
}
function fermerEdition(garder) {
  const e = EC.edit; if (!e) return; EC.edit = null;
  if (garder && JSON.stringify(e.pos) !== JSON.stringify(S.plan || {})) {
    S.plan = e.pos;
    if (sauver()) flash("Plan des cuves enregistré.");
  }
  rendre();
}
/* Sur l'écran « Affichage » : un administrateur touche son nom. La préversion n'a pas de codes ; la version installée en demande un. */
function demanderAdmin() {
  const l = Domaine.comptes().filter(p => p.droit === "Administrateur");
  const d = document.createElement("dialog"); d.className = "ec-dlg";
  d.innerHTML = `<form method="dialog"><h2>Déplacer les cuves</h2><p>Réservé aux administrateurs. Touchez votre nom.</p>
    <div class="ec-qui" role="group" aria-label="Administrateur">${l.map(p => `<button type="button" data-adm="${esc(p.id)}">${esc(p.nom)}</button>`).join("")}</div>
    <button value="annuler">Annuler</button></form>`;
  d.addEventListener("click", ev => { if (ev.target.closest("[data-adm]")) { d.close(); ouvrirEdition(); } });
  d.addEventListener("close", () => d.remove()); (document.querySelector(".sc.ec") || document.body).appendChild(d); d.showModal();
}

/* La barre qui remplace les emplacements pendant le déplacement */
const barreEdition = () => `<nav class="ec-edit-barre" aria-label="Déplacement des cuves"><p><b>${esc(EC.lieu)}</b> : faites glisser les cuves.</p><button type="button" data-plan="origine">Plan d'origine</button><button type="button" data-plan="annuler">Annuler</button><button type="button" data-plan="fini" class="fin">Terminé</button></nav>`;

document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-plan]"); if (!b || !EC.edit) return; const a = b.dataset.plan;
  if (a === "fini") fermerEdition(true); else if (a === "annuler") fermerEdition(false);
  else if (a === "origine") { if (confirm(`Remettre toutes les cuves de « ${EC.lieu} » à leur place d'origine ?`)) { cuvesEc(EC.lieu).forEach(c => delete EC.edit.pos[c.id]); rendre(); } }
});

const finAppui = () => { if (appui) clearTimeout(appui.t); appui = null; };
document.addEventListener("pointerdown", ev => {
  const c = ev.target.closest && ev.target.closest(".sc.ec .ec-salle .ec-c"); finAppui(); if (!c || ev.button) return;
  if (EC.edit) {
    ev.preventDefault(); const salle = c.parentNode, ech = salle.getBoundingClientRect().width / salle.offsetWidth || 1;
    traine = { c, id: ev.pointerId, x: ev.clientX, y: ev.clientY, g: c.offsetLeft, h: c.offsetTop, ech, salle, bouge: false };
    try { c.setPointerCapture(ev.pointerId); } catch (e) { /* doigt déjà levé */ }
    c.classList.add("prise"); return;
  }
  appui = { x: ev.clientX, y: ev.clientY, t: setTimeout(() => {
    appui = null; pousse = true; /* l'appui long n'ouvre pas la fiche */
    if (affichage()) demanderAdmin(); else if (estAdmin()) ouvrirEdition(); else { flash("Seul un administrateur peut déplacer les cuves.", "erreur"); rendre(); }
  }, APPUI) };
});
document.addEventListener("pointermove", ev => {
  if (appui && Math.hypot(ev.clientX - appui.x, ev.clientY - appui.y) > 12) finAppui();
  const t = traine; if (!t || ev.pointerId !== t.id) return;
  const x = Math.max(0, Math.min(t.salle.offsetWidth - t.c.offsetWidth, t.g + (ev.clientX - t.x) / t.ech)), y = Math.max(0, Math.min(t.salle.offsetHeight - t.c.offsetHeight, t.h + (ev.clientY - t.y) / t.ech));
  t.c.style.left = Math.round(x) + "px"; t.c.style.top = Math.round(y) + "px"; t.bouge = true;
});
const poserCuve = ev => {
  finAppui(); const t = traine; if (!t || ev.pointerId !== t.id) return; traine = null; t.c.classList.remove("prise");
  if (!t.bouge || !EC.edit || !t.c.isConnected) return;
  /* De l'écran vers les coordonnées du plan : le centre pour une cuve ronde, le coin pour une carrée */
  const P = SALLES[EC.lieu], sx = (t.salle.offsetWidth - 12) / P.w, sy = (t.salle.offsetHeight - 12) / P.h, carre = t.c.dataset.forme === "carre";
  const x = carre ? t.c.offsetLeft - 3 : t.c.offsetLeft + t.c.offsetWidth / 2, y = carre ? t.c.offsetTop : t.c.offsetTop + t.c.offsetHeight / 2;
  EC.edit.pos[t.c.dataset.v] = [Math.round(((x - 6) / sx + P.x0) * 10) / 10, Math.round((y - 6) / sy * 10) / 10];
};
document.addEventListener("pointerup", poserCuve); document.addEventListener("pointercancel", poserCuve);
document.addEventListener("contextmenu", ev => { if (ev.target.closest && ev.target.closest(".sc.ec .ec-salle")) ev.preventDefault(); });
