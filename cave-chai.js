/* Cave : le chai. Fûts et amphores sont des contenants comme les cuves (genre "fut" ou "amphore", contenance en HL) :
   ils passent par le même journal, donc la composition par parcelle les suit. À l'écran, on parle en litres. */
"use strict";
const enL = v => nb(Math.round((+v || 0) * 100), 0) + "\u00a0L";
const chaiTous = tout => S.cuves.filter(c => c.genre && (tout || c.actif));
const chaiApp = app => chaiTous().filter(c => c.app === app);
const nomFut = c => (c.genre === "amphore" ? "Amphore " : "Fût ") + c.nom;
const lieux = () => S.lieux || (S.lieux = JSON.parse(JSON.stringify(DONNEES_CAVE.lieux)));
function ageFut(c) { if (!c.arrivee) return null; const d = new Date(c.arrivee), n = new Date(auj()); return Math.max(0, n.getFullYear() - d.getFullYear() - (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate()) ? 1 : 0)) + (+c.age0 || 0); }
const texteAge = c => { const a = ageFut(c); return a === null ? "" : a < 1 ? (c.genre === "amphore" ? "neuve" : "neuf") : `${a} an${a > 1 ? "s" : ""}`; };
const place = c => r2(c.cap - ETAT.E[c.id].vol);
/* Le vin peut aller dans ce contenant : vide, ou pas plein et de la même couleur */
const accepte = (c, couleur) => { const e = ETAT.E[c.id]; return !(e.vol > 0) || (manqueCuve(c, e) > 0 && (!couleur || e.couleur === couleur)); };
const vinFut = e => [e.couleur, e.mill].filter(Boolean).join(" ");

function dessinFut(c, e, t = 78) {
  const plein = e.vol > 0, vin = (VINS[e.couleur] || ["#BDB6A9"])[0], n = plein ? Math.min(1, e.vol / c.cap) : 0, id = "ft" + c.id.replace(/[^A-Za-z0-9]/g, "_"), amph = c.genre === "amphore";
  const [haut, bas] = amph ? [24, 69] : [10, 68], y = n >= .999 ? haut - 1 : Math.max(haut + 9, bas - n * (bas - haut));
  const dedans = amph ? '<path d="M29 24C18 29 16 40 23 52C26 59 30 65 32 69H46C48 65 52 59 55 52C62 40 60 29 49 24Z"/>' : '<circle cx="39" cy="39" r="29"/>';
  const corps = amph ? `<path d="M37 4h4v10h-4Z" fill="#FFFFFF" stroke="#5B554B" stroke-width="1.5"/><path d="M25 18C10 24 8 40 16 54C20 62 25 70 28 75H50C53 70 58 62 62 54C70 40 68 24 53 18Z" fill="#C98A5E" stroke="#5B554B" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 13h34v5H22Z" fill="#B5754A" stroke="#5B554B" stroke-width="2" stroke-linejoin="round"/>` : `<circle cx="39" cy="39" r="36" fill="#C89B66" stroke="#5B554B" stroke-width="3"/>`;
  return `<svg width="${t}" height="${t}" viewBox="0 0 78 78" aria-hidden="true"><clipPath id="${id}">${dedans}</clipPath>${corps}<g fill="var(--fut-vide, #F4EEE4)">${dedans}</g>${plein ? `<rect clip-path="url(#${id})" x="8" y="${y.toFixed(1)}" width="62" height="70" fill="${vin}"/>` : ""}<g fill="none" stroke="#8A6A45" stroke-width="1.5">${dedans}</g>${amph ? "" : '<circle cx="39" cy="13" r="3" fill="#5B554B"/>'}</svg>`;
}

