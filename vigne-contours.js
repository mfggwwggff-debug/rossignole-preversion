/* Contours des parcelles : les dessiner ou les corriger sur la photo aérienne, les reprendre d'un fichier Google Earth, les ressortir.
   Un contour modifié est rangé dans S.contours[id] et passe devant celui de contours-vigne.js. Forme : [[cépage ou 0, [[lat, lon], …]], …] */
const aresContour = r => { const k = 111320 * Math.cos((r[0] || [47])[0] * Math.PI / 180); let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += (p[1] - r[0][1]) * k * (q[0] - r[0][0]) * 110574 - (q[1] - r[0][1]) * k * (p[0] - r[0][0]) * 110574; }); return Math.abs(a) / 200; };
const aresPieces = l => l.reduce((t, [, r]) => t + (r.length > 2 ? aresContour(r) : 0), 0);
const milieuContour = r => [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length];
const dansContour = ([y, x], r) => { let d = false; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[0] > y) !== (b[0] > y) && x < (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) + a[1]) d = !d; }); return d; };
const cepagesDe = p => { const l = (p.parties || []).map(z => z.cepage); return [...new Set(l.length ? l : String(p.cepage || "").split(/\s+et\s+/i))].filter(Boolean); };
const ares1 = x => nb(Math.round(x * 10) / 10) + " a";
function poserContour(p, pieces) {
  (S.contours = S.contours || {})[p.id] = pieces.length ? pieces.map(([c, r]) => [c || 0, r.map(z => z.map(v => +v.toFixed(6)))]) : null;
  if (pieces.length && !gpsLL(p.gps)) p.gps = milieuContour(pieces[0][1]).map(v => v.toFixed(5)).join(", ");
}

