/* Commandes : étiquettes des habillages sur les bouteilles, étiquettes collées sur les cartons, fiche détaillée (« i »),
   box et personnes notés à l'étiquetage. */
"use strict";
/* ---------- Photos d'un habillage : celle ajoutée dans Habillages, sinon l'étiquette du domaine (commandes-etiquettes.js) */
const etqDe = (cid, hb) => { if (!hb) return null; const n = etqDom(hab(hb), cuv(cid)); return PHOTOS[`${hb}:etq`] || (n && exImg(n)) || null; };
const contreDe = (hb, cid) => { const n = contreDom(hab(hb), cuv(cid)); return PHOTOS[`${hb}:contre`] || (n && exImg(n)) || null; };
/* Un vin étiqueté sous plusieurs habillages garde l'étiquette blanche */
const habUnique = p => new Set(p.l.map(x => x.l.hab)).size === 1 ? p.l[0].l.hab : null;
const expo = o => o.export ? `<span class="exp">Export</span>` : "";

/* ---------- Étiquettes collées sur les cartons : une seule face, quatre places */
/* « Fragile » et « Haut » ne se proposent plus (Étienne, 02/01/2027) : gardés pour les commandes qui les ont déjà */
const STK = { etq: "Étiquette de l'habillage", contre: "Contre-étiquette de l'habillage", fragile: "Fragile", haut: "Haut", import: "Importateur", lot: "Vin, lot, code-barres" };
const PLACES = ["en haut à gauche", "en haut à droite", "en bas à gauche", "en bas à droite"];
const propreEtc = l => (Array.isArray(l) ? l : []).filter(e => e && STK[e.s] && [0, 1, 2, 3].includes(e.pos)).slice(0, 4).map(e => ({ s: e.s, pos: e.pos }));
const svgUri = (w, h, corps) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial" text-anchor="middle"><rect width="${w}" height="${h}" fill="#fff"/>${corps}</svg>`);
const xml = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function stkImg(s, cid, hb, o) {
  if (s === "etq") return etqDe(cid, hb) || svgUri(150, 200, `<rect x="4" y="4" width="142" height="192" fill="none" stroke="#888"/><text x="75" y="105" font-size="18">Étiquette</text>`);
  if (s === "contre") return contreDe(hb, cid) || svgUri(150, 200, `<rect x="4" y="4" width="142" height="192" fill="none" stroke="#888"/><text x="75" y="105" font-size="18">Contre-étiquette</text>`);
  if (s === "fragile") return svgUri(200, 150, `<rect x="5" y="5" width="190" height="140" fill="none" stroke="#C8281E" stroke-width="8"/><g fill="#C8281E" font-weight="700"><text x="100" y="84" font-size="40">FRAGILE</text><text x="100" y="112" font-size="14" letter-spacing="2">VERRE · VINS</text></g>`);
  if (s === "haut") return svgUri(160, 160, `<rect x="4" y="4" width="152" height="152" fill="none" stroke="#111" stroke-width="6"/><path d="M52 24l22 32H60v48H44V56H30zM108 24l22 32h-14v48h-16V56H86zM28 112h104v10H28z" fill="#111"/><text x="80" y="144" font-size="18" font-weight="700">HAUT</text>`);
  const c = cuv(cid), nb = (o && o.carton) || 12;
  /* Comme celles du domaine : importateur, puis vin, lot et code-barres (barres dessinées, pas un vrai code) */
  if (s === "import") return svgUri(200, 210, `<rect x="2" y="2" width="196" height="206" fill="none" stroke="#111" stroke-width="1.5"/><g font-family="Georgia,serif"><text x="100" y="32" font-size="21" font-weight="700">IMPORTED BY:</text><text x="100" y="56" font-size="13">${xml(o && o.nom || "Nom de l'importateur").toUpperCase()}</text><text x="100" y="74" font-size="13">${xml(o && o.ville || "").toUpperCase()}</text></g><g font-size="14"><text x="100" y="106">STILL TABLE WINE</text><text x="100" y="126">PRODUCT OF FRANCE</text><text x="100" y="146">${nb} BOTTLES</text><text x="100" y="166">NET CONTENTS</text><text x="100" y="186">${String(nb * (+c.cl || 75) / 100)} LITERS</text></g>`);
  const coul = { blanc: "BLANC", rouge: "ROUGE", rose: "ROSÉ" }[c.coul] || "", vin = appellation(c.nom) === "M" ? "MENETOU-SALON" : "SANCERRE";
  return svgUri(220, 170, `<rect x="2" y="2" width="216" height="166" fill="none" stroke="#111" stroke-width="1.5"/><g><text x="110" y="42" font-size="${vin.length > 9 ? 22 : 34}">${vin}</text><text x="110" y="76" font-size="30">${coul}</text><text x="110" y="106" font-size="26">${c.mill || ""}</text></g><text x="52" y="146" font-size="${o && o.lot ? 15 : 20}">${xml(o && o.lot ? o.lot : "L.0000")}</text><path d="M104 118v36M108 118v36M114 118v36M122 118v36M126 118v36M134 118v36M142 118v36M146 118v36M156 118v36M164 118v36M168 118v36M178 118v36M186 118v36M192 118v36M202 118v36" stroke="#111" stroke-width="3"/>`);
}
const infosStk = o => { const c = cli(o.client); return { nom: c.nom, ville: o.adresse ? o.adresse.ville : c.ville, lot: o.lot && o.lot.num, carton: o.lignes[0] && +o.lignes[0].carton }; };
function faceCarton(etc, cid, hb, infos, choix) {
  return `<div class="face ${choix != null ? "choix" : ""}">${[0, 1, 2, 3].map(p => { const e = etc.find(x => x.pos === p), dedans = e ? `<img src="${stkImg(e.s, cid, hb, infos)}" alt="${STK[e.s]}"><span>${STK[e.s]}</span>` : choix != null ? `<i>+</i><span>${PLACES[p]}</span>` : "";
    return choix != null ? `<button type="button" data-act="etcplace" data-p="${p}" class="${e ? "pris" : ""} ${choix === p ? "ici" : ""}" aria-label="${e ? `Retirer ${STK[e.s]}, ${PLACES[p]}` : `Place ${PLACES[p]}`}">${dedans}</button>` : `<div class="${e ? "pris" : ""}">${dedans}</div>`; }).join("")}</div>`;
}
/* Le panneau de choix, dans « Ajouter une commande » */
function panneauEtc() {
  const a = ui.aj, o = ajCommande(), l = o.lignes[0], c = a.nouveau ? { nom: a.nom, ville: "" } : a.client ? cli(a.client) : null;
  const infos = c ? { nom: c.nom, ville: c.ville, carton: +l.carton } : null, libre = [0, 1, 2, 3].find(p => !a.brouillon.some(e => e.pos === p)), ici = a.place != null && !a.brouillon.some(e => e.pos === a.place) ? a.place : libre;
  return `<h3>Étiquettes cartons</h3><p class="muted">Jusqu'à 4, sur une seule face. Touchez une étiquette pour la poser, touchez-la sur le carton pour la retirer.</p>
  <div class="etc">${faceCarton(a.brouillon, l.cuvee, l.hab, infos, ici ?? -1)}<div class="etc-lib">${[["De l'habillage", ["etq", "contre"]], ["À scanner, importateur", ["lot", "import"]]].map(([t, liste]) => `<h4>${t}</h4><div>${liste.map(s => `<button type="button" data-act="etcmettre" data-s="${s}" ${ici === undefined ? "disabled" : ""}><img src="${stkImg(s, l.cuvee, l.hab, infos)}" alt=""><span>${STK[s]}</span></button>`).join("")}</div>`).join("")}</div></div>
  <div class="actions"><span>${a.brouillon.length} sur 4</span><span class="sp"></span><button type="button" class="btn" data-act="etcannul">Annuler</button><button type="button" class="btn p" data-act="etcok">Valider</button></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled || !ui.aj) return; const a = ui.aj, act = b.dataset.act;
  if (act === "etcouvrir") { a.brouillon = a.etc.slice(); a.place = null; }
  else if (act === "etcplace") { const p = +b.dataset.p, x = a.brouillon.findIndex(y => y.pos === p); if (x >= 0) a.brouillon.splice(x, 1); a.place = p; }
  else if (act === "etcmettre") { const pris = p => a.brouillon.some(y => y.pos === p); const p = a.place != null && !pris(a.place) ? a.place : [0, 1, 2, 3].find(x => !pris(x)); if (p === undefined) return; a.brouillon.push({ s: b.dataset.s, pos: p }); a.place = null; }
  else if (act === "etcok") { a.etc = a.brouillon; a.brouillon = null; }
  else if (act === "etcannul") a.brouillon = null;
  else return;
  ajRedessiner();
});

/* ---------- Box et personnes, à l'étiquetage */
const nn = n => String(n).padStart(2, "0");
/* « numéro de mise/numéro de box » : le numéro de mise est tapé à la main et peut contenir une barre */
const deBox = b => { const k = b.lastIndexOf("/"); return [b.slice(0, k), b.slice(k + 1)]; };
const boxTxtCourt = l => { const m = new Map(); (l.box || []).forEach(b => { const [num, n] = deBox(b); if (!m.has(num)) m.set(num, []); m.get(num).push(nn(n)); }); return [...m].map(([num, ns]) => ({ num, ns: ns.sort() })); };
/* Initiales : la première lettre ; deux personnes qui commencent pareil gardent le début de leur nom (KMou, KMon) */
const etiqueteurs = garde => [...new Set([...Domaine.personnes().filter(p => p.actif && p.droit !== "Consultation" && p.apps.includes("commandes")).map(p => p.nom), ...(garde || [])])];
const courtes = n => { const m = n.split(/[\s-]+/).filter(Boolean); return m.map(x => x[0].toUpperCase()).join(""); };
function initiales(n) {
  const i = courtes(n); if (etiqueteurs([n]).filter(x => courtes(x) === i).length < 2) return i;
  const m = n.split(/[\s-]+/).filter(Boolean); return m.length > 1 ? m[0][0] + m[1].replace(/\./g, "") : n.slice(0, 3);
}
function traceBoutons(o, x) {
  const l = x.l, cle = `${o.id}:${x.i}`, box = boxTxtCourt(l), qui = l.qui || [];
  const b = (k, val, vide, lib) => `<button type="button" class="${val ? "rempli" : ""}" data-act="tpan" data-v="${cle}:${k}" aria-expanded="${ui.pan === `${cle}:${k}`}"><small>${lib}</small><b>${val || vide}</b></button>`;
  return `<span class="tb-trace">${b("box", box.map(g => g.ns.join(" ")).join(" · "), "—", "Box")}${b("qui", qui.map(n => esc(initiales(n))).join(" "), "—", "Fait par")}</span>`;
}
function tracePanneau(o, x) {
  const [id, i, k] = (ui.pan || "").split(":"); if (id !== o.id || +i !== x.i) return "";
  const l = x.l, cx = (k, v, txt) => `<button type="button" role="checkbox" aria-checked="${(l[k] || []).includes(v)}" data-act="tcoche" data-id="${o.id}" data-i="${x.i}" data-k="${k}" data-v="${esc(v)}">${txt}</button>`;
  if (k === "qui") return `<div class="tb-pan">${etiqueteurs(l.qui).map(n => cx("qui", n, `<b>${esc(initiales(n))}</b> ${esc(n)}`)).join("")}</div>`;
  const coche = m => (l.box || []).filter(b => deBox(b)[0] === m.num).map(b => +deBox(b)[1]), pris = new Set((l.box || []));
  const numeros = m => Array.from({ length: Math.max(m.box || 0, ...coche(m)) }, (_, n) => n + 1).filter(n => ui.vides || !boxVide(m, n) || pris.has(`${m.num}/${n}`));
  const toutes = misesDe(S, l.cuvee).filter(m => m.box > 0 || coche(m).length), mises = toutes.filter(m => numeros(m).length);
  const puce = (m, n) => ui.vides ? `<button type="button" role="checkbox" aria-checked="${boxVide(m, n)}" class="${boxVide(m, n) ? "vide" : ""}" data-act="tvide" data-m="${esc(m.num)}" data-n="${n}" aria-label="Box ${nn(n)} vide">${nn(n)}</button>` : cx("box", `${m.num}/${n}`, nn(n));
  return `<div class="tb-pan">${ui.vides ? `<p class="tb-pv">Touchez les box vides : ils ne seront plus proposés. Touchez à nouveau pour en remettre un.</p>` : ""}${mises.map(m => `<div class="tb-pm"><span>Mise <b>${esc(m.num)}</b><small>${fmtD(m.date).replace(/^\S+\s/, "")}</small></span>${numeros(m).map(n => puce(m, n)).join("")}</div>`).join("") || `<p>${toutes.length ? "Tous les box de ce vin sont vides." : "Aucun box connu pour ce vin : leur nombre se note dans Cave, à la mise en bouteille."}</p>`}${toutes.length ? `<button type="button" class="tb-vides" data-act="tvides">${ui.vides ? "Terminé" : "Box vide"}</button>` : ""}</div>`;
}
/* Ce qui arrive par le canal : des textes courts, et les mises suivent les box cochés */
function noterTrace(l, patch) {
  if ("box" in patch) { l.box = (Array.isArray(patch.box) ? patch.box : []).map(String).filter(b => /^.{1,40}\/\d{1,3}$/.test(b)).slice(0, 60); const m = [...new Set(l.box.map(b => deBox(b)[0]))]; if (m.length) l.mises = m; }
  if ("qui" in patch) l.qui = (Array.isArray(patch.qui) ? patch.qui : []).map(n => String(n).slice(0, 30)).slice(0, 12);
}

/* ---------- La fiche détaillée */
const bi = o => `<button type="button" class="bi" data-act="tfiche" data-id="${o.id}" aria-label="Fiche de la commande, ${esc(cli(o.client).nom)}">i</button>`;
function vFiche(o) {
  const c = cli(o.client), pal = enPalette(o), lignes = o.lignes.filter(alloc), etc = propreEtc(o.etc), l0 = lignes[0] || o.lignes[0], tr = (o.enl && o.enl.tr) || o.transp || "";
  const photo = (src, nom) => src ? `<figure><img src="${src}" alt="${nom}"><figcaption>${nom}</figcaption></figure>` : `<figure><div class="f-sans">Pas de photo</div><figcaption>${nom}</figcaption></figure>`;
  return `<div class="fiche"><header><h1>Commande ${o.num}, ${esc(c.nom)}</h1>${expo(o)}<span class="sp"></span><button type="button" data-act="tfermer">Fermer ×</button></header>
  <div class="f-envoi"><div><span>Date d'envoi</span><b>${o.enl ? fmtD(o.enl.date) : "Pas encore réservée"}</b><small>Souhaitée pour ${pourQuand(o).replace(/^[AD]/, x => x.toLowerCase())}</small></div><div><span>Transport</span><b>${esc(tr.split(" — ")[0]) || "À choisir"}</b>${o.via ? `<small>Livrer chez ${esc(o.via)}</small>` : ""}</div><div><span>Quantité</span><b>${pluriel(totBt(o), "bouteille")}</b><small>${pluriel(totCartons(o), "carton")}</small></div><div><span>Palettisation</span><b>${pal ? pluriel(nbPal(o), "palette") : "Vrac"}</b><small>environ ${poids(o)} kg</small></div></div>
  ${o.notes ? `<p class="f-note">${esc(o.notes)}</p>` : ""}
  <div class="f-corps"><div class="f-g"><h2>Habillage</h2>${lignes.map(x => { const h = hab(x.hab), im = impDe(o, x), box = boxTxtCourt(x); return `<section><div class="f-vin">${dessin(x.cuvee, 132, x.hab)}<div><b>${cuvLib(x.cuvee)}</b><span>${esc(h.nom)}</span><span>${pluriel(alloc(x), "bouteille")}</span><strong>${cartonsTxt(o, x)}</strong>${box.length ? `<span>Box ${box.map(g => `${g.ns.join(", ")} (${esc(g.num)})`).join(" · ")}</span>` : ""}${(x.qui || []).length ? `<span>Fait par ${x.qui.map(n => esc(n)).join(", ")}</span>` : ""}</div></div>
    <div class="f-photos">${photo(etqDe(x.cuvee, x.hab), "Étiquette")}${photo(contreDe(x.hab, x.cuvee), "Contre-étiquette")}<figure class="f-imp"><div>${im === undefined ? "À choisir au bureau" : im ? esc(im.texte || im.nom) : "Sans impression"}</div><figcaption>Impression carton</figcaption></figure></div></section>`; }).join("")}</div>
  <div class="f-d"><h2>Étiquettes sur le carton</h2>${etc.length ? `<p class="f-aide">Sur une seule face.</p>${faceCarton(etc, l0.cuvee, l0.hab, infosStk(o))}` : `<p class="f-aide">Aucune étiquette à coller sur les cartons.</p>`}
    <h2>Palettisation</h2><div class="f-pal">${pal ? vuePlan(o) : "<p>Cartons en vrac, sans palette.</p>"}</div></div></div></div>`;
}
