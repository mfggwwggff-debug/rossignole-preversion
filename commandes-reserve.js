/* Commandes : « Ajouter une photo » ouvre la réserve, toutes les étiquettes gardées du domaine (img/reserve/, reserve.json),
   avec une recherche ; une photo de l'appareil reste possible. La photo choisie est gardée par son adresse. */
"use strict";
let RESERVE = null;
const chargerReserve = async () => { if (!RESERVE) { const r = await fetch("img/reserve/reserve.json"); if (!r.ok) throw new Error(r.status); RESERVE = await r.json(); } return RESERVE; };
const sansAccent = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const rsv = { cle: "", groupe: "", q: "" };
const rsvFichier = f => /^[a-z0-9-]+\.jpg$/.test(f);
/* Tous les mots tapés doivent s'y trouver, dans le nom ou dans le groupe */
const rsvListe = () => { const mots = sansAccent(rsv.q).split(/\s+/).filter(Boolean); return RESERVE.filter(x => rsvFichier(x.fichier) && (!rsv.groupe || x.groupe === rsv.groupe) && mots.every(m => sansAccent(x.nom + " " + x.groupe).includes(m))); };
function rsvGrille() {
  const z = $("#rsvGrille"); if (!z) return; const l = rsvListe();
  $("#rsvNb").textContent = l.length > 1 ? `${l.length} images` : l.length ? "1 image" : "";
  z.innerHTML = l.map(x => `<button type="button" data-act="rsvprendre" data-f="${esc(x.fichier)}"><img src="img/reserve/v/${esc(x.fichier)}" loading="lazy" alt=""><span>${esc(x.nom)}</span></button>`).join("") || `<p>Aucune étiquette ne correspond. Essayez un autre mot ou un autre groupe.</p>`;
}
async function ouvrirReserve(cle) {
  const v = cle.slice(cle.lastIndexOf(":") + 1), nom = (vuesDe(cle.slice(0, cle.lastIndexOf(":"))).find(x => x[0] === v) || VUES[0])[1];
  try { await chargerReserve(); } catch (e) { RESERVE = null; }
  const groupes = [...new Set((RESERVE || []).map(x => x.groupe))], voulu = { contre: "Habillages et contre-étiquettes", carton: "Cartons" }[v];
  Object.assign(rsv, { cle, q: "", groupe: groupes.includes(voulu) ? voulu : "" });
  modal(`<h3>${nom} : choisir dans la réserve</h3>${RESERVE ? `<div class="rsv-barre"><input type="search" id="rsvQ" placeholder="Chercher : mangellerie, 2019, client…" aria-label="Chercher une étiquette"><select id="rsvG" aria-label="Groupe"><option value="">Toutes les étiquettes</option>${groupes.map(g => `<option ${g === rsv.groupe ? "selected" : ""}>${esc(g)}</option>`).join("")}</select><span id="rsvNb" class="muted"></span></div><div class="rsv-grille" id="rsvGrille"></div>` : `<p>La réserve ne s'ouvre pas. Vérifiez le réseau, ou prenez une photo de cet appareil.</p>`}
  <div class="actions"><label class="btn">Photo de cet appareil<input type="file" accept="image/*" data-photo="${esc(cle)}" hidden></label><span class="sp"></span><button type="button" class="btn" data-act="mclose">Annuler</button></div>`);
  $("#mbox").classList.add("large"); if (RESERVE) rsvGrille();
}
document.addEventListener("click", async e => {
  const b = e.target.closest('[data-act="rsvouvrir"], [data-act="rsvprendre"]'); if (!b) return;
  if (b.dataset.act === "rsvouvrir") return void ouvrirReserve(b.dataset.cle);
  const cle = rsv.cle, f = b.dataset.f; if (!rsvFichier(f)) return;
  try { await ecrirePhoto(cle, `img/reserve/${f}`); toast("Étiquette choisie"); } catch (x) { toast("Étiquette visible, mais cet appareil n'a pas pu la garder"); }
  closeModal(); majPhotos(cle.slice(0, cle.lastIndexOf(":")));
});
document.addEventListener("input", e => { if (e.target.id === "rsvQ") { rsv.q = e.target.value; rsvGrille(); } });
document.addEventListener("change", e => { if (e.target.id === "rsvG") { rsv.groupe = e.target.value; rsvGrille(); } });
