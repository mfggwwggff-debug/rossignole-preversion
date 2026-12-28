/* Signalements : un problème vu dans les vignes, posé sur la carte (piquet cassé, fil, maladie…).
   Il reste sur la carte et à l'accueil jusqu'à ce qu'on le note réglé. Les photos restent dans cet appareil. */
"use strict";
const GRAVITES = { faible: ["Faible", "#5E6B73", "!"], moyenne: ["Moyenne", "#C76A00", "!!"], haute: ["Haute", "#D02F30", "!!!"] };
const RANG_G = { haute: 0, moyenne: 1, faible: 2 };
const sigs = () => S.signalements || [];
const sigsOuverts = () => sigs().filter(x => x.statut !== "regle").sort((a, b) => RANG_G[a.gravite] - RANG_G[b.gravite] || (b.date + b.heure).localeCompare(a.date + a.heure));
const sigParId = id => sigs().find(x => x.id === id);
const nomParcSig = x => { const p = parc(x.parcelle); return p ? p.nom : "Parcelle inconnue"; };
const heureL = h => h ? h.replace(/^0/, "").replace(":", " h ") : "";
const quandSig = x => `${dateC(x.date, true)}${x.heure ? " à " + heureL(x.heure) : ""}`;
const epingle = (g, t = 34) => `<svg class="ep" width="${t}" height="${t * 1.25}" viewBox="0 0 32 40" aria-hidden="true"><path d="M16 39C16 39 30 25 30 15A14 14 0 1 0 2 15C2 25 16 39 16 39Z" fill="${GRAVITES[g][1]}" stroke="#FFFFFF" stroke-width="2"/><text x="16" y="21" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700">${GRAVITES[g][2]}</text></svg>`;
const icoSig = g => L.divIcon({ className: "sig-pin", html: epingle(g), iconSize: [34, 43], iconAnchor: [17, 42] });

let G9 = null; // formulaire ouvert
/* ---------- Photos */
const PH9 = {}; let baseSig = null;
const ouvrirSig = () => baseSig || (baseSig = new Promise((ok, ko) => { const r = indexedDB.open("cf-signalements", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
async function photosSig(id, l) { const b = await ouvrirSig(); await new Promise((ok, ko) => { const t = b.transaction("photos", "readwrite"), m = t.objectStore("photos"); l && l.length ? m.put(l, id) : m.delete(id); t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error); }); }
function viderPhotosSig() { Object.keys(PH9).forEach(k => delete PH9[k]); ouvrirSig().then(b => b.transaction("photos", "readwrite").objectStore("photos").clear()).catch(() => {}); }
ouvrirSig().then(b => { const c = b.transaction("photos").objectStore("photos").openCursor(); c.onsuccess = () => { const x = c.result; if (x) { PH9[x.key] = x.value; x.continue(); } else if (G9 && G9.garde && PH9[G9.x.id]) { G9.photos.unshift(...PH9[G9.x.id]); G9.garde = 0; photosForm(); } else if (route().page === "signalements" && document.querySelector(".cf-detail [data-sig]")) rendre(); }; }).catch(() => {});
async function reduireSig(f) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .82); } finally { URL.revokeObjectURL(u); } }
function agrandirSig(src) { const d = document.createElement("dialog"); d.className = "sig-grand"; d.innerHTML = `<img src="${src}" alt="Photo du signalement"><button type="button" class="cf-btn">Fermer</button>`; d.addEventListener("click", () => d.close()); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal(); }

