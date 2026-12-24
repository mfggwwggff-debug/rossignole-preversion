/* Vigne : repérage des pieds morts, rang par rang. Vide = pas encore repéré ; 0 = repéré, rien à arracher. */
"use strict";
const feuillePM = (pid, camp) => (S.pieds || []).find(f => f.parcelle_id === +pid && f.campagne === camp);
const hiver = camp => `hiver ${camp - 1}-${camp}`;
function bilanPM(p, camp) { const f = feuillePM(p.id, camp), v = f ? Object.entries(f.rangs).filter(([r]) => !p.nb_rangs || +r <= p.nb_rangs) : []; return { f, vus: v.length, pieds: v.reduce((a, x) => a + x[1], 0), avec: v.filter(x => x[1] > 0).length }; }
function amorcerPieds() {
  if (S.pieds) return; S.pieds = []; const camp = campagneDe(auj());
  [["ROSSIGNOLE", 63, 24], ["BREUZARD", 28, 28]].forEach(([nom, n, vus]) => { const p = S.parcelles.find(x => x.nom === nom); if (!p) return; p.nb_rangs = p.nb_rangs || n; const rangs = {}; for (let r = 1; r <= vus; r++) rangs[r] = [0, 2, 1, 0, 0, 4, 0, 3, 1, 0, 0, 2][(r * 5 + n) % 12]; S.pieds.push({ id: nouvelId(S.pieds), parcelle_id: p.id, campagne: camp, rangs, qui: "Matthias", maj: auj(), exemple: true }); });
}
const etatPM = (p, b) => !b.vus ? ["neutre", "À repérer"] : p.nb_rangs && b.vus >= p.nb_rangs ? ["ok", "Repérée"] : ["attention", "En cours"];
const puceS = ([c, l]) => `<span class="cf-statut cf-statut-${c}">${l}</span>`;
const resumePM = (p, b) => `<strong>${b.pieds}</strong> pied${b.pieds > 1 ? "s" : ""} à arracher dans <strong>${b.avec}</strong> rang${b.avec > 1 ? "s" : ""} · ${b.vus}${p.nb_rangs ? ` rangs repérés sur ${p.nb_rangs}` : " rangs repérés"}`;