/* Comme la cuverie : Sancerre d'un côté, Menetou-Salon de l'autre, selon l'appellation choisie */
function vChai(q) {
  const v = q.get("vue"), vu = cuveParId(q.get("f")); if (vu && vu.app !== S.app) S.app = vu.app; if (v === "remplir" || v === "ouiller") return vRemplir(q, v === "ouiller"); if (v === "soutirer") return vSoutirer(q); if (v === "fiche") return vFicheFut(q);
  const E = ETAT.E, l = chaiApp(S.app), occ = l.filter(c => E[c.id].vol > 0), manque = l.filter(c => manqueCuve(c, E[c.id]) > 0), sel = l.find(c => c.id === q.get("f")) || null, ages = l.filter(c => c.genre === "fut").map(ageFut).filter(a => a !== null);
  const moy = ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : null;
  const carte = c => { const e = E[c.id], m = manqueCuve(c, e); return `<a class="cv fut" href="${lien("chai", { f: c.id })}" ${sel === c ? 'aria-current="true"' : ""} aria-label="${esc(nomFut(c))}, ${e.vol > 0 ? `${esc(e.lot)}, ${enL(e.vol)}` : "vide"}">${dessinFut(c, e)}<strong>${esc(c.nom)}</strong>${codeAn(e) ? `<span class="code-v">${esc(codeAn(e))}</span>` : ""}${texteAge(c) ? `<span>${texteAge(c)}</span>` : ""}${m ? '<span class="cf-statut cf-statut-attention">À compléter</span>' : `<span>${e.vol > 0 ? enL(c.cap) : "vide"}</span>`}</a>`; };
  const bloc = (titre, sous, g) => g.length ? `<section><h2>${esc(titre)} <small>${sous}</small></h2><div class="cvg">${g.map(carte).join("")}</div></section>` : "";
  const am = l.filter(c => c.genre === "amphore"), noms = [...new Set(am.map(c => E[c.id].lot).filter(Boolean))], fu = l.filter(c => c.genre === "fut"), n = (x, un, pl) => `${x} ${x > 1 ? pl : un}`;
  const reste = fu.filter(c => !lieux().some(x => x.nom === c.loc));
  const tel = matchMedia("(max-width: 760px)").matches, barre = `<div class="cf-barre"><h1>Chai</h1><div class="cf-actions"><a class="cf-btn ${tel ? "cf-btn-principal" : ""}" href="${lien("chai", { vue: "remplir" })}">Remplir</a><a class="cf-btn ${tel ? "" : "cf-btn-principal"}" href="${lien("chai", { vue: "fiche" })}">Ajouter</a></div></div>
    <div class="chiffres"><div><div class="valeur">${hl(r2(occ.reduce((a, c) => a + E[c.id].vol, 0)))}</div><div class="libelle">${am.length ? "en fûts et amphores" : "en fûts"}</div></div><div><div class="valeur">${occ.length - manque.length} / ${l.length}</div><div class="libelle">pleins</div></div>${moy !== null ? `<div><div class="valeur">${moy < 1 ? "Moins d'un an" : `${moy} an${moy > 1 ? "s" : ""}`}</div><div class="libelle">âge moyen des fûts</div></div>` : ""}<div><div class="valeur ${manque.length ? "texte-orange" : ""}">${manque.length}</div><div class="libelle">à compléter</div></div></div>`;
  return { titre: "Chai", barre, contenu: `<div class="zone"><div class="principal"><div class="cuverie chai">${bloc(noms.length === 1 ? noms[0] : "Amphores", n(am.length, "amphore en grès", "amphores en grès"), am)}${lieux().filter(x => x.app === S.app).map(x => { const g = fu.filter(c => c.loc === x.nom); return bloc(x.nom, n(g.length, "fût", "fûts"), g); }).join("")}${bloc("Lieu à préciser", n(reste.length, "fût", "fûts"), reste)}${l.length ? "" : '<p class="vide">Aucun fût.</p>'}</div></div>${sel ? detailFut(sel) : ""}</div>` };
}
function detailFut(c) {
  const e = ETAT.E[c.id], m = manqueCuve(c, e), plein = e.vol > 0, bt = (vue, lib, p) => `<a class="cf-btn ${p ? "cf-btn-principal" : ""}" href="${lien("chai", { vue, f: c.id })}">${lib}</a>`;
  const hist = e.ops.filter((v, i, a) => a.indexOf(v) === i).slice(-8).reverse().map(id => S.operations.find(o => o.id === id)).filter(Boolean), compo = Object.entries(e.compo).sort((a, b) => b[1] - a[1]), tot = compo.reduce((a, x) => a + x[1], 0) || 1;
  const passe = [...e.vins.slice(0, plein ? -1 : undefined).reverse(), ...(c.passe || [])], mes = e.mesures.filter(x => !e.depuis || x.date >= e.depuis).slice(-1)[0];
  return `<section class="cf-detail" aria-label="${esc(nomFut(c))}"><div style="display:flex;align-items:flex-start"><div><div class="cf-meta">${esc(c.loc || "Lieu à préciser")}</div><h2>${esc(nomFut(c))}</h2></div><a class="fermer" href="${lien("chai")}" aria-label="Fermer">×</a></div>
    ${m ? `<p class="cf-alerte"><strong>Il manque ${enL(m)}.</strong> <a href="${lien("chai", { vue: "ouiller", f: c.id })}">Compléter</a></p>` : ""}
    <ul class="nu">${plein ? `${codeAn(e) ? `<li><strong class="code-v">${esc(codeAn(e))}</strong></li>` : ""}<li><strong>${esc(e.lot)}</strong></li>${vinFut(e) ? `<li>${esc(vinFut(e))}</li>` : ""}<li>${nb(e.vol * 100, 0)} / ${enL(c.cap)}</li>` : `<li class="vide-l">Vide</li><li>${enL(c.cap)}</li>`}<li>${c.arrivee ? `Arrivé${c.genre === "amphore" ? "e" : ""} en ${c.arrivee.slice(0, 4)}, ${texteAge(c)}` : "Date d'arrivée à préciser"}</li>${c.genre === "amphore" ? "<li>Grès</li>" : [c.tonnelier, c.chauffe && `Chauffe ${c.chauffe}`].some(Boolean) ? `<li>${esc([c.tonnelier, c.chauffe && `chauffe ${c.chauffe}`].filter(Boolean).join(", "))}</li>` : ""}${mes && plein ? `<li>${[mes.densite && `Densité ${nb(mes.densite, 1)}`, mes.temp && `${nb(mes.temp, 1)} °C`].filter(Boolean).join(", ")} le ${dateC(mes.date)}</li>` : ""}</ul>
    <div class="actions-fiche">${plein ? (m ? bt("ouiller", "Ouiller", 1) + bt("soutirer", "Soutirer") : bt("soutirer", "Soutirer", 1) + bt("ouiller", "Ouiller")) + `<a class="cf-btn" href="${lien("saisie", { type: "mesure", cuve: c.id })}">Mesure</a>` : bt("remplir", "Remplir", 1)}${bt("fiche", "Modifier")}</div>
    ${compo.length ? `<div><h3>Composition (traçabilité)</h3><table>${compo.slice(0, 8).map(([o, v]) => `<tr><td>${esc(o)}</td><td class="n">${nb(v / tot * 100, 0)} %</td></tr>`).join("")}</table></div>` : ""}
    ${hist.length ? `<div><h3>Dernières opérations</h3><table>${hist.map(o => `<tr><td style="white-space:nowrap">${dateC(o.date)}</td><td><a href="${lien("journal", { id: o.id })}">${esc(o.motif || TYPES[o.type])}</a><br><span class="texte-3" style="font-size:13px">${esc(ligneFut(o, c.id))}</span></td></tr>`).join("")}</table></div>` : ""}
    ${passe.length ? `<div><h3>Vins passés</h3><table>${passe.map(p => `<tr><td>${esc(p.vin)}</td><td class="n">${esc(p.an || "")}</td></tr>`).join("")}</table></div>` : ""}</section>`;
}
/* Ce que l'opération a fait à ce fût */
function ligneFut(o, id) {
  if (o.type === "transfert") return o.lignes.filter(l => l.de === id || l.vers === id).map(l => l.vers === id ? `${enL(l.vol)} depuis ${nomCuve(l.de)}` : `${enL(l.vol)} vers ${nomCuve(l.vers)}`).join(", ");
  if (o.type === "entree") return enL(o.vol); if (o.type === "sortie") return enL(o.vol); return resumeOp(o).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(nomCuve(id) + " : ", "");
}