/* ---------- Fiche, à la carte comme dans la liste */
function ficheSig(x, fermer, carte) {
  const reg = x.statut === "regle", ph = PH9[x.id] || [];
  return `<div style="display:flex;gap:8px"><div><div class="cf-meta">Signalement · ${esc(x.qui || "")}</div><h2>${esc(x.motif)}</h2></div>${fermer}</div>
    <dl><dt>Gravité</dt><dd><span class="sig-g"><i style="background:${GRAVITES[x.gravite][1]}"></i>${GRAVITES[x.gravite][0]}</span></dd><dt>Parcelle</dt><dd><a href="${lien("parcelles", { id: x.parcelle })}">${esc(nomParcSig(x))}</a></dd><dt>Vu le</dt><dd>${quandSig(x)}</dd><dt>Position</dt><dd>${x.gps.map(v => v.toFixed(5)).join(", ")}</dd>${reg ? `<dt>Réglé le</dt><dd>${dateC(x.regle_le, true)}${x.regle_par ? ", " + esc(x.regle_par) : ""}</dd>` : ""}</dl>
    ${x.commentaire ? `<p class="sig-com">${esc(x.commentaire)}</p>` : ""}
    ${ph.length ? `<div class="sig-ph">${ph.map((p, i) => `<button type="button" data-sig="voir" data-id="${x.id}" data-i="${i}" aria-label="Agrandir la photo ${i + 1}"><img src="${p}" alt=""></button>`).join("")}</div>` : x.photos ? `<p class="cf-aide">${x.photos} photo${x.photos > 1 ? "s" : ""}, dans l'appareil qui a fait le signalement.</p>` : ""}
    <div class="sig-act"><button type="button" class="cf-btn ${reg ? "" : "cf-btn-principal"}" data-sig="${reg ? "rouvrir" : "regler"}" data-id="${x.id}">${reg ? "Rouvrir" : "Marquer comme réglé"}</button><a class="cf-btn" href="${lien("signalement", { id: x.id })}">Modifier</a>${carte ? "" : `<a class="cf-btn" href="${lien("carte", { signalement: x.id })}">Voir sur la carte</a>`}<a class="cf-btn cf-btn-lien" href="https://www.google.com/maps/dir/?api=1&destination=${x.gps.join(",")}" target="_blank" rel="noopener">Y aller</a></div>`;
}
const ligneSig = x => `<li><a href="${lien("signalements", { id: x.id })}">${epingle(x.gravite, 24)}<span><strong>${esc(x.motif)}</strong><small>${esc(nomParcSig(x))} · ${quandSig(x)}</small></span></a></li>`;
function blocSignalements() { const l = sigsOuverts(); return l.length ? `<div class="tete"><h2>Signalements</h2><a href="${lien("signalements")}">${l.length > 4 ? `Voir les ${l.length}` : "Tout voir"}</a></div><ul class="fil sig-fil">${l.slice(0, 4).map(ligneSig).join("")}</ul>` : ""; }
const encadreSig = p => `<section class="sig-encadre">${epingle("moyenne", 30)}<div><h2>Un problème dans les vignes ?</h2><p>Piquet cassé, fil, maladie : il reste sur la carte jusqu'à ce qu'il soit réglé.</p></div><a class="cf-btn cf-btn-principal" href="${lien("signalement", { parcelle: p ? p.id : "" })}">Ajouter un signalement</a></section>`;

/* ---------- Liste */
function vSignalements(q) {
  const r = q.get("o") === "regles", ouverts = sigsOuverts(), regles = sigs().filter(x => x.statut === "regle").sort((a, b) => b.regle_le.localeCompare(a.regle_le)), sel = sigParId(q.get("id")), l = (sel ? sel.statut === "regle" : r) ? regles : ouverts, o = l === regles ? "regles" : "";
  const ong = (k, t, n) => `<a href="${lien("signalements", { o: k })}" ${k === o ? 'aria-current="page"' : ""}>${t}${n ? `<span class="cf-compte">${n}</span>` : ""}</a>`;
  return { titre: "Signalements", barre: `<div class="cf-barre"><h1>Signalements</h1><div class="cf-actions"><a class="cf-btn" href="${lien("carte")}">Voir la carte</a><a class="cf-btn cf-btn-principal" href="${lien("signalement")}">Ajouter un signalement</a></div></div><nav class="cf-onglets" aria-label="Signalements">${ong("", "À régler", ouverts.length)}${ong("regles", "Réglés", regles.length)}</nav>`,
    contenu: `<div class="zone"><div class="principal">${l.length ? `<table class="cf-tableau"><thead><tr><th>Motif</th><th>Gravité</th><th>Parcelle</th><th>Vu le</th></tr></thead><tbody>${l.map(x => { const h = lien("signalements", { o, id: x.id }); return `<tr data-href="${h}" ${sel === x ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${h}">${esc(x.motif)}</a></td><td><span class="sig-g"><i style="background:${GRAVITES[x.gravite][1]}"></i>${GRAVITES[x.gravite][0]}</span></td><td>${esc(nomParcSig(x))}</td><td>${quandSig(x)}</td></tr>`; }).join("")}</tbody></table>` : `<p class="vide">${o ? "Aucun signalement réglé." : "Rien à régler."}</p>`}</div>${sel ? `<section class="cf-detail" aria-label="Signalement">${ficheSig(sel, `<a class="fermer" href="${lien("signalements", { o })}" aria-label="Fermer">×</a>`)}</section>` : ""}</div>` };
}

/* ---------- Formulaire */
/* Mètres entre un point et le bord d'une parcelle ; 0 si on est dedans */
function ecartParcelle(pt, id) {
  const kx = 111320 * Math.cos(pt[0] * Math.PI / 180), ky = 110574; let m = Infinity;
  (contourDe(id) || []).forEach(([, r]) => { if (dansContour(pt, r)) m = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length], ax = (a[1] - pt[1]) * kx, ay = (a[0] - pt[0]) * ky, dx = (b[1] - a[1]) * kx, dy = (b[0] - a[0]) * ky, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy)); }); }); return m;
}
function parcelleIci(pt, marge) { const l = S.parcelles.filter(p => p.actif).map(p => [ecartParcelle(pt, p.id), p]).sort((a, b) => a[0] - b[0]); return l.length && l[0][0] <= marge ? l[0][1] : null; }
function vSignalement(q) {
  const x = sigParId(q.get("id")), d = new Date(), p0 = parc(q.get("parcelle"));
  arreterGps(); G9 = { x, gps: x ? [...x.gps] : null, main: !!x, photos: x ? [...(PH9[x.id] || [])] : [], garde: x && x.photos && !(PH9[x.id] || []).length ? x.photos : 0 };
  const grp = S.societes.filter(s => s.actif).map(s => { const l = S.parcelles.filter(p => p.societe_id === s.id && p.actif).sort((a, b) => a.nom.localeCompare(b.nom)); return l.length ? `<optgroup label="${esc(Domaine.societe(s.nom))}">${l.map(p => `<option value="${p.id}" ${(x ? x.parcelle : p0 && p0.id) === p.id ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}</optgroup>` : ""; }).join("");
  return { titre: "Signalement", barre: `<div class="cf-barre"><h1>${x ? "Modifier le signalement" : "Ajouter un signalement"}</h1></div>`,
    contenu: `<form class="sig-form" data-sigform="${x ? x.id : ""}" autocomplete="off"><div class="sig-c"><div id="sig-carte" role="application" aria-label="Photo aérienne : touchez l'endroit du problème"></div><div class="sig-pos"><button type="button" class="cf-btn" data-sig="gps">Ma position</button><p id="sig-info" aria-live="polite"></p></div></div>
      <div class="sig-ch"><label class="cf-label">Parcelle<span class="cf-champ"><select name="parcelle" required><option value="">Choisir…</option>${grp}</select></span></label>
      <div class="sig-2"><label class="cf-label">Date<span class="cf-champ"><input type="date" name="date" required max="${auj()}" value="${x ? x.date : auj()}"></span></label><label class="cf-label">Heure<span class="cf-champ"><input type="time" name="heure" value="${x ? x.heure : d.toTimeString().slice(0, 5)}"></span></label></div>
      <label class="cf-label">Motif<span class="cf-champ"><input name="motif" required maxlength="80" value="${esc(x ? x.motif : "")}" placeholder="Ex. : piquet cassé"></span></label>
      <fieldset class="sig-gr"><legend>Gravité</legend><div>${Object.entries(GRAVITES).map(([k, [n, c]]) => `<label><input type="radio" name="gravite" value="${k}" ${(x ? x.gravite : "moyenne") === k ? "checked" : ""}><span><i style="background:${c}"></i>${n}</span></label>`).join("")}</div></fieldset>
      <div class="cf-label">Photos (facultatif)<div class="sig-ph" id="sig-photos"></div></div>
      <label class="cf-label">Commentaire (facultatif)<span class="cf-champ"><textarea name="commentaire" rows="3">${esc(x ? x.commentaire : "")}</textarea></span></label>
      <p class="cf-alerte cf-alerte-erreur" id="sig-err" role="alert" hidden></p>
      <div class="sig-act"><button class="cf-btn cf-btn-principal">Enregistrer</button><a class="cf-btn" href="${x ? lien("signalements", { id: x.id }) : lien("saisie")}">Annuler</a>${x ? `<button type="button" class="cf-btn cf-btn-danger" data-sig="supprimer" data-id="${x.id}">Supprimer</button>` : ""}</div></div></form>`,
    apres: () => { photosForm(); infoSig(); const go = () => { if (document.getElementById("sig-carte") && !window.__carte && window.L) carteSig(); }, js = document.getElementById("js-carte"); if (window.L) setTimeout(go, 40); else js.addEventListener("load", go, { once: true }); if (!x && matchMedia("(pointer: coarse)").matches) localiser(); } };
}
function carteSig() {
  const map = G9.map = window.__carte = L.map("sig-carte", { zoomControl: false, maxZoom: 20 }); L.control.zoom({ zoomInTitle: "Rapprocher", zoomOutTitle: "Éloigner" }).addTo(map); map.attributionControl.setPrefix(false);
  L.tileLayer("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg", { maxNativeZoom: 19, maxZoom: 20, attribution: "© IGN – Géoplateforme" }).addTo(map);
  const f = formSig(), p = parc(f.parcelle.value), tous = S.parcelles.filter(z => z.actif && contourDe(z.id)); G9.traces = L.layerGroup().addTo(map); tracerSig();
  if (G9.gps) map.setView(G9.gps, 18); else if (p) surParcelle(p); else { const ici = tous.filter(z => z.societe_id === soc().id), w = (ici.length ? ici : tous).flatMap(z => contourDe(z.id).flatMap(c => c[1])); w.length ? map.fitBounds(L.latLngBounds(w)) : map.setView([47.33, 2.83], 12); }
  map.on("click", e => poserSig([e.latlng.lat, e.latlng.lng], true)); if (G9.gps) repereSig();
}
const formSig = () => document.querySelector("[data-sigform]").elements;
function tracerSig() { if (!G9.map) return; const id = +formSig().parcelle.value; G9.traces.clearLayers(); S.parcelles.forEach(p => { if (p.actif) (contourDe(p.id) || []).forEach(([, r]) => L.polygon(r, { color: p.id === id ? "#FFCB3D" : "#FFFFFF", weight: p.id === id ? 3 : 1.5, opacity: .9, fill: p.id === id, fillOpacity: .1, interactive: false }).addTo(G9.traces)); }); }
function surParcelle(p) { const c = contourDe(p.id), g = gpsLL(p.gps); if (c) G9.map.fitBounds(L.latLngBounds(c.flatMap(z => z[1])), { padding: [30, 30], maxZoom: 19 }); else if (g) G9.map.setView(g, 17); }
function repereSig() {
  const g = formSig().gravite.value; if (!G9.map || !G9.gps) return;
  if (!G9.m) G9.m = L.marker(G9.gps, { icon: icoSig(g), draggable: true, title: "Glissez pour déplacer" }).addTo(G9.map).on("dragend", e => { const z = e.target.getLatLng(); poserSig([z.lat, z.lng], true); }); else G9.m.setLatLng(G9.gps).setIcon(icoSig(g));
}
/* Le repère choisit la parcelle : celle où il se trouve, ou la plus proche si le GPS tombe juste à côté */
function poserSig(pt, main, precision) {
  if (main) { G9.main = true; arreterGps(); } G9.gps = pt.map(v => +v.toFixed(6)); G9.precision = precision; repereSig();
  const p = parcelleIci(pt, main ? 5 : Math.min(60, Math.max(15, precision || 15))); if (p) formSig().parcelle.value = p.id; else if (!main) formSig().parcelle.value = ""; G9.hors = !p; tracerSig(); infoSig();
}
function infoSig(t) { const e = document.getElementById("sig-info"); if (!e) return; e.textContent = t || (G9.gps ? G9.gps.map(v => v.toFixed(5)).join(", ") + (G9.precision > 30 ? `. Position à ${Math.round(G9.precision)} m près : glissez le repère si besoin.` : G9.hors ? ". Hors des parcelles : choisissez la plus proche." : "") : "Touchez la photo à l'endroit du problème."); }
let veille = null; function arreterGps() { if (veille) { navigator.geolocation.clearWatch(veille.id); clearTimeout(veille.fin); veille = null; } }
function localiser() {
  if (!navigator.geolocation) { infoSig("Cet appareil ne donne pas sa position. Touchez la photo à l'endroit du problème."); return; }
  arreterGps(); infoSig("Recherche de votre position…"); let mieux = Infinity, moi = G9; const v = veille = {};
  /* Le GPS s'affine en quelques secondes : on garde la meilleure mesure */
  v.id = navigator.geolocation.watchPosition(r => { if (veille !== v) return; if (G9 !== moi || route().page !== "signalement") { arreterGps(); return; } const a = r.coords.accuracy; if (a >= mieux) return; const premier = mieux === Infinity; mieux = a; poserSig([r.coords.latitude, r.coords.longitude], false, a); if (G9.map) G9.map.setView(G9.gps, premier ? (a > 200 ? 15 : 18) : G9.map.getZoom()); if (a <= 8) arreterGps(); },
    e => { if (veille !== v) return; arreterGps(); if (mieux === Infinity && document.getElementById("sig-info")) infoSig(e.code === 1 ? "Position refusée. Touchez la photo à l'endroit du problème." : "Position introuvable. Touchez la photo à l'endroit du problème."); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
  v.fin = setTimeout(() => { if (veille === v && mieux < Infinity) arreterGps(); }, 20000);
}
function photosForm() { const z = document.getElementById("sig-photos"); if (z) z.innerHTML = G9.photos.map((p, i) => `<span class="sig-v"><img src="${p}" alt="Photo ${i + 1}"><button type="button" data-sig="phoff" data-i="${i}" aria-label="Retirer la photo ${i + 1}">×</button></span>`).join("") + `<label class="sig-plus"><span>Ajouter</span><input type="file" accept="image/*" multiple data-sigphoto></label>`; }

/* ---------- Pins de la carte du domaine */
function pinsCarte(map, societe, ouvrir) {
  const c = L.layerGroup().addTo(map); sigsOuverts().reverse().forEach(x => { const p = parc(x.parcelle); if (societe && p && String(p.societe_id) !== societe) return; L.marker(x.gps, { icon: icoSig(x.gravite), title: x.motif, alt: "Signalement : " + x.motif, zIndexOffset: 1000 - RANG_G[x.gravite] * 100, bubblingMouseEvents: false }).on("click", () => ouvrir(x)).addTo(c); }); return c;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-sig]"); if (!b) return; const a = b.dataset.sig, x = sigParId(b.dataset.id);
  if (a === "gps") localiser();
  else if (a === "phoff") { G9.photos.splice(+b.dataset.i, 1); photosForm(); }
  else if (a === "voir") agrandirSig(PH9[x.id][+b.dataset.i]);
  else if (a === "regler") { x.statut = "regle"; x.regle_le = auj(); x.regle_par = Domaine.utilisateur().nom; sauver(); flash("Signalement réglé. Il est rangé dans « Réglés »."); if (route().page === "signalements") aller("signalements"); else rendre(); }
  else if (a === "rouvrir") { x.statut = "ouvert"; delete x.regle_le; delete x.regle_par; sauver(); flash("Signalement rouvert."); rendre(); }
  else if (a === "supprimer" && confirm(`Supprimer le signalement « ${x.motif} » et ses photos ?`)) { S.signalements = sigs().filter(z => z !== x); delete PH9[x.id]; photosSig(x.id, null).catch(() => {}); sauver(); flash("Signalement supprimé."); aller("signalements"); }
});
document.addEventListener("change", async e => {
  const t = e.target; if (!t.closest || !t.closest("[data-sigform]")) return;
  if (t.name === "gravite") repereSig();
  else if (t.name === "parcelle") { const p = parc(t.value); tracerSig(); if (p && (!G9.gps || ecartParcelle(G9.gps, p.id) > 60)) { arreterGps(); const c = contourDe(p.id); G9.gps = (c ? milieuContour(c[0][1]) : gpsLL(p.gps) || null); G9.precision = 0; if (G9.map) { surParcelle(p); repereSig(); } G9.hors = false; infoSig(G9.gps ? "Repère au milieu de la parcelle : glissez-le à l'endroit du problème." : ""); } else { G9.hors = false; infoSig(); } }
  else if (t.dataset.sigphoto !== undefined) { const moi = G9, l = [...t.files]; t.value = ""; let ko = 0; for (const f of l) { try { moi.photos.push(await reduireSig(f)); } catch (z) { ko++; } } if (G9 === moi) { photosForm(); const er = document.getElementById("sig-err"); er.hidden = !ko; if (ko) er.textContent = "Une image ne peut pas être lue. Essayez en JPEG ou PNG."; } }
});
document.addEventListener("submit", async e => {
  const f = e.target; if (f.dataset.sigform === undefined) return; e.preventDefault(); const v = f.elements, er = document.getElementById("sig-err"), motif = v.motif.value.trim();
  const pb = !motif ? "Le motif manque." : !v.parcelle.value ? "Choisissez la parcelle." : !G9.gps ? "Touchez la photo à l'endroit du problème." : ""; if (pb) { er.hidden = false; er.textContent = pb; return; }
  arreterGps(); const x = G9.x || { id: "s" + Date.now().toString(36), statut: "ouvert", qui: Domaine.utilisateur().nom }, ph = G9.photos;
  Object.assign(x, { parcelle: +v.parcelle.value, gps: G9.gps, date: v.date.value, heure: v.heure.value, motif, gravite: v.gravite.value, commentaire: v.commentaire.value.trim(), photos: ph.length || G9.garde }); S.signalements = sigs(); if (!G9.x) S.signalements.push(x); G9.x = x; sauver();
  if (ph.length || (!G9.garde && PH9[x.id])) { if (ph.length) PH9[x.id] = ph; else delete PH9[x.id]; try { await photosSig(x.id, ph); } catch (z) { flash("Signalement enregistré, mais cet appareil n'a pas pu garder les photos.", "erreur"); } }
  flash("Signalement posé sur la carte."); aller("carte", { signalement: x.id });
});