/* ---------- Dessiner */
let D9 = null;
function vContour(q) {
  const p = S.parcelles.find(x => x.id === +q.get("id")); if (!p) return { titre: "Contour", contenu: `<p class="vide">Parcelle introuvable.</p>` };
  const ceps = cepagesDe(p), l = JSON.parse(JSON.stringify(contourDe(p.id) || []));
  D9 = { p, ceps, l: l.length ? l : [[ceps.length > 1 ? ceps[0] : 0, []]], i: 0, sel: -1, avant: [] };
  return { titre: "Contour " + p.nom, barre: `<div class="cf-barre"><h1>Contour de ${esc(p.nom)}</h1><div class="cf-actions"><a class="cf-btn" href="${lien("parcelles", { id: p.id })}">Annuler</a><button type="button" class="cf-btn cf-btn-principal" data-ct="enregistrer">Enregistrer</button></div></div>`,
    contenu: `<div class="ct"><div class="ct-haut"><div id="ct-pieces"></div><p id="ct-aide" class="cf-aide" aria-live="polite"></p></div><div id="ct-carte" role="application" aria-label="Photo aérienne : posez les coins de la parcelle"></div><div class="ct-bas"><span id="ct-aire"></span><span class="ct-outils"><button type="button" class="cf-btn" data-ct="retour">Revenir</button><button type="button" class="cf-btn" data-ct="point">Enlever le coin</button><button type="button" class="cf-btn" data-ct="vider">Redessiner</button></span></div></div>`,
    apres: () => { const go = () => { if (document.getElementById("ct-carte") && !window.__carte && window.L) carteContour(); }; window.L ? setTimeout(go, 40) : document.getElementById("js-carte").addEventListener("load", go, { once: true }); } };
}
function carteContour() {
  const el = document.getElementById("ct-carte"), map = window.__carte = L.map(el, { zoomControl: false, attributionControl: true, maxZoom: 20, doubleClickZoom: false }); L.control.zoom({ zoomInTitle: "Rapprocher", zoomOutTitle: "Éloigner" }).addTo(map); map.attributionControl.setPrefix(false);
  L.tileLayer("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg", { maxNativeZoom: 19, maxZoom: 20, attribution: "© IGN – Géoplateforme" }).addTo(map);
  const pts = D9.l.flatMap(x => x[1]), g = gpsLL(D9.p.gps), voisines = S.parcelles.filter(x => x.id !== D9.p.id && x.actif && contourDe(x.id));
  const cadrer = () => { if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 19 }); else if (g) map.setView(g, 17);
  else { const v = voisines.filter(x => x.societe_id === D9.p.societe_id && (!D9.p.ilot || x.ilot === D9.p.ilot)), w = (v.length ? v : voisines).flatMap(x => contourDe(x.id).flatMap(z => z[1])); w.length ? map.fitBounds(L.latLngBounds(w)) : map.setView([47.33, 2.83], 13); } }; cadrer();
  voisines.forEach(x => { contourDe(x.id).forEach(([, r]) => L.polygon(r, { color: "#FFFFFF", weight: 1.5, opacity: .8, dashArray: "4 4", fill: false, interactive: false }).addTo(map)); });
  D9.map = map; D9.couche = L.layerGroup().addTo(map); map.on("click", e => { if (D9.sel >= 0) { D9.sel = -1; dessinerContour(); return; } const r = D9.l[D9.i][1]; if (D9.ferme) return; noterCt(); r.push([e.latlng.lat, e.latlng.lng]); dessinerContour(); });
  D9.ferme = D9.l[0][1].length > 2; dessinerContour(); map.invalidateSize({ animate: false }); cadrer();
}
function noterCt() { D9.avant.push(JSON.stringify([D9.l, D9.i, D9.ferme])); if (D9.avant.length > 60) D9.avant.shift(); }
function dessinerContour() {
  const C = D9.couche; C.clearLayers(); const coul = c => /pinot/i.test(c || D9.p.cepage || "") ? "#F0566E" : "#FFCB3D";
  D9.l.forEach(([c, r], i) => { const ici = i === D9.i, o = { color: coul(c), weight: ici ? 3 : 2, fillOpacity: ici ? .22 : .12, interactive: !ici, bubblingMouseEvents: false }; if (!r.length) return;
    const f = (ici && !D9.ferme ? L.polyline(r, { ...o, dashArray: "6 5" }) : L.polygon(r, o)).addTo(C); if (!ici) f.on("click", () => changerCt(i));
    if (!ici) return;
    if (D9.ferme) r.forEach((a, k) => { const b = r[(k + 1) % r.length]; L.marker([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { icon: L.divIcon({ className: "ct-mi", iconSize: [28, 28] }), title: "Ajouter un coin ici" }).on("click", () => { noterCt(); r.splice(k + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); D9.sel = k + 1; dessinerContour(); }).addTo(C); });
    r.forEach((a, k) => { const m = L.marker(a, { draggable: true, icon: L.divIcon({ className: "ct-pt" + (k === D9.sel ? " sel" : "") + (!D9.ferme && k === 0 && r.length > 2 ? " fin" : ""), iconSize: [34, 34] }), zIndexOffset: 500, title: "Coin " + (k + 1) }).addTo(C);
      m.on("dragstart", noterCt).on("drag", e => { r[k] = [e.latlng.lat, e.latlng.lng]; f.setLatLngs(r); aireCt(); }).on("dragend", () => { D9.sel = k; dessinerContour(); })
        .on("click", () => { if (!D9.ferme && k === 0 && r.length > 2) { noterCt(); D9.ferme = true; D9.sel = -1; } else D9.sel = D9.sel === k ? -1 : k; dessinerContour(); }); }); });
  const r = D9.l[D9.i][1], lib = ([c], i) => c || (D9.l.length > 1 ? "Morceau " + (i + 1) : "La parcelle");
  document.getElementById("ct-pieces").innerHTML = joli(D9.l.map((x, i) => `<button type="button" class="ct-piece" data-ct="piece" data-i="${i}" aria-pressed="${i === D9.i}"><i style="background:${coul(x[0])}"></i>${esc(lib(x, i))}</button>`).join("") + (D9.ferme ? D9.ceps.length > 1 ? D9.ceps.map(c => `<button type="button" class="cf-btn cf-btn-lien" data-ct="ajouter" data-c="${esc(c)}">Ajouter un morceau en ${esc(c.toLowerCase())}</button>`).join("") : `<button type="button" class="cf-btn cf-btn-lien" data-ct="ajouter">Ajouter un morceau</button>` : ""));
  document.getElementById("ct-aide").textContent = !D9.ferme ? r.length > 2 ? "Touchez le premier coin pour fermer le contour." : "Touchez la photo à chaque coin de la parcelle." : D9.sel >= 0 ? "Glissez le coin, ou enlevez-le." : "Glissez un coin pour le déplacer. Un petit point ajoute un coin.";
  document.querySelector('[data-ct="point"]').disabled = D9.sel < 0 || (D9.ferme && r.length < 4); document.querySelector('[data-ct="retour"]').disabled = !D9.avant.length; aireCt();
}
function aireCt() { const a = aresPieces(D9.l); document.getElementById("ct-aire").innerHTML = a ? `<strong>${ares1(a)}</strong> dessinés · ${nb(D9.p.surface_ares)} a sur la fiche` : ""; }
function changerCt(i) { D9.i = i; D9.sel = -1; D9.ferme = D9.l[i][1].length > 2; dessinerContour(); }

/* ---------- Fichier Google Earth */
const nomPlat = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").toLowerCase().replace(/[^a-z0-9]/g, "");
const proche = (a, b) => { const g = x => { const m = []; for (let i = 0; i < x.length - 1; i++) m.push(x.slice(i, i + 2)); return m; }, A = g(a), B = g(b), n = A.length + B.length; let c = 0; A.forEach(z => { const i = B.indexOf(z); if (i >= 0) { c++; B.splice(i, 1); } }); return n ? 2 * c / n : 0; };
async function lireKml(f) {
  const b = new Uint8Array(await f.arrayBuffer()); if (b[0] !== 0x50 || b[1] !== 0x4B) return new TextDecoder().decode(b);
  const v = new DataView(b.buffer); let e = b.length - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;   /* .kmz : le même fichier, compressé */
  for (let n = v.getUint16(e + 10, true), o = v.getUint32(e + 16, true); n--;) { const t = v.getUint32(o + 20, true), ln = v.getUint16(o + 28, true), nom = new TextDecoder().decode(b.slice(o + 46, o + 46 + ln));
    if (/\.kml$/i.test(nom)) { const h = v.getUint32(o + 42, true), d = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true), x = b.slice(d, d + t); return v.getUint16(o + 10, true) ? new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : new TextDecoder().decode(x); }
    o += 46 + ln + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); }
  throw new Error("vide");
}
function contoursDuKml(t) {
  const d = new DOMParser().parseFromString(t, "text/xml"); if (d.querySelector("parsererror")) throw new Error("illisible");
  return [...d.getElementsByTagName("Placemark")].flatMap(m => { const nom = (m.getElementsByTagName("name")[0]?.textContent || "").trim() || "Sans nom";
    return [...m.getElementsByTagName("outerBoundaryIs")].map(o => { const r = (o.getElementsByTagName("coordinates")[0]?.textContent || "").trim().split(/\s+/).map(c => c.split(",").slice(0, 2).map(Number)).filter(c => c.length === 2 && c.every(isFinite)).map(([x, y]) => [+y.toFixed(6), +x.toFixed(6)]);
      if (r.length > 1 && r[0].join() === r[r.length - 1].join()) r.pop(); return { nom, r }; }).filter(x => x.r.length > 2); });
}
function associer(x) {
  const n = nomPlat(x.nom), l = S.parcelles.filter(p => p.actif), m = milieuContour(x.r);
  const p = l.find(p => nomPlat(p.nom) === n) || l.find(p => (contourDe(p.id) || []).some(([, r]) => dansContour(m, r)) || (gpsLL(p.gps) && dansContour(gpsLL(p.gps), x.r))) || l.map(p => [proche(nomPlat(p.nom), n), p]).sort((a, b) => b[0] - a[0]).filter(z => z[0] > .75).map(z => z[1])[0];
  x.pid = p ? p.id : 0;
}
function cepagePiece(p, x) { const c = cepagesDe(p); if (c.length < 2) return 0; const veut = /pinot|rouge/i.test(x.nom) ? /pinot/i : /sauvignon|blanc/i.test(x.nom) ? /sauvignon/i : null; return (veut && c.find(z => veut.test(z))) || ((contourDe(p.id) || []).find(([, r]) => dansContour(milieuContour(x.r), r)) || [0])[0]; }
let K9 = null;
const cleC = l => JSON.stringify([...l].map(([c, r]) => [c || 0, r]).sort((a, b) => a[1][0][0] - b[1][0][0] || a[1][0][1] - b[1][0][1]));
const piecesDe = pid => { const p = S.parcelles.find(z => z.id === pid); return K9.l.filter(x => x.pid === pid).map(x => [cepagePiece(p, x), x.r]); };
function vContours() {
  const change = K9 && K9.l.filter(x => x.pid <= 0 || x.pris || cleC(piecesDe(x.pid)) !== cleC(contourDe(x.pid) || [])), pareils = K9 && K9.l.length - change.length;
  const opts = x => `<option value="0">À choisir</option><option value="-1" ${x.pid === -1 ? "selected" : ""}>Nouvelle parcelle</option><option value="-2" ${x.pid === -2 ? "selected" : ""}>Ne pas reprendre</option>` + S.societes.filter(s => S.parcelles.some(p => p.societe_id === s.id)).map(s => `<optgroup label="${esc(Domaine.societe(s.nom))}">${S.parcelles.filter(p => p.actif && p.societe_id === s.id).sort((a, b) => a.nom.localeCompare(b.nom)).map(p => `<option value="${p.id}" ${p.id === x.pid ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}</optgroup>`).join("");
  const lignes = change && change.map(x => { const p = S.parcelles.find(z => z.id === x.pid), av = p && contourDe(p.id); x.pris = true; return `<tr><td class="cf-principal">${esc(x.nom)}</td><td><span class="cf-champ"><select data-ctp="${K9.l.indexOf(x)}" aria-label="Parcelle pour ${esc(x.nom)}">${opts(x)}</select></span></td><td class="cf-nombre">${ares1(aresContour(x.r))}</td><td>${x.pid === 0 ? `<span class="cf-statut cf-statut-attention">À choisir</span>` : x.pid === -2 ? "Laissé de côté" : x.pid === -1 ? "Parcelle à créer" : av ? "Contour changé" : "Premier contour"}</td></tr>`; }).join("");
  const reste = change ? change.filter(x => x.pid === 0).length : 0, utiles = change ? change.filter(x => x.pid > 0 || x.pid === -1).length : 0;
  return { titre: "Contours", barre: `<div class="cf-barre"><h1>Contours des parcelles</h1><div class="cf-actions"><a class="cf-btn" href="${lien("parcelles")}">Retour aux parcelles</a></div></div>`,
    contenu: `<div class="section"><h2>Reprendre un fichier Google Earth</h2><p>Dans Google Earth, enregistrez le dossier des parcelles en KML ou KMZ, puis choisissez-le ici. Rien ne change avant votre accord.</p>
      <p><label class="cf-btn ${K9 ? "" : "cf-btn-principal"} ct-fichier">Choisir le fichier<input type="file" accept=".kml,.kmz" data-ctf></label></p>
      ${K9 ? `<p><strong>${K9.l.length} contours lus.</strong> ${pareils ? `${pareils} sont déjà à jour.` : ""}</p>${change.length ? `<table class="cf-tableau"><thead><tr><th>Dans le fichier</th><th>Parcelle</th><th class="cf-nombre">Surface</th><th></th></tr></thead><tbody>${lignes}</tbody></table>
        <p class="ct-valider"><button type="button" class="cf-btn cf-btn-principal" data-ct="reprendre" ${utiles ? "" : "disabled"}>Reprendre ${utiles > 1 ? `ces ${utiles} contours` : "ce contour"}</button>${reste ? `<span class="cf-aide">Ceux qui restent « À choisir » ne seront pas repris.</span>` : ""}</p>` : `<p>Rien à changer.</p>`}` : ""}</div>
    <div class="section"><h2>Récupérer les contours</h2><p>Le fichier contient tous les contours à jour et s'ouvre dans Google Earth.</p><p><button type="button" class="cf-btn" data-ct="sortir">Télécharger les contours</button></p></div>` };
}
function kmlDomaine() {
  const pm = S.parcelles.filter(p => p.actif && contourDe(p.id)).map(p => contourDe(p.id).map(([c, r]) => `<Placemark><name>${esc(Domaine.titre(p.nom) + (c ? " " + c : ""))}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${[...r, r[0]].map(([a, o]) => `${o},${a},0`).join(" ")}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join("\n")).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Parcelles du domaine</name>\n${pm}\n</Document></kml>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-ct]"); if (!b) return; const a = b.dataset.ct;
  if (a === "piece") changerCt(+b.dataset.i);
  else if (a === "ajouter") { noterCt(); D9.l.push([b.dataset.c || 0, []]); changerCt(D9.l.length - 1); }
  else if (a === "retour") { [D9.l, D9.i, D9.ferme] = JSON.parse(D9.avant.pop()); D9.sel = -1; dessinerContour(); }
  else if (a === "point") { noterCt(); D9.l[D9.i][1].splice(D9.sel, 1); D9.sel = -1; dessinerContour(); }
  else if (a === "vider") { noterCt(); D9.l[D9.i][1] = []; changerCt(D9.i); }
  else if (a === "enregistrer") { const l = D9.l.filter(x => x[1].length > 2), p = D9.p; if (!l.length && !contourDe(p.id)) { document.getElementById("ct-aide").textContent = "Il faut au moins trois coins."; return; }
    if (!l.length && !confirm("Enlever le contour de cette parcelle ? Elle redeviendra un rond sur la carte.")) return;
    poserContour(p, l); journal(S.utilisateur, l.length ? "contour enregistré" : "contour enlevé", p.nom); sauver(); flash(l.length ? `Contour de ${p.nom} enregistré.` : `Contour de ${p.nom} enlevé.`); aller("parcelles", { id: p.id }); }
  else if (a === "sortir") { const u = URL.createObjectURL(new Blob([kmlDomaine()], { type: "application/vnd.google-earth.kml+xml" })), l = document.createElement("a"); l.href = u; l.download = "Parcelles domaine.kml"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  else if (a === "reprendre") { const crees = []; K9.l.filter(x => x.pid === -1).forEach(x => { const nom = x.nom.toUpperCase(); let p = S.parcelles.find(z => z.nom === nom && z.societe_id === soc().id); if (!p) { p = { id: nouvelId(S.parcelles), societe_id: soc().id, actif: 1, nom, surface_ares: Math.round(aresContour(x.r)), commune: null, code_insee: null, gps: null, cepage: null, appellation: null, ilot: null, plantation: null }; S.parcelles.push(p); crees.push(nom); } x.pid = p.id; });
    const ids = [...new Set(K9.l.filter(x => x.pris && x.pid > 0).map(x => x.pid))], neufs = ids.map(id => [id, piecesDe(id)]); neufs.forEach(([id, l]) => { const p = S.parcelles.find(z => z.id === id); poserContour(p, l); journal(S.utilisateur, "contour repris d'un fichier", p.nom); }); K9 = null; sauver();
    flash(`${ids.length > 1 ? ids.length + " parcelles mises" : "1 parcelle mise"} à jour.${crees.length ? ` À compléter (cépage, commune, îlot) : ${crees.join(", ")}.` : ""}`); aller("parcelles"); }
});
document.addEventListener("change", async e => {
  if (e.target.dataset.ctp) { K9.l[+e.target.dataset.ctp].pid = +e.target.value; rendre(); }
  else if ("ctf" in e.target.dataset && e.target.files[0]) { try { const l = contoursDuKml(await lireKml(e.target.files[0])); if (!l.length) throw new Error("vide"); l.forEach(associer); K9 = { l }; } catch (x) { K9 = null; flash("Aucun contour trouvé dans ce fichier. Il faut un fichier KML ou KMZ de Google Earth.", "erreur"); } rendre(); }
});