function vPieds(q) {
  const s = soc(), courant = campagneDe(auj()), camp = +q.get("campagne") || courant; const p = parc(q.get("p")); if (p && p.societe_id === s.id) return vPiedsParcelle(p, camp);
  const ps = S.parcelles.filter(x => x.societe_id === s.id && x.actif).sort((a, b) => (a.ilot || "").localeCompare(b.ilot || "") || a.nom.localeCompare(b.nom)); const ans = [...new Set([courant, camp, ...S.pieds.map(f => f.campagne)])].sort((a, b) => b - a); const tot = ps.reduce((a, x) => a + bilanPM(x, camp).pieds, 0);
  return { titre: "Pieds morts", barre: `<div class="cf-barre"><div><h1>Pieds morts</h1><span class="texte-3">${tot} pied${tot > 1 ? "s" : ""} à arracher, ${hiver(camp)}</span></div></div><div class="filtres"><label class="cf-label">Repérage<span class="cf-champ"><select data-filtre="campagne">${ans.map(c => `<option value="${c}" ${c === camp ? "selected" : ""}>Hiver ${c - 1}-${c}</option>`).join("")}</select></span></label></div>`,
    contenu: `<table class="cf-tableau"><thead><tr><th>Parcelle</th><th>Îlot</th><th class="cf-nombre">Rangs repérés</th><th class="cf-nombre">Pieds à arracher</th><th>État</th></tr></thead><tbody>${ps.map(x => { const b = bilanPM(x, camp), h = lien("pieds", { p: x.id, campagne: camp }); return `<tr data-href="${h}"><td class="cf-principal"><a class="ligne" href="${h}">${esc(x.nom)}</a></td><td>${esc(x.ilot || "—")}</td><td class="cf-nombre">${b.vus}${x.nb_rangs ? " / " + x.nb_rangs : ""}</td><td class="cf-nombre">${b.vus ? b.pieds : "—"}</td><td>${puceS(etatPM(x, b))}</td></tr>`; }).join("")}</tbody></table><p class="cf-aide" style="padding:14px var(--espace-7)">Les repérages de Rossignole et de Breuzard sont inventés pour l'exemple.</p>` };
}
function vPiedsParcelle(p, camp) {
  const b = bilanPM(p, camp), n = p.nb_rangs || 0, r = b.f ? b.f.rangs : {}; const plus = Array.from({ length: n }, (_, i) => i + 1);
  return { titre: `Pieds morts, ${p.nom}`, barre: `<div class="cf-barre"><div><h1>${esc(p.nom)}</h1><span class="texte-3">Pieds morts, ${hiver(camp)}</span></div><div class="cf-actions"><a class="cf-btn" href="${lien("pieds", { campagne: camp })}">Toutes les parcelles</a>${b.vus ? `${navigator.share ? `<button class="cf-btn" data-pm="partager">Envoyer</button>` : ""}<button class="cf-btn cf-btn-principal" data-pm="imprimer">Imprimer la fiche</button>` : ""}</div></div>`,
    contenu: `<div class="pm" data-p="${p.id}" data-camp="${camp}"><form class="ligne-form" data-form="w-rangs" data-id="${p.id}"><label class="cf-label">Nombre de rangs de la parcelle<span class="cf-champ"><input name="n" inputmode="numeric" value="${n || ""}" required></span></label><button class="cf-btn ${n ? "" : "cf-btn-principal"}">Enregistrer</button></form>
      ${n ? `<p class="pm-resume" role="status">${resumePM(p, b)}</p><p class="cf-aide">Notez 0 s'il n'y a rien à arracher. Un rang laissé vide n'est pas encore repéré.</p><div class="pm-rangs">${plus.map(i => `<div class="pm-r ${r[i] > 0 ? "a" : r[i] === 0 ? "z" : ""}" data-r="${i}"><span>Rang <b>${i}</b></span><button type="button" class="cf-btn" data-pas="-1" aria-label="Un pied de moins, rang ${i}">−</button><input inputmode="numeric" value="${r[i] ?? ""}" aria-label="Pieds à arracher, rang ${i}" autocomplete="off"><button type="button" class="cf-btn" data-pas="1" aria-label="Un pied de plus, rang ${i}">+</button><button type="button" class="cf-btn zero" data-pas="0" aria-label="Rien à arracher, rang ${i}">0</button></div>`).join("")}</div>` : `<p class="cf-aide">Indiquez d'abord le nombre de rangs. La liste s'affichera ici.</p>`}
      <div class="pm-fiche">${ficheHtml(p, camp)}</div></div>` };
}
function ficheHtml(p, camp) {
  const b = bilanPM(p, camp), r = b.f ? b.f.rangs : {}; return `<h1>Pieds morts : ${esc(p.nom)}</h1><p>${esc([p.ilot, p.commune, p.cepage].filter(Boolean).join(", "))} · ${hiver(camp)}${b.f ? ` · repérage de ${esc(b.f.qui || "")}, mis à jour le ${dateC(b.f.maj)}` : ""}</p><p>${resumePM(p, b)}. Ne pas passer dans les rangs marqués 0.</p><div class="pm-col">${Array.from({ length: p.nb_rangs || 0 }, (_, i) => i + 1).map(i => `<div class="${r[i] > 0 ? "a" : ""}"><span>Rang ${i}</span><b>${r[i] ?? "non repéré"}</b></div>`).join("")}</div>`;
}
function texteFiche(p, camp) {
  const b = bilanPM(p, camp), l = Object.entries(b.f.rangs).map(([r, n]) => [+r, n]).filter(x => x[0] <= p.nb_rangs).sort((a, c) => a[0] - c[0]); const zero = l.filter(x => !x[1]).map(x => x[0]); const vides = Array.from({ length: p.nb_rangs }, (_, i) => i + 1).filter(i => b.f.rangs[i] === undefined);
  return `Pieds morts, ${p.nom} (${hiver(camp)})\n${b.pieds} pieds à arracher\n\n${l.filter(x => x[1]).map(([r, n]) => `Rang ${r} : ${n}`).join("\n")}\n\nNe pas passer (0) : ${zero.join(", ") || "aucun"}${vides.length ? `\nPas encore repérés : ${vides.join(", ")}` : ""}`;
}
function noterRang(el, val) {
  const z = el.closest(".pm"), d = el.closest(".pm-r"), p = parc(z.dataset.p), camp = +z.dataset.camp, r = d.dataset.r; let f = feuillePM(p.id, camp); if (!f) { f = { id: nouvelId(S.pieds), parcelle_id: p.id, campagne: camp, rangs: {} }; S.pieds.push(f); }
  if (val === null) delete f.rangs[r]; else f.rangs[r] = val; f.qui = Domaine.utilisateur().nom; f.maj = auj(); delete f.exemple; sauver();
  d.className = "pm-r " + (val > 0 ? "a" : val === 0 ? "z" : ""); z.querySelector(".pm-resume").innerHTML = resumePM(p, bilanPM(p, camp)); z.querySelector(".pm-fiche").innerHTML = ficheHtml(p, camp);
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-pas]"); if (b) { const i = b.parentElement.querySelector("input"), v = +b.dataset.pas, a = num(i.value); const n = v === 0 ? 0 : Math.max(0, (a || 0) + v); i.value = n; i.classList.remove("faux"); noterRang(b, n); return; }
  const a = e.target.closest("[data-pm]"); if (!a) return; const z = document.querySelector(".pm"), p = parc(z.dataset.p); if (a.dataset.pm === "imprimer") window.print(); else navigator.share({ title: `Pieds morts, ${p.nom}`, text: texteFiche(p, +z.dataset.camp) }).catch(() => {});
});
document.addEventListener("input", e => { if (!e.target.closest(".pm-r")) return; const t = e.target.value.trim(), ok = t === "" || /^\d{1,4}$/.test(t); e.target.classList.toggle("faux", !ok); if (ok) noterRang(e.target, t === "" ? null : +t); });
document.addEventListener("keydown", e => { if (e.key !== "Enter" || !e.target.closest(".pm-r")) return; e.preventDefault(); const n = e.target.closest(".pm-r").nextElementSibling; if (n) { const i = n.querySelector("input"); i.focus(); i.select(); } });
document.addEventListener("submit", e => { if (e.target.dataset.form !== "w-rangs") return; e.preventDefault(); const n = num(e.target.n.value), p = parc(e.target.dataset.id); if (!(n >= 1 && n <= 999 && Number.isInteger(n))) flash("Indiquez un nombre de rangs entre 1 et 999.", "erreur"); else { p.nb_rangs = n; sauver(); flash("Nombre de rangs enregistré."); } rendre(); });