/* ---------- Remplir, ouiller, soutirer */
const champCh = (lib, html, cls = "") => `<label class="cf-label ${cls}">${lib}<span class="cf-champ">${html}</span></label>`;
const quandCh = () => champCh("Date", `<input type="date" name="date" value="${auj()}" max="${auj()}" required>`) + champCh("Par", `<input name="qui" list="dl-operateurs" value="${esc(S.utilisateur || "")}" required>`);
const piedCh = lib => `<div class="recap"><div class="cf-actions"><a class="cf-btn" href="${lien("chai")}">Annuler</a><button class="cf-btn cf-btn-principal">${lib}</button></div></div>`;
const optVin = c => [c.id, `${nomCuve(c.id)}, ${ETAT.E[c.id].lot || "?"} (${c.genre ? enL(ETAT.E[c.id].vol) : hl(ETAT.E[c.id].vol)})`];
function vRemplir(q, ouiller) {
  const E = ETAT.E, f = cuveParId(q.get("f")), ef = f && E[f.id], app = f ? f.app : S.app;
  /* D'où vient le vin : les cuves ; pour ouiller, un autre fût peut aussi servir */
  const src = S.cuves.filter(c => c.actif && c.id !== (f && f.id) && E[c.id].vol > 0 && (!c.genre || ouiller) && (!app || c.app === app) && (!ef || !(ef.vol > 0) || E[c.id].couleur === ef.couleur)).sort((a, b) => !!a.genre - !!b.genre || (ef ? (E[b.id].mill === ef.mill) - (E[a.id].mill === ef.mill) : 0) || !!b.flexible - !!a.flexible);
  const de = cuveParId(q.get("de")) || (f && f.genre && src[0]) || null, coul = de && E[de.id].couleur;
  const l = !de ? [] : chaiApp(de.app).filter(c => c.id !== de.id && (ouiller ? E[c.id].vol > 0 && E[c.id].couleur === coul : accepte(c, coul)));
  const titre = ouiller ? "Ouiller" : "Remplir des fûts";
  const tuile = c => { const e = E[c.id], m = manqueCuve(c, e); return ouiller ? `<label class="tf ouil"><span><strong>${esc(nomFut(c))}</strong><small class="${m ? "texte-orange" : ""}">${m ? `manque ${enL(m)}` : "plein"}</small></span><span class="cf-champ"><input name="aj" data-id="${c.id}" inputmode="decimal" placeholder="L" value="${m && (!f || f === c) ? nb(m * 100, 0) : ""}" aria-label="Litres ajoutés, ${esc(nomFut(c))}"></span></label>`
    : `<label class="tf"><input type="checkbox" name="futs" value="${c.id}" ${f === c ? "checked" : ""}><strong>${esc(nomFut(c))}</strong><small class="${m ? "texte-orange" : ""}">${e.vol > 0 ? `manque ${enL(m)}` : `vide, ${enL(c.cap)}`}</small></label>`; };
  return { titre, barre: `<div class="cf-barre"><h1>${titre}</h1></div>`, contenu: `<form class="saisie" data-form="chai-${ouiller ? "ouiller" : "remplir"}" autocomplete="off"><fieldset><div class="grille">${champCh(ouiller ? "Avec le vin de" : "Depuis la cuve", `<select name="de" data-chai-de required>${opts((app || de ? src : src).map(optVin), de && de.id, "Choisir…")}</select>`, "source-ch")}${quandCh()}</div></fieldset>
    ${de ? `<fieldset><legend>${ouiller ? 'Litres ajoutés <span class="cf-aide">laissez vide les fûts non ouillés</span>' : "Vers quels fûts"}</legend>${l.length ? `<div class="tfs">${l.map(tuile).join("")}</div>` : `<p class="texte-3">${ouiller ? "Aucun fût de cette couleur." : "Aucun fût vide ou à compléter pour ce vin."}</p>`}<p class="total-ch" id="total-ch" role="status"></p></fieldset>` : ""}${piedCh("Enregistrer")}</form>`, apres: majChai };
}
function vSoutirer(q) {
  const E = ETAT.E, f = cuveParId(q.get("f")), app = f ? f.app : S.app, coul = f && E[f.id].couleur, l = chaiApp(app).filter(c => E[c.id].vol > 0 && (!coul || E[c.id].couleur === coul));
  const vers = cuvesApp(app).filter(c => (!(E[c.id].vol > 0) || !coul || E[c.id].couleur === coul) && (!c.cap || c.cap - E[c.id].vol > .005)).sort((a, b) => !!b.flexible - !!a.flexible);
  return { titre: "Soutirer des fûts", barre: `<div class="cf-barre"><h1>Soutirer des fûts</h1></div>`, contenu: `<form class="saisie" data-form="chai-soutirer" autocomplete="off"><fieldset><legend>Quels fûts</legend>${l.length ? `<div class="tfs">${l.map(c => `<label class="tf"><input type="checkbox" name="futs" value="${c.id}" ${f === c ? "checked" : ""}><strong>${esc(nomFut(c))}</strong><small>${esc(nomVin(E[c.id]))}, ${enL(E[c.id].vol)}</small></label>`).join("")}</div>` : '<p class="texte-3">Aucun fût plein.</p>'}</fieldset>
    <fieldset><div class="grille">${champCh("Vers la cuve", `<select name="vers" required>${opts(vers.map(c => optCuve(c, E[c.id])), "", "Choisir…")}</select>`, "source-ch")}${quandCh()}</div><p class="total-ch" id="total-ch" role="status"></p></fieldset>${piedCh("Enregistrer")}</form>`, apres: majChai };
}
/* Total et reste ; renvoie un message si l'opération est impossible */
function majChai() {
  const f = document.querySelector('form[data-form^="chai-"]'), z = document.getElementById("total-ch"); if (!f || !z) return ""; const E = ETAT.E, t = f.dataset.form.slice(5), choisis = [...f.querySelectorAll('[name="futs"]:checked')].map(x => cuveParId(x.value)); let err = "", h = "";
  if (t === "remplir") { const de = cuveParId(f.de.value), v = r2(choisis.reduce((a, c) => a + place(c), 0)), r = r2(E[de.id].vol - v); if (choisis.length) { if (r < -.004) err = `Il manque ${hl(-r)} dans ${esc(nomCuve(de.id))}. Choisissez moins de fûts.`; h = `<strong>${hl(v)} pour ${choisis.length} fût${choisis.length > 1 ? "s" : ""}</strong><br>${err ? `<span class="texte-rouge">${err}</span>` : r > .004 ? `Il restera ${hl(r)} dans ${esc(nomCuve(de.id))}.` : `${esc(nomCuve(de.id))} sera vide.`}`; } }
  if (t === "ouiller") { const de = cuveParId(f.de.value), l = lignesOuillage(f), v = r2(l.reduce((a, x) => a + x.vol, 0)), pertes = r2(l.reduce((a, x) => a + x.perte, 0)); const trop = l.find(x => x.vol >= x.c.cap / 2); if (l.length) { if (v > E[de.id].vol + .004) err = `Il n'y a que ${enL(E[de.id].vol)} dans ${esc(nomCuve(de.id))}.`; else if (trop) err = `${enL(trop.vol)} dans ${esc(nomFut(trop.c))} : vérifiez le volume.`; h = `<strong>${enL(v)} en tout</strong>${pertes ? `<br>Dont ${enL(pertes)} d'évaporation, notés au journal.` : ""}${err ? `<br><span class="texte-rouge">${err}</span>` : ""}`; } }
  if (t === "soutirer") { const c = cuveParId(f.vers.value), v = r2(choisis.reduce((a, x) => a + E[x.id].vol, 0)); if (choisis.length) { h = `<strong>${hl(v)} de ${choisis.length} fût${choisis.length > 1 ? "s" : ""}</strong>`; if (c) { const n = r2(E[c.id].vol + v); if (c.cap && n > c.cap + .004) err = `${esc(c.nom)} n'a que ${hl(r2(c.cap - E[c.id].vol))} de libre.`; h += `<br>${err ? `<span class="texte-rouge">${err}</span>` : `${esc(c.nom)} après : ${c.cap ? `${nb(n)} / ${nb(c.cap)} HL` : hl(n)}`}`; } } }
  z.innerHTML = h; return err;
}
/* Ajouter plus que ce qui manque veut dire que le fût avait baissé : la différence est l'évaporation */
const lignesOuillage = f => [...f.querySelectorAll('[name="aj"]')].map(i => { const c = cuveParId(i.dataset.id), vol = r2((num(i.value) || 0) / 100); return { c, vol, perte: Math.max(0, r2(vol - place(c))) }; }).filter(x => x.vol > 0);
document.addEventListener("input", e => { if (e.target.closest('form[data-form^="chai-"]')) majChai(); });
document.addEventListener("change", e => {
  const t = e.target; if (t.dataset.chaiDe !== undefined) { const { q } = route(); aller("chai", { vue: q.get("vue"), f: q.get("f") || "", de: t.value }); return; }
  if (t.closest('form[data-form^="chai-"]')) { majChai(); if (t.closest('[data-form="chai-fiche"]')) majFiche(); }
});

/* ---------- Ajouter, modifier */
const suiteNoms = (premier, n) => { const m = String(premier).trim().match(/^(.*?)(\d+)$/); if (!m) return n > 1 ? null : [String(premier).trim()]; return Array.from({ length: n }, (_, i) => m[1] + String(+m[2] + i).padStart(m[2].length, "0")); };
const prochainFut = g => { const l = chaiTous(true).filter(c => c.genre === g).map(c => +(c.nom.match(/(\d+)$/) || [])[1] || 0), n = Math.max(0, ...l) + 1; return g === "amphore" ? `A${n}` : String(n).padStart(2, "0"); };
function vFicheFut(q) {
  const c = cuveParId(q.get("f")), neuf = !c, x = c || { genre: "fut", cap: 2.28, arrivee: auj(), loc: (lieux().find(y => y.app === S.app) || { nom: "" }).nom }, e = c && ETAT.E[c.id];
  const lx = lieux().filter(y => !neuf || y.app === S.app).map(y => y.nom), titre = neuf ? "Ajouter au chai" : `Modifier : ${nomFut(c)}`;
  const src = cuvesApp(S.app).filter(y => ETAT.E[y.id].vol > 0);
  return { titre, barre: `<div class="cf-barre"><h1>${esc(titre)}</h1></div>`, contenu: `<form class="saisie" data-form="chai-fiche" data-id="${c ? c.id : ""}" autocomplete="off"><fieldset><legend>Le contenant</legend><div class="grille">
      ${neuf ? champCh("Type", `<select name="genre">${opts([["fut", "Fût"], ["amphore", "Amphore en grès"]], "fut")}</select>`) + champCh("Combien", `<input name="nombre" inputmode="numeric" value="1" required>`) + champCh("Premier numéro", `<input name="nom" value="${prochainFut("fut")}" required>`) : champCh("Numéro", `<input name="nom" value="${esc(c.nom)}" required>`)}
      ${champCh("Contenance (litres)", `<input name="cap" inputmode="decimal" list="dl-cont" value="${nb(x.cap * 100, 0).replace(/\s/g, "")}" required>`)}<datalist id="dl-cont"><option value="228"><option value="300"><option value="400"><option value="500"><option value="600"></datalist>
      ${champCh("Date d'arrivée", `<input type="date" name="arrivee" value="${esc(x.arrivee || "")}" max="${auj()}">`)}
      ${champCh("Lieu", `<select name="loc">${opts(lx, x.loc, "À préciser")}</select>`)}
      <span class="que-fut">${champCh("Tonnelier", `<input name="tonnelier" list="dl-tonn" value="${esc(x.tonnelier || "")}" placeholder="Facultatif">`)}</span><datalist id="dl-tonn">${[...new Set(chaiTous(true).map(y => y.tonnelier).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join("")}</datalist>
      <span class="que-fut">${champCh("Chauffe", `<input name="chauffe" value="${esc(x.chauffe || "")}" placeholder="Facultatif">`)}</span>
      ${champCh("Âge à l'arrivée (ans)", `<input name="age0" inputmode="numeric" value="${x.age0 || ""}" placeholder="0 si neuf">`)}</div></fieldset>
    ${neuf ? `<fieldset><legend>Ce qu'il y a dedans</legend><div class="choix-ch" role="radiogroup" aria-label="Contenu">${[["vide", "Vide"], ["cuve", "Rempli depuis une cuve"], ["plein", "Déjà plein"]].map(([k, lib], i) => `<label><input type="radio" name="contenu" value="${k}" ${i ? "" : "checked"}><span>${lib}</span></label>`).join("")}</div>
      <div class="grille si-cuve" hidden>${champCh("Depuis la cuve", `<select name="de">${opts(src.map(optVin), "", "Choisir…")}</select>`, "source-ch")}</div>
      <div class="grille si-plein" hidden>${champCh("Quel vin", `<input name="lot" placeholder="Ex. : Nuit d'Hector 25">`)}${champCh("Couleur", `<select name="couleur">${opts(liste("couleur"), "Rouge")}</select>`)}${champCh("Millésime", `<input name="mill" inputmode="numeric" value="${esc(S.campagne)}">`)}${champCh("Parcelle ou origine", `<input name="origine" list="dl-parc-ch" placeholder="Facultatif">`)}<datalist id="dl-parc-ch">${[...new Set([...(S.parcelles.S || []), ...(S.parcelles.M || [])])].map(p => `<option value="${esc(p)}">`).join("")}</datalist></div></fieldset>`
      : `<div>${e.vol > 0 ? `<p class="cf-aide">Il contient ${enL(e.vol)} : videz-le avant de le retirer du chai.</p>` : `<button type="button" class="cf-btn cf-btn-danger" data-chai-retirer="${c.id}">Retirer du chai</button>`}</div>`}
    <p class="err-ch texte-rouge" role="alert"></p>${piedCh(neuf ? "Ajouter" : "Enregistrer")}</form>`, apres: majFiche };
}
function majFiche() {
  const f = document.querySelector('[data-form="chai-fiche"]'); if (!f) return; const g = f.genre ? f.genre.value : cuveParId(f.dataset.id).genre; f.querySelectorAll(".que-fut").forEach(x => { x.hidden = g !== "fut"; });
  if (!f.genre) return; const k = f.contenu.value; f.querySelector(".si-cuve").hidden = k !== "cuve"; f.querySelector(".si-plein").hidden = k !== "plein";
  if (f.dataset.g !== g) { if (f.dataset.g) { f.nom.value = prochainFut(g); f.cap.value = g === "amphore" ? "400" : "228"; } f.dataset.g = g; }
}
document.addEventListener("click", e => { const b = e.target.closest("[data-chai-retirer]"); if (!b) return; const c = cuveParId(b.dataset.chaiRetirer); if (!confirm(`Retirer ${nomFut(c)} du chai ? Son historique reste au journal.`)) return; c.actif = 0; sauver(); flash(`${esc(nomFut(c))} retiré du chai.`); aller("chai"); });

document.addEventListener("submit", ev => {
  const f = ev.target, t = (f.dataset.form || "").startsWith("chai-") && f.dataset.form.slice(5); if (!t) return; ev.preventDefault(); const v = k => f.elements[k] ? String(f.elements[k].value).trim() : "";
  if (t === "lieu") { const l = lieux(), avant = f.dataset.avant, nom = v("nom"); if (!nom) return; if (l.some(x => x.nom === nom && x.nom !== avant)) { flash(`${esc(nom)} est déjà dans la liste.`, "erreur"); rendre(); return; } const x = l.find(y => y.nom === avant); if (x) { x.nom = nom; S.cuves.forEach(c => { if (c.genre && c.loc === avant) c.loc = nom; }); } else l.push({ nom, app: v("app") }); sauver(); flash("Enregistré."); aller("referentiels", { o: "lieux" }); return; }
  const dire = m => { const z = f.querySelector(".err-ch") || document.getElementById("total-ch"); if (z) { z.innerHTML = `<span class="texte-rouge">${m}</span>`; z.scrollIntoView({ block: "center" }); } }, base = { date: v("date") || auj(), heure: heureAct(), qui: v("qui") || S.utilisateur };
  /* Tout ou rien : si une étape est refusée, on revient au point de départ */
  const suite = (ops, texte, retour) => { const n0 = S.operations.length, c0 = S.cuves.length; for (const o of ops) if (!enregistrerOp(o)) { const m = (ui.flash.pop() || {}).txt; S.operations.length = n0; sauver(); ETAT = calculerEtat(); ui.flash.length = 0; dire(m || "L'opération n'a pas pu être enregistrée."); return false; } ui.flash.length = 0; sauver(); flash(texte); aller("chai", retour); return c0 >= 0; };
  if (t === "remplir") {
    const err = majChai(), l = [...f.querySelectorAll('[name="futs"]:checked')].map(x => cuveParId(x.value)); if (err) return; if (!v("de")) return; if (!l.length) return dire("Choisissez au moins un fût.");
    const o = { type: "transfert", app: l[0].app, ...base, lignes: l.map(c => ({ de: v("de"), vers: c.id, vol: place(c) })), motif: "Entonnage" }; if (!cuvesPleinesOk(f, o)) return; suite([o], `${l.length} fût${l.length > 1 ? "s remplis" : " rempli"}.`, l.length === 1 ? { f: l[0].id } : {});
  } else if (t === "ouiller") {
    const err = majChai(), l = lignesOuillage(f); if (err) return; if (!l.length) return dire("Indiquez les litres ajoutés.");
    const o = { type: "transfert", app: l[0].c.app, ...base, lignes: l.map(x => ({ de: v("de"), vers: x.c.id, vol: x.vol })), motif: "Ouillage" }; if (!l.some(x => x.perte) && !cuvesPleinesOk(f, o)) return;
    suite([...l.filter(x => x.perte).map(x => ({ type: "sortie", app: x.c.app, ...base, cuve: x.c.id, vol: x.perte, motif: "Évaporation" })), o], `${l.length} fût${l.length > 1 ? "s ouillés" : " ouillé"}.`, l.length === 1 ? { f: l[0].c.id } : {});
  } else if (t === "soutirer") {
    const err = majChai(), l = [...f.querySelectorAll('[name="futs"]:checked')].map(x => cuveParId(x.value)); if (err) return; if (!l.length) return dire("Choisissez au moins un fût.");
    const o = { type: "transfert", app: l[0].app, ...base, lignes: l.map(c => ({ de: c.id, vers: v("vers"), vol: ETAT.E[c.id].vol })), motif: "Soutirage" }; if (!cuvesPleinesOk(f, o)) return; suite([o], `${l.length} fût${l.length > 1 ? "s soutirés" : " soutiré"} vers ${esc(nomCuve(v("vers")))}.`, {});
  } else if (t === "fiche") {
    const c = cuveParId(f.dataset.id), genre = c ? c.genre : v("genre"), cap = r2((num(v("cap")) || 0) / 100), n = c ? 1 : Math.round(num(v("nombre")) || 0), noms = suiteNoms(v("nom"), n), lieu = lieux().find(x => x.nom === v("loc"));
    if (!(cap >= .1 && cap <= 100)) return dire("Indiquez la contenance en litres."); if (!(n >= 1 && n <= 100)) return dire("Indiquez combien de fûts, de 1 à 100."); if (!noms || !noms[0]) return dire("Le premier numéro doit finir par un chiffre.");
    const pris = noms.find(x => chaiTous().some(y => y.genre === genre && y.nom === x && y !== c)); if (pris) return dire(`${genre === "amphore" ? "L'amphore" : "Le fût"} ${esc(pris)} existe déjà.`);
    if (c && ETAT.E[c.id].vol > cap + .004) return dire(`Il contient déjà ${enL(ETAT.E[c.id].vol)}.`);
    const champs = { genre, cap, arrivee: v("arrivee"), age0: Math.max(0, Math.round(num(v("age0")) || 0)), loc: v("loc"), tonnelier: genre === "fut" ? v("tonnelier") : "", chauffe: genre === "fut" ? v("chauffe") : "" };
    if (c) { if (lieu && lieu.app !== c.app && ETAT.E[c.id].vol > 0) return dire("Videz-le avant de le changer d'appellation."); Object.assign(c, champs, { nom: noms[0], app: lieu ? lieu.app : c.app }); sauver(); flash(`${esc(nomFut(c))} enregistré.`); aller("chai", { f: c.id }); return; }
    const k = v("contenu"), de = k === "cuve" && cuveParId(v("de")); if (k === "cuve" && !de) return dire("Choisissez la cuve."); if (k === "plein" && !v("lot")) return dire("Indiquez quel vin il contient.");
    if (de && r2(cap * n) > ETAT.E[de.id].vol + .004) return dire(`Il faut ${hl(r2(cap * n))}, il n'y a que ${hl(ETAT.E[de.id].vol)} dans ${esc(nomCuve(de.id))}.`); if (de && lieu && de.app !== lieu.app) return dire(`${esc(nomCuve(de.id))} est à ${APP[de.app]}. Choisissez un lieu de ${APP[de.app]}.`);
    const app = lieu ? lieu.app : de ? de.app : S.app; let i = S.cuves.length; const crees = noms.map(nom => ({ id: `${app}:x${++i}${Date.now().toString(36)}`, app, nom, type: genre === "amphore" ? "Grès" : "Bois", flexible: 0, actif: 1, ...champs })); S.cuves.push(...crees); ETAT = calculerEtat();
    const ops = de ? [{ type: "transfert", app, ...base, lignes: crees.map(x => ({ de: de.id, vers: x.id, vol: cap })), motif: "Entonnage" }] : k === "plein" ? crees.map(x => ({ type: "entree", app, ...base, cuve: x.id, vol: cap, origine: v("origine") || "Origine non précisée", lot: v("lot"), couleur: v("couleur"), mill: v("mill"), etat: "Vin – élevage", motif: "Stock initial" })) : [];
    const defaire = () => { S.cuves.length -= crees.length; ETAT = calculerEtat(); }; if (de && !cuvesPleinesOk(f, ops[0])) return defaire();
    if (!suite(ops, genre === "amphore" ? `${n} amphore${n > 1 ? "s ajoutées" : " ajoutée"}.` : `${n} fût${n > 1 ? "s ajoutés" : " ajouté"}.`, n === 1 ? { f: crees[0].id } : {})) defaire();
  }
});

/* ---------- Paramètres : lieux du chai */
function parLieux(q) {
  const l = lieux(), id = q.get("id"), x = id === "nouveau" ? { nom: "", app: S.app } : l.find(y => y.nom === id), ici = i => lien("referentiels", { o: "lieux", id: i });
  return `<div class="zone"><div class="principal"><div class="ligne-form" style="padding:14px var(--espace-7)"><a class="cf-btn cf-btn-principal" href="${ici("nouveau")}">Ajouter un lieu</a></div><table class="cf-tableau"><thead><tr><th>Lieu</th><th>Appellation</th><th class="cf-nombre">Fûts et amphores</th></tr></thead><tbody>${l.map(y => `<tr data-href="${ici(y.nom)}" ${x === y ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${ici(y.nom)}">${esc(y.nom)}</a></td><td>${esc(APP[y.app])}</td><td class="cf-nombre">${chaiTous().filter(c => c.loc === y.nom).length}</td></tr>`).join("")}</tbody></table></div>
    ${x ? `<section class="cf-detail"><div style="display:flex;align-items:flex-start"><h2>${esc(x.nom || "Nouveau lieu")}</h2><a class="fermer" href="${lien("referentiels", { o: "lieux" })}" aria-label="Fermer">×</a></div><form class="form-detail" data-form="chai-lieu" data-avant="${esc(x.nom)}"><label class="cf-label">Nom<span class="cf-champ"><input name="nom" required value="${esc(x.nom)}"></span></label>${x.nom ? "" : `<label class="cf-label">Appellation<span class="cf-champ"><select name="app">${opts(Object.entries(APP), x.app)}</select></span></label>`}<div><button class="cf-btn cf-btn-principal">Enregistrer</button></div></form></section>` : ""}</div>`;
}
