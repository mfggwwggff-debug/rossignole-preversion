/* Espace des admins : le tableau des personnes, de leurs droits et de leurs logiciels. Chaque changement est enregistré aussitôt.
   Préversion : sans mot de passe, et gardé sur cet appareil. */
"use strict";
let avisAdmin = { texte: "", refus: false };
function espaceAdmin() {
  const { esc, APPS, DROITS } = Domaine, moi = Domaine.utilisateur(), page = document.getElementById("page");
  if (moi.droit !== "Administrateur") { page.innerHTML = `<div class="admin"><h1>Espace des admins</h1><p>Réservé aux administrateurs. <a href="#/">Revenir à l'accueil</a></p></div>`; return; }
  const l = Domaine.personnes(), actifs = l.filter(p => p.actif), retires = l.filter(p => !p.actif);
  const coche = (p, k, nom, oui) => `<td class="c" data-t="${nom}"><label><input type="checkbox" data-champ="${k}" data-id="${p.id}" ${oui ? "checked" : ""} aria-label="${nom}, ${esc(p.nom)}"></label></td>`;
  const choix = (d, attr) => `<select ${attr}>${DROITS.map(x => `<option ${x === d ? "selected" : ""}>${x}</option>`).join("")}</select>`;
  page.innerHTML = `<div class="admin"><p class="retour"><a href="#/">‹ Accueil</a></p><h1>Espace des admins</h1>
    <p>Cochez les logiciels que chacun ouvre. « Opérateur » propose son nom sur les travaux et les entretiens. Dans la préversion, ces réglages restent sur cet appareil et il n'y a pas de mot de passe ; « Consultation » n'empêche pas encore de modifier.</p>
    <p class="avis ${avisAdmin.refus ? "err" : ""}" role="status">${esc(avisAdmin.texte)}</p>
    <table class="droits"><thead><tr><th>Nom</th><th>Rôle</th><th>Droits</th><th class="c">Opérateur</th>${Object.values(APPS).map(a => `<th class="c">${a.nom}</th>`).join("")}<th></th></tr></thead><tbody>
    ${actifs.map(p => `<tr><td class="nom"><input data-champ="nom" data-id="${p.id}" value="${esc(p.nom)}" maxlength="30" aria-label="Nom" autocomplete="off"></td>
      <td class="role" data-t="Rôle"><textarea data-champ="role" data-id="${p.id}" rows="2" maxlength="120" aria-label="Rôle, ${esc(p.nom)}">${esc(p.role)}</textarea></td>
      <td class="droit" data-t="Droits">${choix(p.droit, `data-champ="droit" data-id="${p.id}" aria-label="Droits, ${esc(p.nom)}"`)}</td>
      ${coche(p, "op", "Opérateur", p.op)}${Object.entries(APPS).map(([k, a]) => coche(p, "app:" + k, a.nom, p.apps.includes(k))).join("")}
      <td class="fin"><button type="button" class="lien" data-retirer="${p.id}">Retirer</button></td></tr>`).join("")}</tbody></table>
    <h2>Ajouter une personne</h2>
    <form class="ajout"><label>Nom<input name="nom" maxlength="30" autocomplete="off" required></label><label>Rôle<input name="role" maxlength="120" autocomplete="off"></label><label>Droits${choix("Consultation et édition", 'name="droit"')}</label><button class="btn">Ajouter</button></form>
    ${retires.length ? `<h2>Personnes retirées</h2><ul class="retires">${retires.map(p => `<li><span><b>${esc(p.nom)}</b>${p.role ? `, ${esc(p.role)}` : ""}</span><button type="button" class="lien" data-remettre="${p.id}">Remettre</button></li>`).join("")}</ul>` : ""}</div>`;
}
/* Enregistre, puis redessine en gardant la place du curseur */
function noterAdmin(id, f, dit) {
  const err = Domaine.personneNote(id, f); avisAdmin = { texte: err || dit, refus: !!err };
  setTimeout(() => {
    const a = document.activeElement, cle = a && a.dataset && a.dataset.champ ? `[data-champ="${a.dataset.champ}"][data-id="${a.dataset.id}"]` : "", y = scrollY;
    Domaine.barre(null); if (location.hash === "#/admin") { espaceAdmin(); scrollTo(0, y); const e = cle && document.querySelector(cle); if (e) e.focus({ preventScroll: true }); }
  }, 0);
  return err;
}
document.addEventListener("change", e => {
  const { champ, id } = e.target.dataset || {}; if (!champ) return; const p = Domaine.personnes().find(x => x.id === id); if (!p) return;
  let f;
  if (champ.startsWith("app:")) { const k = champ.slice(4); f = { apps: Object.keys(Domaine.APPS).filter(x => x === k ? e.target.checked : p.apps.includes(x)) }; }
  else f = { [champ]: champ === "op" ? e.target.checked : e.target.value.trim() };
  noterAdmin(id, f, `Enregistré pour ${champ === "nom" ? f.nom : p.nom}.`);
});
document.addEventListener("click", e => {
  const r = e.target.closest("[data-retirer]"), m = e.target.closest("[data-remettre]"); if (!r && !m) return;
  const id = r ? r.dataset.retirer : m.dataset.remettre, p = Domaine.personnes().find(x => x.id === id); if (!p) return;
  if (r && !confirm(`Retirer ${p.nom} ? Son nom ne sera plus proposé. Ce qui est déjà noté reste.`)) return;
  noterAdmin(id, r ? { actif: 0 } : { actif: 1, op: true }, r ? `${p.nom} est retiré de la liste.` : `${p.nom} est de retour.`);
});
document.addEventListener("submit", e => {
  if (!e.target.classList.contains("ajout")) return; e.preventDefault(); const f = e.target;
  const nom = f.nom.value.trim(); noterAdmin("", { nom, role: f.role.value.trim(), droit: f.droit.value, apps: [], op: true }, `${nom} est ajouté. Cochez ses logiciels.`);
});
