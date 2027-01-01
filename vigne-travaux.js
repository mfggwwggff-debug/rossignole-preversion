/* Vigne : accueil, travaux sur plusieurs jours, formulaire en trois colonnes, frise du millésime. */
"use strict";
const FAMILLES = { hiver: "Travaux d'hiver", vert: "Travaux en vert", sol: "Sol", phyto: "Traitements et apports", recolte: "Vendange", autre: "Autres" };
const TYPES_T = { "Taille": ["Ta", "hiver"], "Tirage des bois": ["Ti", "hiver"], "Broyage des sarments": ["Br", "hiver"], "Pliage": ["Pl", "hiver"], "Ébourgeonnage": ["Éb", "vert"], "Relevage": ["Re", "vert"], "Rognage": ["Ro", "vert"],
  "Travail du sol": ["So", "sol"], "Désherbage": ["Dé", "sol"], "Fertilisation": ["Fe", "phyto"], "Traitements": ["Tr", "phyto"], "Plantation": ["Pt", "autre"], "Arrachage": ["Ar", "autre"], "Entretien du palissage": ["Pa", "autre"], "Vendange": ["Ve", "recolte"], "Divers": ["Di", "autre"] };
const typeS = t => (S.types_travaux || []).find(x => x.v === t) || {};
const infoType = t => typeS(t).l ? [typeS(t).l, typeS(t).fam || "autre"] : TYPES_T[t] || [String(t).slice(0, 2), "autre"];
const puceType = (t, titre) => `<span class="pt f-${infoType(t)[1]}"${titre === "" ? "" : ` title="${esc(titre || t)}"`}>${esc(infoType(t)[0])}</span>`;
const typesActifs = () => (S.types_travaux || []).filter(x => x.actif).map(x => x.v);
const campagneDe = iso => { const [y, m] = iso.split("-").map(Number); return m >= 11 ? y + 1 : y; };
const campagnes = () => { const c = new Set([...S.traitements.map(t => campagneDe(t.date)), ...S.travaux.flatMap(t => t.jours.map(j => campagneDe(j.date))), campagneDe(auj())]); return [...c].sort((a, b) => b - a); };
const parc = id => S.parcelles.find(p => p.id === +id);
const surfPartie = (p, partie) => { const x = partie && (p.parties || []).find(z => z.cepage === partie); return x ? x.surface_ares : p.surface_ares; };
const nomParc = x => { const p = parc(x.parcelle_id); return (p ? p.nom : "?") + (x.partie ? ` (${x.partie})` : ""); };
const surfJour = j => Object.values(j.surfaces).reduce((a, b) => a + b, 0);
const surfFaite = (t, pid) => t.jours.reduce((a, j) => a + (j.surfaces[pid] || 0), 0);
const surfTotale = t => t.parcelles.reduce((a, x) => a + x.surface, 0);
const tracteurs = () => Domaine.d.tracteurs, outilsD = () => Domaine.d.outils;
const nomTr = id => (tracteurs().find(t => t.id === id) || {}).nom || "", nomOu = id => (outilsD().find(t => t.id === id) || {}).nom || "";
const prestataires = () => (S.listes.prestataire = S.listes.prestataire || []);
const parQui = t => [t.prestataire, ...t.operateurs].filter(Boolean).join(", ") || "—";
const typeTraitement = t => t.produits.length && t.produits.every(p => { const c = (prodParId(p.produit_id) || {}).categorie; return c === "Herbicide" || c === "Hors IFT"; }) && t.produits.some(p => (prodParId(p.produit_id) || {}).categorie === "Herbicide") ? "Désherbage" : "Traitements";
const STAT = { prevu: ["info", "Prévu"], encours: ["encours", "En cours"], fait: ["ok", "Terminé"] };
const statutT = s => `<span class="cf-statut cf-statut-${STAT[s][0]}">${STAT[s][1]}</span>`;
const periode = t => !t.jours.length ? (t.date_prevue ? "à partir du " + dateC(t.date_prevue, true) : "sans date") : t.jours.length === 1 ? dateC(t.jours[0].date, true) : `${dateC(t.jours[0].date)} – ${dateC(t.jours[t.jours.length - 1].date)}`;

/* Tout ce qui a été fait, traitements compris : une ligne par parcelle et par jour */
function evenements(sid) {
  const out = [];
  S.travaux.filter(t => !sid || travailConcerne(t, sid)).forEach(t => t.jours.forEach(j => Object.entries(j.surfaces).forEach(([pid, s]) => { if (s > 0) out.push({ type: t.type, date: j.date, pid: +pid, s, nom: t.type, det: t.detail || "", lien: lien("travaux", { id: t.id }), k: "w" + t.id }); })));
  S.traitements.filter(t => (!sid || concerne(t, sid)) && t.statut === "actif").forEach(t => { const ty = typeTraitement(t); t.parcelles.forEach(p => out.push({ type: ty, date: t.date, pid: p.parcelle_id, s: p.surface_ares, nom: ty === "Traitements" ? "Traitement" : ty, det: t.produits.map(x => x.produit_nom).join(" + "), lien: lien("traitements", { annee: t.date.slice(0, 4), id: t.id }), k: "t" + t.id })); });
  return out;
}

/* Plan des parcelles : le vrai contour quand il est assez grand à l'écran, sinon un rond */
const TUILE = (z, x, y) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}&FORMAT=image/jpeg`;
function planParcelles(liste, opt = {}) {
  const pts = liste.map(p => ({ p, g: gpsLL(p.gps) })).filter(x => x.g); if (!pts.length) return `<p class="cf-aide">Aucune parcelle placée.</p>`;
  /* Coordonnées de 0 à 1 sur la carte du monde (Mercator), comme les images de l'IGN */
  const L = 320, H = opt.h || 360, m = 26; const monde = ([la, lo]) => { const r = la * Math.PI / 180; return [(lo + 180) / 360, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2]; };
  pts.forEach(x => { [x.X, x.Y] = monde(x.g); const k = contourDe(x.p.id); x.C = k && k.map(([c, l]) => [c, l.map(monde)]); if (x.C) { const a = x.C.flatMap(z => z[1]), u = a.map(z => z[0]), w = a.map(z => z[1]); x.b = [Math.min(...u), Math.max(...u), Math.min(...w), Math.max(...w)]; } });
  const xs = pts.flatMap(x => x.b ? x.b.slice(0, 2) : [x.X]), ys = pts.flatMap(x => x.b ? x.b.slice(2) : [x.Y]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const e = Math.min((L - 2 * m) / ((x1 - x0) || 1e-5), (H - 2 * m) / ((y1 - y0) || 1e-5), 3e7), ox = (x0 + x1) / 2 - L / 2 / e, oy = (y0 + y1) / 2 - H / 2 / e;
  const z = Math.max(5, Math.min(19, Math.ceil(Math.log2(e / 150)))), n = 2 ** z, c = e / n, T = []; for (let i = Math.floor(ox * n); i <= Math.floor((ox + L / e) * n); i++) for (let j = Math.floor(oy * n); j <= Math.floor((oy + H / e) * n); j++) T.push(`<image href="${esc(TUILE(z, i, j))}" x="${((i / n - ox) * e).toFixed(2)}" y="${((j / n - oy) * e).toFixed(2)}" width="${(c + .3).toFixed(2)}" height="${(c + .3).toFixed(2)}" preserveAspectRatio="none" onerror="this.remove()"/>`);
  /* Tout en contours, ou tout en ronds : les deux mêlés tromperaient sur les tailles */
  const tailles = pts.filter(x => x.b).map(x => Math.max(x.b[1] - x.b[0], x.b[3] - x.b[2]) * e).sort((a, b) => a - b), vrais = tailles.length && tailles[tailles.length >> 1] >= 12;
  const cible = opt.cocher ? "g" : "a";
  return `<svg class="plan" viewBox="0 0 ${L} ${H}" role="img" aria-label="Carte des parcelles"><g class="plan-f">${T.join("")}</g>${pts.sort((a, b) => b.p.surface_ares - a.p.surface_ares).map(({ p, X, Y, C }) => {
    const cx = (X - ox) * e, cy = (Y - oy) * e, r = 4 + Math.sqrt(p.surface_ares) * .62; const parts = p.parties || [];
    const forme = C && vrais ? C.map(([c, l]) => `<path class="trace ${/pinot/i.test(c || p.cepage || "") ? "pn" : "sb"}" d="M${l.map(z => `${((z[0] - ox) * e).toFixed(1)} ${((z[1] - oy) * e).toFixed(1)}`).join("L")}Z"/>`).join("") : parts.length > 1 ? (() => { const f = parts[0].surface_ares / p.surface_ares, a = 2 * Math.PI * f, gx = cx + r * Math.sin(a), gy = cy - r * Math.cos(a);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" class="${/pinot/i.test(parts[1].cepage) ? "pn" : "sb"}"/><path d="M${cx.toFixed(1)} ${cy.toFixed(1)}V${(cy - r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 ${f > .5 ? 1 : 0} 1 ${gx.toFixed(1)} ${gy.toFixed(1)}Z" class="${/pinot/i.test(parts[0].cepage) ? "pn" : "sb"}"/>`; })()
      : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" class="${/pinot/i.test(p.cepage || "") ? "pn" : "sb"}"/>`;
    return `<${cible} ${opt.cocher ? `data-plan="${p.id}"` : `href="${lien("parcelles", { id: p.id })}"`} class="${opt.sel && opt.sel.has(p.id) ? "sel" : ""}"><title>${esc(p.nom)} · ${esc(p.cepage || "")} · ${nb(p.surface_ares)} a</title>${forme}</${cible}>`; }).join("")}${(opt.pins || []).slice().reverse().map(s => { const [X, Y] = monde(s.gps), x = (X - ox) * e, y = (Y - oy) * e; return x < 0 || y < 0 || x > L || y > H ? "" : `<a href="${lien("signalements", { id: s.id })}"><title>Signalement : ${esc(s.motif)}</title><path d="M${x.toFixed(1)} ${y.toFixed(1)}l-5.5 -9a6.5 6.5 0 1 1 11 0z" style="fill:${GRAVITES[s.gravite][1]}"/></a>`; }).join("")}</svg>
    <p class="cf-aide plan-aide"><i class="sb"></i> Sauvignon <i class="pn"></i> Pinot noir · © IGN</p>`;
}
function encepagement(sid) {
  const c = {}; S.parcelles.filter(p => p.societe_id === sid && p.actif).forEach(p => (p.parties && p.parties.length ? p.parties : [{ cepage: p.cepage || "Non renseigné", surface_ares: p.surface_ares }]).forEach(x => { c[x.cepage] = (c[x.cepage] || 0) + x.surface_ares; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}

/* ---------- Accueil */
function vAccueil(q) {
  const s = soc(); const ps = S.parcelles.filter(p => p.societe_id === s.id && p.actif);
  const W = S.travaux.filter(t => travailConcerne(t, s.id));
  const faits = [...W.filter(t => t.statut === "fait").map(t => ({ d: t.jours[t.jours.length - 1].date, t })), ...S.traitements.filter(t => concerne(t, s.id) && t.statut === "actif").map(t => ({ d: t.date, tr: t }))].sort((a, b) => b.d.localeCompare(a.d));
  const ligneW = t => { const f = t.jours.reduce((a, j) => a + surfJour(j), 0), tot = surfTotale(t); return `<li><a href="${lien("travaux", { id: t.id, o: t.statut })}">${puceType(t.type)}<span><strong>${esc(t.type)}</strong>${t.detail ? " · " + esc(t.detail) : ""}<small>${periode(t)} · ${ha(tot)} · ${esc(parQui(t))}</small>${t.statut === "encours" ? `<span class="cf-progression"><span style="width:${Math.min(100, f / tot * 100)}%"></span></span><small>${nb(f)} ares faits sur ${nb(tot)}</small>` : ""}</span></a></li>`; };
  const ligneT = t => `<li><a href="${lien("traitements", { annee: t.date.slice(0, 4), id: t.id })}">${puceType(typeTraitement(t))}<span><strong>${esc(t.produits.map(p => p.produit_nom).join(" + "))}</strong><small>${dateC(t.date, true)} · ${t.parcelles.length} parcelles · ${ha(t.parcelles.reduce((a, p) => a + p.surface_ares, 0))}</small></span></a></li>`;
  const enc = encepagement(s.id), max = Math.max(...enc.map(x => x[1]), 1);
  const dePlan = (a, b) => (a.date_prevue || "").localeCompare(b.date_prevue || ""), enCours = W.filter(t => t.statut === "encours").sort(dePlan), prevus = W.filter(t => t.statut === "prevu").sort(dePlan);
  const bloc = (titre, l, vide, plus) => `<div class="tete"><h2>${titre}</h2>${plus || ""}</div><ul class="fil">${l || `<li class="cf-aide">${vide}</li>`}</ul>`;
  return { titre: "Accueil", barre: `<div class="cf-barre"><div><h1>Vos vignes</h1><span class="texte-3"><span class="nom-soc">${esc(Domaine.societe(s.nom))} · </span>${ps.length} parcelles · ${ha(ps.reduce((a, p) => a + p.surface_ares, 0))}</span></div><div class="cf-actions"><a class="cf-btn" href="${lien("saisie", { prevu: 1 })}">Prévoir un travail</a><a class="cf-btn cf-btn-principal" href="${lien("saisie")}">Ajouter un travail</a></div></div>`,
    contenu: `<div class="acc"><section class="trv">${blocSignalements()}${bloc("En cours", enCours.map(ligneW).join(""), "Aucun travail en cours.", `<a href="${lien("frise")}">Voir la frise</a>`)}
        ${bloc("À venir", prevus.slice(0, 6).map(ligneW).join(""), "Rien de prévu.", prevus.length > 6 ? `<a href="${lien("travaux", { o: "prevu" })}">Voir les ${prevus.length}</a>` : "")}
        ${bloc("Derniers travaux faits", faits.slice(0, 4).map(x => x.t ? ligneW(x.t) : ligneT(x.tr)).join(""), "Rien pour l'instant.", `<a href="${lien("travaux", { o: "fait" })}">Tout voir</a>`)}</section>
      <section><div class="tete"><h2>Parcelles</h2><a href="${lien("carte")}">Ouvrir la carte</a></div>${planParcelles(ps, { pins: sigsOuverts() })}</section>
      <section><h2>Encépagement</h2><ul class="enc">${enc.map(([c, v]) => `<li><span class="lib">${esc(c)}</span><span class="b"><span class="${/pinot/i.test(c) ? "pn" : "sb"}" style="width:${v / max * 100}%"></span></span><strong>${ha(v)}</strong></li>`).join("")}</ul>
        <h2>Îlots</h2><table class="mini"><tbody>${[...new Set(ps.map(p => p.ilot))].filter(Boolean).sort().map(i => { const g = ps.filter(p => p.ilot === i); return `<tr><td>${esc(i)}</td><td class="n">${g.length} parc.</td><td class="n">${ha(g.reduce((a, p) => a + p.surface_ares, 0))}</td></tr>`; }).join("")}</tbody></table></section></div>` };
}

/* ---------- Liste des travaux */
function vTravaux(q) {
  const s = soc(); const on = q.get("o") || "tous"; const type = q.get("type") || ""; const sel = S.travaux.find(t => t.id === +q.get("id") && travailConcerne(t, s.id));
  const camp = +q.get("campagne") || (sel && sel.jours.length ? campagneDe(sel.jours[0].date) : campagneDe(auj()));
  const dans = t => t.jours.length ? t.jours.some(j => campagneDe(j.date) === camp) : campagneDe(t.date_prevue || auj()) === camp;
  let l = S.travaux.filter(t => travailConcerne(t, s.id) && dans(t)); if (on !== "tous") l = l.filter(t => t.statut === on); if (type) l = l.filter(t => t.type === type);
  const cle = t => t.jours.length ? t.jours[t.jours.length - 1].date : t.date_prevue || ""; l.sort((a, b) => cle(b).localeCompare(cle(a)) || b.id - a.id);
  const base = { campagne: camp, type }; const ong = (k, lib) => `<a href="${lien("travaux", { ...base, o: k })}" ${on === k ? 'aria-current="page"' : ""}>${lib}</a>`;
  return { titre: "Travaux", barre: `<div class="cf-barre"><h1>Travaux du millésime ${camp}</h1><div class="cf-actions"><a class="cf-btn cf-btn-principal" href="${lien("saisie")}">Ajouter un travail</a></div></div><nav class="cf-onglets" aria-label="Statut">${ong("tous", "Tous")}${ong("encours", "En cours")}${ong("prevu", "Prévus")}${ong("fait", "Terminés")}<a href="${lien("traitements")}">Traitements phyto</a></nav>
    <div class="filtres"><label class="cf-label">Millésime<span class="cf-champ"><select data-filtre="campagne">${campagnes().map(c => `<option ${c === camp ? "selected" : ""}>${c}</option>`).join("")}</select></span></label><label class="cf-label">Travail<span class="cf-champ"><select data-filtre="type"><option value="">Tous</option>${typesActifs().filter(t => t !== "Traitements").map(t => `<option ${t === type ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></span></label></div>`,
    contenu: `<div class="zone"><div class="principal">${l.length ? `<table class="cf-tableau"><thead><tr><th>Travail</th><th>Quand</th><th class="cf-nombre">Parcelles</th><th class="cf-nombre">Surface</th><th class="masquer-mobile">Tracteur, outil</th><th class="masquer-mobile">Fait par</th><th>Statut</th></tr></thead><tbody>${l.map(t => { const h = lien("travaux", { ...base, o: on, id: t.id }); return `<tr data-href="${h}" ${sel && sel.id === t.id ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${h}">${puceType(t.type)} ${esc(t.type)}${t.detail ? `<small class="texte-3"> ${esc(t.detail)}</small>` : ""}</a></td><td>${periode(t)}${t.jours.length > 1 ? `<br><small class="texte-3">${t.jours.length} journées</small>` : ""}</td><td class="cf-nombre">${t.parcelles.length}</td><td class="cf-nombre">${t.statut === "encours" ? `${ha(t.jours.reduce((a, j) => a + surfJour(j), 0))}<br><small class="texte-3">sur ${ha(surfTotale(t))}</small>` : ha(surfTotale(t))}</td><td class="masquer-mobile">${esc([nomTr(t.tracteur), nomOu(t.outil)].filter(Boolean).join(", ") || "Aucun tracteur")}</td><td class="masquer-mobile">${esc(parQui(t))}${t.prestataire ? `<br><small class="texte-3">Prestataire</small>` : ""}</td><td>${statutT(t.statut)}</td></tr>`; }).join("")}</tbody></table>` : `<p class="vide">Aucun travail pour ces filtres.</p>`}</div>${sel ? detailTravail(sel, lien("travaux", { ...base, o: on })) : ""}</div>` };
}
/* Une vendange saisie avec son volume attend toute seule une cuve dans Cave. Ce qui est déjà en cuve ne bouge plus : seul le reste attend. */
function versCave(t) {
  const P = t.parcelles.map(x => ({ x, s: surfFaite(t, x.parcelle_id) })).filter(p => p.s > 0), app = (parc(t.parcelles[0].parcelle_id) || {}).appellation;
  Domaine.modifier(d => {
    const les = d.apports.filter(a => a.travail === t.id), faits = les.filter(a => a.statut === "encuve"), reste = Math.round(((t.hl || 0) - faits.reduce((s, a) => s + a.hl, 0)) * 100) / 100; let a = les.find(y => y.statut === "attente");
    if (!t.jours.length || reste <= .01) { d.apports = d.apports.filter(y => y !== a); return; }
    let L = P.map(p => ({ ...p, s: p.s - faits.reduce((s, f) => s + ((f.ares || {})[p.x.parcelle_id] || 0), 0) })).filter(p => p.s > .01); if (!L.length) L = P; const tot = L.reduce((s, p) => s + p.s, 0);
    if (!a) d.apports.push(a = { id: Domaine.id(d.apports), travail: t.id, statut: "attente" });
    Object.assign(a, { date: t.jours[t.jours.length - 1].date, app: app === "SANCERRE" ? "S" : "M", hl: reste, degre: t.degre || null, couleur: L.every(p => /pinot/i.test(p.x.partie || parc(p.x.parcelle_id).cepage || "")) ? "Rouge" : "Blanc", parcelles: L.map(p => ({ nom: parc(p.x.parcelle_id).nom, part: p.s / tot })), ares: Object.fromEntries(L.map(p => [p.x.parcelle_id, p.s])) });
  });
}
function enCave(t) {
  if (t.type !== "Vendange" || !t.jours.length) return ""; if (!t.hl) return `<li class="vide-l">Récolte à noter : sans volume, elle n'apparaît pas dans Cave</li>`;
  return Domaine.d.apports.filter(a => a.travail === t.id).map(a => a.statut === "attente" ? `<li><a href="cave.html#/vendanges">${nb(a.hl)} hL à encuver dans Cave</a></li>` : `<li>${nb(a.hl)} hL en cuve ${esc((a.cuves || [{ cuve: a.cuve }]).map(c => String(c.cuve).split(":").pop()).join(", "))}</li>`).join("");
}
function detailTravail(t, fermer) {
  const app = (parc(t.parcelles[0].parcelle_id) || {}).appellation; const plafond = (S.reglages.rendement || {})[app]; const surf = t.jours.reduce((a, j) => a + surfJour(j), 0);
  return `<section class="cf-detail" aria-label="Détail du travail"><div style="display:flex;align-items:flex-start"><div><div class="cf-meta">Travail n° ${t.id} · saisi par ${esc(t.saisi_par || "—")}</div><h2>${esc(t.type)}${t.detail ? " : " + esc(t.detail) : ""}</h2></div><a class="fermer" href="${fermer}" aria-label="Fermer">×</a></div><div>${statutT(t.statut)} <span class="texte-3">${periode(t)}</span></div>
    <ul class="nu"><li>${[t.prestataire && `<a href="${lien("prestataires", { nom: t.prestataire })}">${esc(t.prestataire)}</a>`, ...t.operateurs.map(esc)].filter(Boolean).join(", ") || '<span class="vide-l">Aucun opérateur</span>'}</li><li>${t.tracteur && nomTr(t.tracteur) ? `<a href="atelier.html#/tracteur?id=${encodeURIComponent(t.tracteur)}">${esc(nomTr(t.tracteur))}</a>` : '<span class="vide-l">Aucun tracteur</span>'}</li><li>${esc(nomOu(t.outil)) || '<span class="vide-l">Aucun outil</span>'}</li>${t.hl ? `<li><strong>${nb(t.hl)} hL</strong>, soit ${nb(t.hl / (surf / 100), 1)} hL/ha${plafond && t.hl / (surf / 100) > plafond ? ` <span class="cf-statut cf-statut-erreur">au-dessus du plafond</span>` : ""}</li>` : ""}${t.degre ? `<li>${nb(t.degre, 1)} % vol. probable</li>` : ""}${enCave(t)}${t.type === "Vendange" ? `<li>${plafond ? `Plafond de ${nb(plafond)} hL/ha` : `<a href="${lien("referentiels", { onglet: "travaux" })}">Plafond de rendement à renseigner</a>`}</li>` : ""}${t.observation ? `<li class="note">${esc(t.observation)}</li>` : ""}</ul>
    ${t.jours.length ? `<div><h3>Journées</h3><table>${t.jours.map(j => `<tr><td style="white-space:nowrap">${dateC(j.date, true)}</td><td>${Object.keys(j.surfaces).map(id => esc((parc(id) || {}).nom || "?") + ` <span class="texte-3">${nb(j.surfaces[id])} a</span>`).join("<br>")}</td><td class="n">${nb(surfJour(j))} a</td></tr>`).join("")}</table></div>` : ""}
    <div><h3>Reste à faire</h3><table>${t.parcelles.map(x => { const r = Math.max(0, x.surface - surfFaite(t, x.parcelle_id)); return r > 0.01 ? `<tr><td>${esc(nomParc(x))}</td><td class="n"><strong>${nb(r)} a</strong> sur ${nb(x.surface)}</td></tr>` : ""; }).join("") || `<tr><td>Tout est fait.</td></tr>`}</table></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${t.statut !== "fait" ? `<a class="cf-btn cf-btn-principal" href="${lien("saisie", { suite: t.id })}">${t.statut === "prevu" ? "Commencer" : "Ajouter une journée"}</a>` : ""}${t.statut === "encours" ? `<button class="cf-btn" data-act="w-terminer" data-id="${t.id}">Marquer comme terminé</button>` : ""}
<button class="cf-btn cf-btn-danger" data-act="w-supprimer" data-id="${t.id}">Supprimer</button></div></section>`;
}

/* ---------- Formulaire en trois colonnes */
let F = null; // saisie en cours
function nouvelleSaisie(q) {
  const s = soc(); const f = { cle: q.toString(), sid: s.id, mode: q.get("prevu") ? "prevu" : "fait", type: q.get("type") || "Taille", detail: "", jours: [{ date: auj(), hd: "", hf: "" }], sel: {}, tracteur: "", outil: "", ops: Domaine.utilisateur().nom === "Delphine" ? [] : [Domaine.utilisateur().nom], observation: "", par: "nous", prest: "", hl: "", degre: "", suite: null, deja: {}, produits: [{}], stade: "", applicateur: "", materiel: "", mode_app: "", remplace_id: null, ouverts: new Set(), plan: false, rentree_delai: "", rentree_motif: "" };
  if (q.get("parcelle") && parc(q.get("parcelle"))) f.ouverts.add(parc(q.get("parcelle")).ilot || "Sans îlot"), f.sel[+q.get("parcelle")] = { partie: "", s: [parc(q.get("parcelle")).surface_ares] };
  const w = S.travaux.find(t => t.id === +q.get("suite"));
  if (w) { Object.assign(f, { suite: w.id, type: w.type, detail: w.detail || "", tracteur: w.tracteur || "", outil: w.outil || "", ops: [...w.operateurs], par: w.prestataire ? "prest" : "nous", prest: w.prestataire || "", observation: w.observation || "", hl: w.hl ? nb(w.hl) : "", degre: w.degre ? nb(w.degre) : "" });
    w.parcelles.forEach(x => { const r = x.surface - surfFaite(w, x.parcelle_id); if (r > .01) { f.ouverts.add((parc(x.parcelle_id) || {}).ilot || "Sans îlot"); f.sel[x.parcelle_id] = { partie: x.partie || "", s: [Math.round(r * 100) / 100], max: r }; } }); }
  const t = S.traitements.find(x => x.id === +(q.get("corriger") || q.get("copier")));
  if (t) { const c = !!q.get("corriger"); Object.assign(f, { type: "Traitements", jours: [{ date: c ? t.date : auj(), hd: t.heure_debut || "", hf: t.heure_fin || "" }], produits: t.produits.map(p => ({ ...p })), stade: t.stade || "", applicateur: t.applicateur || "", materiel: t.materiel || "", mode_app: t.mode || "", observation: t.observation || "", remplace_id: c ? t.id : null, tracteur: t.tracteur || "", outil: t.outil || "", rentree_delai: t.rentree_delai || "", rentree_motif: t.rentree_motif || "" });
    t.parcelles.forEach(p => { f.ouverts.add((parc(p.parcelle_id) || {}).ilot || "Sans îlot"); f.sel[p.parcelle_id] = { partie: p.partie || "", s: [p.surface_ares] }; }); }
  return f;
}
const estPhyto = f => f.mode === "fait" && (f.type === "Traitements" || (f.type === "Désherbage" && f.detail === "Herbicide"));
const maxSel = (id, x) => x.max !== undefined ? x.max : surfPartie(parc(id), x.partie);
function vQuelTravail(q) {
  const base = Object.fromEntries(q.entries()), prevu = !!q.get("prevu"), p = parc(q.get("parcelle"));
  return { titre: prevu ? "Prévoir un travail" : "Ajouter", barre: `<div class="cf-barre"><h1>${prevu ? "Quel travail prévoir ?" : "Ajouter"}</h1>${p ? `<span class="texte-3">${esc(p.nom)}</span>` : ""}</div>`, contenu: `${prevu ? "" : `<h2 class="titre-quoi">Un travail</h2>`}<ul class="quoi">${typesActifs().map(t => `<li><a href="${lien("saisie", { ...base, type: t })}">${puceType(t, "")}${esc(t)}</a></li>`).join("")}</ul>${prevu ? "" : encadreSig(p)}` };
}
function vSaisie(q) {
  if (!["type", "suite", "corriger", "copier"].some(k => q.get(k))) { F = null; return vQuelTravail(q); }
  /* Reprendre un travail ou un traitement : on repasse sur la société depuis laquelle il a été saisi */
  const repris = S.travaux.find(t => t.id === +q.get("suite")) || S.traitements.find(t => t.id === +(q.get("corriger") || q.get("copier")));
  if (repris && repris.societe_id !== soc().id) { S.societe_id = repris.societe_id; sauver(); setTimeout(rendre, 0); }
  const s = soc(); if (!F || F.cle !== q.toString() || F.sid !== s.id) F = nouvelleSaisie(q);
  const ph = estPhyto(F); const o = (l, v, vide) => (vide !== undefined ? `<option value="">${vide}</option>` : "") + l.map(x => { const [k, lib] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(lib)}</option>`; }).join("");
  const details = F.type === "Travail du sol" ? liste("sol") : F.type === "Désherbage" ? ["Mécanique", "Herbicide"] : null;
  const titre = F.remplace_id ? `Corriger le traitement n° ${F.remplace_id}` : F.suite ? `${F.type} : ajouter une journée` : F.type;
  const col1 = `<div class="s3-g">
    ${F.remplace_id ? `<p class="cf-alerte"><strong>Correction :</strong> le traitement n° ${F.remplace_id} sera annulé et remplacé. Les deux restent dans l'historique.</p>` : ""}
    ${F.suite || F.remplace_id ? "" : `<div class="bascule" role="group" aria-label="Fait ou prévu"><button type="button" data-mode="fait" aria-pressed="${F.mode === "fait"}">Déjà fait</button><button type="button" data-mode="prevu" aria-pressed="${F.mode === "prevu"}">À prévoir</button></div>`}
    ${details ? `<label class="cf-label">${F.type === "Désherbage" ? "Comment" : "Type de travail du sol"}<span class="cf-champ"><select data-f="detail" ${F.type === "Désherbage" ? "data-refaire" : ""}>${o(details, F.detail, "Choisir…")}</select></span></label>` : ""}
    <fieldset><legend>${F.mode === "prevu" ? "À partir du" : F.jours.length > 1 ? "Journées" : "Date"}</legend><div id="jours">${F.jours.map((j, i) => `<div class="jour"><span class="cf-champ"><input type="date" data-j="${i}" data-c="date" value="${j.date}" aria-label="Date de la journée ${i + 1}"></span>${ph ? `<span class="heures"><span class="cf-champ"><input type="time" data-j="${i}" data-c="hd" value="${j.hd}" aria-label="Heure de début"></span><span class="cf-champ"><input type="time" data-j="${i}" data-c="hf" value="${j.hf}" aria-label="Heure de fin"></span></span>` : ""}${F.jours.length > 1 ? `<button type="button" class="cf-btn cf-btn-lien" data-act="w-j-moins" data-i="${i}">Retirer</button>` : ""}</div>`).join("")}</div>
      ${F.mode === "fait" && !F.remplace_id ? `<button type="button" class="cf-btn" data-act="w-j-plus">Ajouter une journée</button><p class="cf-aide">Travail commencé un jour, fini un autre : ajoutez chaque journée, puis indiquez la surface faite à droite.</p>` : ""}</fieldset>
    ${ph ? `<fieldset><legend>Produits</legend><div class="produits-lignes" id="produits">${F.produits.map(lp => ligneProduit(S.produits.filter(p => p.actif).sort((a, b) => a.nom.localeCompare(b.nom)), lp)).join("")}</div><datalist id="cibles">${liste("cible").map(v => `<option value="${esc(v)}">`).join("")}</datalist><button type="button" class="cf-btn" id="ajouter-produit">Ajouter un produit</button></fieldset>
      <label class="cf-label">Stade phénologique<span class="cf-champ"><select data-f="stade">${o(liste("stade").map(x => [x, stadeLib(x)]), F.stade, "Choisir…")}</select></span></label>
      <label class="cf-label">Applicateur<span class="cf-champ"><select data-f="applicateur">${o(liste("applicateur"), F.applicateur, "Choisir…")}</select></span></label>
      <label class="cf-label">Mode d'application<span class="cf-champ"><select data-f="mode_app">${o(liste("mode"), F.mode_app, "Choisir…")}</select></span></label>
      <label class="cf-label">Matériel<span class="cf-champ"><select data-f="materiel">${o(liste("materiel"), F.materiel, "Aucun")}</select></span></label>
      <details class="rentree" ${F.rentree_delai || F.rentree_motif ? "open" : ""}><summary>Rentrée anticipée (rare)</summary><p class="cf-aide">Seulement si quelqu'un est retourné dans la parcelle avant la fin du délai de réentrée.</p><label class="cf-label">Délai après le traitement<span class="cf-champ"><input data-f="rentree_delai" value="${esc(F.rentree_delai)}" placeholder="6:00"></span></label><label class="cf-label">Motif et protections<span class="cf-champ"><textarea data-f="rentree_motif" rows="2">${esc(F.rentree_motif)}</textarea></span></label></details>`
      : `<fieldset aria-label="${F.mode === "prevu" ? "Qui le fera" : "Réalisé par"}"><div class="bascule" role="group" aria-label="Réalisé par" style="margin-bottom:10px"><button type="button" data-par="nous" aria-pressed="${F.par === "nous"}">Nous</button><button type="button" data-par="prest" aria-pressed="${F.par === "prest"}">Un prestataire</button></div>${F.par === "prest" ? `<span class="cf-champ"><input data-f="prest" list="dl-prest" value="${esc(F.prest)}" placeholder="Nom du prestataire" aria-label="Nom du prestataire"></span><datalist id="dl-prest">${prestataires().filter(x => x.actif).map(x => `<option value="${esc(x.v)}">`).join("")}</datalist><p class="cf-aide">Un nouveau nom s'ajoute à la liste.</p>` : `<div class="qui-ops">${Domaine.operateurs(F.ops).map(n => `<label><input type="checkbox" data-op="${esc(n)}" ${F.ops.includes(n) ? "checked" : ""}> ${esc(n)}</label>`).join("")}</div>`}</fieldset>
      <label class="cf-label"><span class="cf-champ"><select data-f="tracteur" data-tr aria-label="Tracteur">${o(tracteurs().filter(t => (!t.retire && !["chariot", "fourgon", "grandfourgon", "ludospace", "minipelle"].includes(t.type)) || t.id === F.tracteur).map(t => [t.id, t.nom + (t.immobilise ? " (immobilisé)" : "")]), F.tracteur, "Aucun tracteur")}</select></span><span class="cf-aide cf-aide-erreur" id="tr-aide"></span></label>
      <label class="cf-label"><span class="cf-champ"><select data-f="outil" aria-label="Outil">${o(outilsD().filter(t => !t.retire || t.id === F.outil).map(t => [t.id, t.nom]), F.outil, "Aucun outil")}</select></span></label>`}
    ${F.type === "Vendange" && F.mode === "fait" ? `<div class="deux"><label class="cf-label">Récolte (hL)<span class="cf-champ"><input data-f="hl" inputmode="decimal" value="${esc(F.hl)}"></span></label><label class="cf-label">Degré probable<span class="cf-champ"><input data-f="degre" inputmode="decimal" value="${esc(F.degre)}"></span></label></div>` : ""}
    <label class="cf-label">Observation<span class="cf-champ"><textarea data-f="observation" rows="2">${esc(F.observation)}</textarea></span></label></div>`;
  return { titre, barre: `<div class="cf-barre"><h1>${puceType(F.type, "")} ${titre}</h1><span class="texte-3 nom-soc">${esc(Domaine.societe(s.nom))}</span></div>`,
    contenu: `<form class="s3" data-form="w-saisie" novalidate>${col1}<div class="s3-c" id="s3-c"></div>
      <div class="recap"><div class="resume" id="resume"></div><div class="cf-actions"><a class="cf-btn" href="${lien("accueil")}">Abandonner</a><button class="cf-btn cf-btn-principal" type="submit">${F.mode === "prevu" ? "Enregistrer la prévision" : "Enregistrer"}</button></div></div></form>`, apres: brancherW };
}
function lireProduits() { return [...document.querySelectorAll(".s3 .ligne-produit")].map(l => ({ produit_id: l.querySelector("[name=produit_id]").value, dose: l.querySelector("[name=dose]").value, cible: l.querySelector("[name=cible]").value, lot: l.querySelector("[name=lot]").value })); }
function refaire() { const y = window.scrollY; setTimeout(() => window.scrollTo(0, y), 0); if (estPhyto(F) && document.querySelector(".s3 .ligne-produit")) F.produits = lireProduits(); rendre(); }
function dessinerParcellesW() {
  const c = document.getElementById("s3-c"); if (!c) return; const s = soc(); const n = F.jours.length; const camp = campagneDe(F.jours[0].date || auj());
  const w = F.suite && S.travaux.find(t => t.id === F.suite); const ps = S.parcelles.filter(p => saisissable(p, s.id) && p.actif && (!w || F.sel[p.id])).sort((a, b) => (a.ilot || "").localeCompare(b.ilot || "") || a.nom.localeCompare(b.nom));
  const ev = {}; evenements().filter(e => campagneDe(e.date) === camp).forEach(e => { const m = ev[e.pid] = ev[e.pid] || {}; (m[e.type] = m[e.type] || new Set()).add(e.k); });
  const ilots = [...new Set(ps.map(p => p.ilot || "Sans îlot"))];
  c.innerHTML = joli(`<div class="tete"><h2>Parcelles</h2><span class="s3-act"><button type="button" class="cf-btn" data-tout>${ilots.every(i => F.ouverts.has(i)) ? "Tout replier" : "Tout ouvrir"}</button><button type="button" class="cf-btn" data-planvoir aria-pressed="${F.plan}">${F.plan ? "Masquer le plan" : "Voir le plan"}</button></span></div>${F.plan ? `<div class="s3-plan" id="s3-plan"></div>` : ""}<p class="cf-aide" style="margin:0 0 10px">Cochez un îlot entier, ou ouvrez-le pour choisir ses parcelles.</p>
    <div class="defile"><table class="tp"><thead><tr><th>Parcelle</th><th class="masquer-mobile">Déjà fait</th>${F.jours.map((j, i) => `<th class="n">${n > 1 ? (j.date ? dateC(j.date) : `Jour ${i + 1}`) : F.mode === "prevu" ? "Surface" : "Fait"} <small>ares</small></th>`).join("")}${F.mode === "fait" ? `<th class="n">Reste</th>` : ""}</tr></thead>
    ${ilots.map(i => { const g = ps.filter(p => (p.ilot || "Sans îlot") === i); const k = g.filter(p => F.sel[p.id]).length; const ouv = F.ouverts.has(i) || !!w; return `<tbody><tr class="il"><td colspan="${n + 3}"><div class="ilt"><label><input type="checkbox" data-il="${esc(i)}" aria-label="Tout l'îlot ${esc(i)}" ${k === g.length ? "checked" : ""} ${k && k < g.length ? "data-partiel" : ""}></label><button type="button" data-ouvrir="${esc(i)}" aria-expanded="${ouv}"><span>${esc(i)}<small>${k ? `<b>${k} cochée${k > 1 ? "s" : ""}</b> sur ${g.length}` : `${g.length} parcelle${g.length > 1 ? "s" : ""}`}, ${ha(g.reduce((a, p) => a + p.surface_ares, 0))}</small></span><i aria-hidden="true">${ouv ? "−" : "+"}</i></button></div></td></tr>${!ouv ? "" : g.map(p => { const x = F.sel[p.id]; const m = x && maxSel(p.id, x); const fait = x ? x.s.reduce((a, b) => a + (+b || 0), 0) : 0; const faits = Object.entries(ev[p.id] || {}).map(([t, k3]) => [t, k3.size]);
      return `<tr class="${x ? "coche" : ""}"><td><label class="nom"><input type="checkbox" data-p="${p.id}" ${x ? "checked" : ""}><span>${esc(p.nom)}<small>${esc(p.cepage || "")}, <span class="ins">${nb(p.surface_ares)} a</span></small></span></label>${x && (p.parties || []).length && !w ? `<select class="partie" data-partie="${p.id}" aria-label="Partie de ${esc(p.nom)}"><option value="">Toute la parcelle</option>${p.parties.map(z => `<option value="${esc(z.cepage)}" ${x.partie === z.cepage ? "selected" : ""}>${esc(z.cepage)} seul, ${nb(z.surface_ares)} a</option>`).join("")}</select>` : ""}</td><td class="lettres masquer-mobile">${faits.map(([t, k2]) => puceType(t, `${t} : ${k2} fois`) + (k2 > 1 ? `<sub>${k2}</sub>` : "")).join("")}</td>
        ${F.jours.map((j, d) => `<td class="n">${x ? `<input class="surf" inputmode="decimal" data-s="${p.id}" data-d="${d}" value="${x.s[d] === undefined || x.s[d] === "" ? "" : nb(x.s[d])}" aria-label="${esc(p.nom)}, ares, journée ${d + 1}">` : ""}</td>`).join("")}${F.mode === "fait" ? `<td class="n reste" data-r="${p.id}">${x ? resteTxt(m - fait, p.id) : ""}</td>` : ""}</tr>`; }).join("")}</tbody>`; }).join("")}</table></div>`);
  c.querySelectorAll("[data-partiel]").forEach(e => { e.indeterminate = true; });
  if (F.plan) document.getElementById("s3-plan").innerHTML = planParcelles(ps, { cocher: true, sel: new Set(Object.keys(F.sel).map(Number)), h: 230 }); resumeW();
}
const resteTxt = (r, id) => r < -.01 ? `<strong class="texte-rouge">${nb(-r)} en trop</strong>` : r > .01 ? `${nb(r)}${F.jours.length > 1 ? ` <button type="button" class="lien" data-act="w-reste" data-id="${id}">finir</button>` : ""}` : "0";
function resumeW() {
  const el = document.getElementById("resume"); if (!el) return; const k = Object.entries(F.sel); const tot = k.reduce((a, [, x]) => a + x.s.reduce((b, v) => b + (num(v) || 0), 0), 0); const reste = k.reduce((a, [id, x]) => a + Math.max(0, maxSel(id, x) - x.s.reduce((b, v) => b + (num(v) || 0), 0)), 0);
  el.innerHTML = !k.length ? "Cochez au moins une parcelle." : `<strong>${k.length} parcelle(s)</strong>, <strong>${ha(tot)}</strong>${F.jours.length > 1 ? ` en ${F.jours.length} journées` : ""}${F.mode === "fait" && reste > .01 ? `, reste ${nb(reste)} ares${estPhyto(F) ? "" : " : le travail restera « en cours »"}` : ""}.`;
}
function brancherW() {
  const f = document.querySelector(".s3"); if (!f) return; dessinerParcellesW();
  const alerteTr = () => { const a = document.getElementById("tr-aide"); if (a) { const t = tracteurs().find(x => x.id === F.tracteur); a.textContent = t && t.immobilise ? "Ce tracteur est noté immobilisé à l'atelier." : ""; } }; alerteTr();
  const cocher = (id, v) => { if (v) F.sel[id] = F.sel[id] || { partie: "", s: F.jours.map((_, i) => i === 0 ? parc(id).surface_ares : "") }; else delete F.sel[id]; };
  f.addEventListener("change", e => { const t = e.target, d = t.dataset;
    if (d.f) { F[d.f] = t.value; if (d.f === "type") { F.detail = ""; refaire(); } else if (d.refaire !== undefined) refaire(); else if (d.f === "tracteur") alerteTr(); }
    else if (d.op) { F.ops = t.checked ? [...F.ops, d.op] : F.ops.filter(x => x !== d.op); }
    else if (d.c) { F.jours[+d.j][d.c] = t.value; if (d.c === "date") dessinerParcellesW(); }
    else if (d.p) { cocher(+d.p, t.checked); dessinerParcellesW(); const b = f.querySelector(`[data-p="${d.p}"]`); if (b) b.focus(); }
    else if (d.il) { S.parcelles.filter(p => saisissable(p, F.sid) && p.actif && (p.ilot || "Sans îlot") === d.il).forEach(p => cocher(p.id, t.checked)); dessinerParcellesW(); }
    else if (d.partie !== undefined) { const x = F.sel[d.partie]; x.partie = t.value; x.s = x.s.map((_, i) => i === 0 ? surfPartie(parc(d.partie), t.value) : ""); dessinerParcellesW(); } });
  f.addEventListener("input", e => { const t = e.target, d = t.dataset; if (d.f && t.tagName !== "SELECT") F[d.f] = t.value; if (d.s) { const x = F.sel[d.s]; const v = num(t.value); x.s[+d.d] = t.value.trim() === "" ? "" : v === null ? t.value : v; const r = maxSel(d.s, x) - x.s.reduce((a, b) => a + (num(b) || 0), 0); f.querySelector(`[data-r="${d.s}"]`) && (f.querySelector(`[data-r="${d.s}"]`).innerHTML = resteTxt(r, d.s)); resumeW(); } });
  f.addEventListener("click", e => { const m = e.target.closest("[data-mode]"); if (m) { F.mode = m.dataset.mode; if (F.mode === "prevu") { F.jours = [F.jours[0]]; Object.values(F.sel).forEach(x => { x.s = [x.s[0]]; }); } refaire(); return; }
    const pr = e.target.closest("[data-par]"); if (pr) { F.par = pr.dataset.par; refaire(); return; }
    const ou = e.target.closest("[data-ouvrir]"); if (ou) { const i = ou.dataset.ouvrir; if (F.ouverts.has(i)) F.ouverts.delete(i); else F.ouverts.add(i); dessinerParcellesW(); const x = [...f.querySelectorAll("[data-ouvrir]")].find(y => y.dataset.ouvrir === i); if (x) x.focus({ preventScroll: true }); return; }
    if (e.target.closest("[data-tout]")) { const l = [...f.querySelectorAll("[data-ouvrir]")].map(x => x.dataset.ouvrir); if (l.every(i => F.ouverts.has(i))) F.ouverts.clear(); else l.forEach(i => F.ouverts.add(i)); dessinerParcellesW(); return; }
    if (e.target.closest("[data-planvoir]")) { F.plan = !F.plan; dessinerParcellesW(); return; }
    const g = e.target.closest("[data-plan]"); if (g && !F.suite) { cocher(+g.dataset.plan, !F.sel[g.dataset.plan]); dessinerParcellesW(); } });
  if (document.getElementById("produits")) brancherProduits(f);
}
function enregistrerW() {
  const err = []; const sel = Object.entries(F.sel).map(([id, x]) => ({ p: parc(id), x, s: x.s.map(v => v === "" || v === undefined ? 0 : num(v)) }));
  if (!sel.length) err.push("Cochez au moins une parcelle.");
  if (F.jours.some(j => !/^\d{4}-\d{2}-\d{2}$/.test(j.date))) err.push("Indiquez la date de chaque journée.");
  if (new Set(F.jours.map(j => j.date)).size !== F.jours.length) err.push("Deux journées ont la même date.");
  if (F.mode === "fait" && F.jours.some(j => j.date > auj())) err.push("Une date est dans le futur. Utilisez « À prévoir » pour un travail à venir.");
  sel.forEach(({ p, x, s }) => { if (s.some(v => v === null || v < 0)) err.push(`${p.nom} : surface illisible.`); else { const t = s.reduce((a, b) => a + b, 0), m = maxSel(p.id, x); if (t <= 0) err.push(`${p.nom} : indiquez la surface faite, ou décochez la parcelle.`); if (t > m + .01) err.push(`${p.nom} : ${nb(t)} ares saisis pour ${nb(m)} possibles.`); } });
  if (F.jours.length > 1) F.jours.forEach((j, i) => { if (!sel.some(z => z.s[i] > 0)) err.push(`Aucune surface le ${dateC(j.date) || "jour " + (i + 1)}.`); });
  if (F.type === "Désherbage" && !F.detail) err.push("Précisez si le désherbage est mécanique ou fait avec un herbicide.");
  if (estPhyto(F)) {
    F.produits = lireProduits(); const qui = Domaine.utilisateur().nom;
    const jours = F.jours.map((j, i) => ({ date: j.date, heure_debut: j.hd, heure_fin: j.hf, stade: F.stade, applicateur: F.applicateur, materiel: F.materiel, mode: F.mode_app, observation: F.observation, saisi_par: qui, remplace_id: i === 0 ? F.remplace_id : null, rentree_delai: F.rentree_delai, rentree_motif: F.rentree_motif, produits: F.produits,
      parcelles: Object.fromEntries(sel.filter(z => z.s[i] > 0).map(z => [z.p.id, String(z.s[i])])), parties: Object.fromEntries(sel.map(z => [z.p.id, z.x.partie])) }));
    if (!err.length) jours.forEach(sa => { const r = validerEtEnregistrer(sa, true); (r.err || []).forEach(m => { if (!err.includes(m)) err.push(m); }); });
    if (err.length) return { err };
    const groupe = jours.length > 1 ? "g" + Date.now().toString(36) : F.remplace_id ? (S.traitements.find(t => t.id === F.remplace_id) || {}).groupe || null : null; const ts = jours.map(sa => { const r = validerEtEnregistrer(sa); r.t.groupe = groupe; return r; }); sauver();
    if (F.suite) { S.travaux = S.travaux.filter(t => t.id !== F.suite); sauver(); }
    const parCarnet = {}; ts.forEach(r => r.t.parcelles.forEach(pa => { parCarnet[pa.societe_id] = (parCarnet[pa.societe_id] || 0) + r.t.produits.length; }));
    const detailCarnets = Object.keys(parCarnet).length > 1 || +Object.keys(parCarnet)[0] !== F.sid ? ` (${Object.entries(parCarnet).map(([i, n]) => `${n} au carnet ${nomSociete(+i)}`).join(", ")})` : "";
    return { ok: `${ts.length > 1 ? `${ts.length} journées de traitement enregistrées` : `Traitement n° ${ts[0].t.id} enregistré`} : ${ts.reduce((a, r) => a + r.lignes, 0)} ligne(s) au registre${detailCarnets}.`, vers: ["traitements", { annee: ts[0].t.date.slice(0, 4), id: ts[0].t.id }] };
  }
  const prest = F.par === "prest" ? F.prest.trim() : ""; if (F.par === "prest" ? !prest : !F.ops.length) err.push(F.par === "prest" ? "Indiquez le nom du prestataire." : "Indiquez qui fait le travail.");
  const hl = F.hl ? num(String(F.hl).replace(/\s/g, "")) : null; if (F.type === "Vendange" && F.mode === "fait" && F.hl && !(hl > 0)) err.push("Récolte : indiquez un volume en hectolitres.");
  if (err.length) return { err };
  let nomPrest = null; if (prest) { let x = prestataires().find(y => y.v.toLowerCase() === prest.toLowerCase()); if (!x) prestataires().push(x = { v: prest, actif: 1 }); x.actif = 1; nomPrest = x.v; }
  const commun = { detail: F.detail || null, tracteur: F.tracteur || null, outil: F.outil || null, operateurs: nomPrest ? [] : F.ops, prestataire: nomPrest, observation: F.observation.trim() || null, saisi_par: Domaine.utilisateur().nom, cree_le: maintenant() };
  if (hl) commun.hl = hl; if (num(F.degre)) commun.degre = num(F.degre);
  let t = F.suite && S.travaux.find(x => x.id === F.suite);
  if (!t) { t = { id: nouvelId(S.travaux), societe_id: F.sid, type: F.type, jours: [], parcelles: sel.map(z => ({ parcelle_id: z.p.id, partie: z.x.partie || null, surface: F.mode === "prevu" ? z.s[0] : maxSel(z.p.id, z.x) })) }; S.travaux.push(t); }
  if (F.suite) { commun.operateurs = [...new Set([...t.operateurs, ...commun.operateurs])]; commun.prestataire = nomPrest || t.prestataire || null; }
  Object.assign(t, commun);
  if (F.mode === "prevu") { t.statut = "prevu"; t.date_prevue = F.jours[0].date; }
  else { F.jours.forEach((j, i) => { const s = Object.fromEntries(sel.filter(z => z.s[i] > 0).map(z => [z.p.id, z.s[i]])); const e = t.jours.find(x => x.date === j.date); if (e) Object.entries(s).forEach(([k, v]) => { e.surfaces[k] = (e.surfaces[k] || 0) + v; }); else t.jours.push({ date: j.date, surfaces: s }); });
    t.jours.sort((a, b) => a.date.localeCompare(b.date)); t.statut = t.parcelles.every(x => x.surface - surfFaite(t, x.parcelle_id) < .01) ? "fait" : "encours"; }
  journal(commun.saisi_par, F.mode === "prevu" ? "travail prévu" : "travail enregistré", `${t.type} n° ${t.id}`); sauver();
  const recolte = t.type === "Vendange" && t.jours.length; if (recolte) versCave(t);
  return { ok: recolte ? (t.hl ? `Vendange enregistrée : ${nb(t.hl)} hL. Elle est dans Cave, « Vendanges à encuver ».` : "Vendange enregistrée. Notez son volume pour qu'elle apparaisse dans Cave.") : t.statut === "prevu" ? "Travail prévu." : t.statut === "encours" ? "Journée enregistrée. Le travail reste en cours." : "Travail enregistré et terminé.", vers: ["travaux", { id: t.id, campagne: t.jours.length ? campagneDe(t.jours[0].date) : campagneDe(t.date_prevue) }] };
}

/* ---------- Frise du millésime */
function vFrise(q) {
  const s = soc(); const camp = +q.get("campagne") || Math.max(...S.traitements.filter(t => concerne(t, s.id)).map(t => campagneDe(t.date)), 2026); const fam = q.get("famille") || ""; const ilot = q.get("ilot") || "";
  const ps = S.parcelles.filter(p => saisissable(p, s.id) && p.actif && (!ilot || p.ilot === ilot)).sort((a, b) => (a.ilot || "").localeCompare(b.ilot || "") || a.nom.localeCompare(b.nom));
  const t0 = Date.UTC(camp - 1, 10, 1), t1 = Date.UTC(camp, 10, 1); const pos = iso => { const [y, m, d] = iso.split("-").map(Number); return (Date.UTC(y, m - 1, d) - t0) / (t1 - t0) * 100; };
  const ev = evenements(s.id).filter(e => campagneDe(e.date) === camp && (!fam || infoType(e.type)[1] === fam));
  const mois = Array.from({ length: 12 }, (_, i) => { const m = (10 + i) % 12; return { n: MOIS[m], x: (Date.UTC(camp - 1, 10 + i, 1) - t0) / (t1 - t0) * 100 }; });
  const lignes = ps.map(p => { const vus = {}; ev.filter(e => e.pid === p.id).forEach(e => { const v = vus[e.k] = vus[e.k] || { ...e, s: 0, fin: e.date }; v.s += e.s; if (e.date > v.fin) v.fin = e.date; if (e.date < v.date) v.date = e.date; });
    const l = Object.values(vus).sort((a, b) => a.date.localeCompare(b.date)); const niv = []; l.forEach(e => { const x = pos(e.date); let n = 0; while (niv[n] !== undefined && x - niv[n] < 2.1) n++; niv[n] = x; e.x = x; e.n = n; });
    return `<div class="fr-l"><a class="fr-n" href="${lien("parcelles", { id: p.id })}">${esc(p.nom)}<small>${nb(p.surface_ares)} a</small></a><div class="fr-p" style="height:${Math.max(1, niv.length) * 25 + 9}px">${mois.map(m => `<i style="left:${m.x}%"></i>`).join("")}${l.map(e => `<a href="${e.lien}" data-n="${esc(e.nom)}" data-t="${esc(e.det)}" data-q="${esc(`${dateC(e.date)}${e.fin !== e.date ? " au " + dateC(e.fin) : ""} · ${nb(e.s)} a`)}" aria-label="${esc(`${e.nom} ${e.det}, ${dateC(e.date)}`)}" style="left:${Math.min(98, e.x).toFixed(2)}%;top:${5 + e.n * 25}px">${puceType(e.type, "")}</a>`).join("")}</div></div>`; });
  const op = (l, v, vide) => `<option value="">${vide}</option>` + l.map(([k, lib]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(lib)}</option>`).join("");
  return { titre: `Millésime ${camp}`, barre: `<div class="cf-barre"><h1>Frise du millésime ${camp}</h1><div class="cf-actions"><a class="cf-btn cf-btn-principal" href="${lien("saisie")}">Ajouter un travail</a></div></div><div class="filtres"><label class="cf-label">Millésime<span class="cf-champ"><select data-filtre="campagne">${campagnes().map(c => `<option ${c === camp ? "selected" : ""}>${c}</option>`).join("")}</select></span></label><label class="cf-label">Îlot<span class="cf-champ"><select data-filtre="ilot">${op([...new Set(S.parcelles.filter(p => p.societe_id === s.id && p.ilot).map(p => p.ilot))].sort().map(i => [i, i]), ilot, "Tous")}</select></span></label><label class="cf-label">Travaux<span class="cf-champ"><select data-filtre="famille">${op(Object.entries(FAMILLES), fam, "Tous")}</select></span></label></div>`,
    contenu: `<div class="frise"><div class="fr-int"><div class="fr-l fr-h"><span class="fr-n">Parcelle</span><div class="fr-p">${mois.map(m => `<span style="left:${m.x}%">${m.n}</span>`).join("")}</div></div>${lignes.join("")}</div><p class="fr-leg">${typesActifs().filter(t => ev.some(e => e.type === t)).map(t => `${puceType(t)} ${esc(t)}`).join(" &nbsp; ")}</p><p class="cf-aide">Un millésime va de novembre à octobre.</p></div>` };
}

/* Bulle d'une pastille : au survol sur ordinateur, au toucher sur téléphone et tablette */
let bulleF = null; const fermerBulleF = () => { if (!bulleF) return; bulleF.a.classList.remove("vu"); bulleF.el.remove(); bulleF = null; };
function montrerBulleF(a, touche) {
  if (bulleF && bulleF.a === a) return; fermerBulleF(); const el = document.createElement("div"); el.className = "fr-bulle" + (touche ? " touche" : ""); if (!touche) el.setAttribute("role", "tooltip"); const d = a.dataset;
  el.innerHTML = joli(`<strong>${esc(d.n)}</strong>${d.t ? `<span>${esc(d.t)}</span>` : ""}<span class="q">${esc(d.q)}</span>${touche ? `<a class="cf-btn" href="${esc(a.getAttribute("href"))}">Voir le travail</a>` : ""}`); document.body.appendChild(el); const r = a.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, bas = touche ? 104 : 8, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), haut = r.bottom + 8 + h > innerHeight - bas;
  el.style.left = x + "px"; el.style.top = (haut ? r.top - h - 8 : r.bottom + 8) + "px"; el.style.transformOrigin = `${r.left + r.width / 2 - x}px ${haut ? "100%" : "0"}`; a.classList.add("vu"); bulleF = { a, el, touche };
}
const pastille = e => e.target.closest && e.target.closest(".fr-p a"); let doigtF = false;
document.addEventListener("pointerdown", e => { doigtF = e.pointerType !== "mouse"; }, true);
document.addEventListener("mouseover", e => { if (doigtF) return; const a = pastille(e); if (a) montrerBulleF(a, false); else if (bulleF && !bulleF.touche) fermerBulleF(); });
document.addEventListener("focusin", e => { const a = pastille(e); if (a && !doigtF && a.matches(":focus-visible")) montrerBulleF(a, false); });
document.addEventListener("click", e => { const a = pastille(e); if (a && doigtF) { e.preventDefault(); e.stopPropagation(); if (bulleF && bulleF.a === a) fermerBulleF(); else montrerBulleF(a, true); return; } if (bulleF && !bulleF.el.contains(e.target)) { const t = bulleF.touche; fermerBulleF(); if (t && !e.target.closest(".m-tab")) { e.preventDefault(); e.stopPropagation(); } } }, true);
addEventListener("scroll", fermerBulleF, { capture: true, passive: true }); addEventListener("hashchange", fermerBulleF); addEventListener("keydown", e => { if (e.key === "Escape") fermerBulleF(); });

/* ---------- Prestataires : qui a fait quoi, où et quand */
function vPrestataires(q) {
  const l = prestataires(), nom = q.get("nom") || (l.find(x => x.actif) || {}).v || ""; const W = S.travaux.filter(t => t.prestataire); const de = n => W.filter(t => t.prestataire === n); const surf = L => L.reduce((a, t) => a + t.jours.reduce((b, j) => b + surfJour(j), 0), 0); const fin = t => t.jours.length ? t.jours[t.jours.length - 1].date : t.date_prevue || ""; const mes = de(nom).sort((a, b) => fin(b).localeCompare(fin(a))); const x = l.find(y => y.v === nom);
  return { titre: "Prestataires", barre: `<div class="cf-barre"><h1>Prestataires</h1></div><form class="filtres" data-form="w-liste" data-cle="prestataire"><label class="cf-label">Ajouter un prestataire<span class="cf-champ"><input name="v" required placeholder="Nom"></span></label><button class="cf-btn cf-btn-principal">Ajouter</button></form>`,
    contenu: `<div class="prest"><section><table class="cf-tableau"><thead><tr><th>Prestataire</th><th class="cf-nombre">Travaux</th><th class="cf-nombre">Surface</th></tr></thead><tbody>${l.map(p => { const h = lien("prestataires", { nom: p.v }); return `<tr data-href="${h}" ${p.v === nom ? 'aria-selected="true"' : ""} class="${p.actif ? "" : "annule"}"><td class="cf-principal"><a class="ligne" href="${h}">${esc(p.v)}</a></td><td class="cf-nombre">${de(p.v).length}</td><td class="cf-nombre">${ha(surf(de(p.v)))}</td></tr>`; }).join("") || `<tr><td colspan="3">Aucun prestataire. Ajoutez-en un ci-dessus.</td></tr>`}</tbody></table></section>
      <section class="pd">${x ? `<div class="tete"><h2>${esc(nom)}</h2><button class="cf-btn" data-act="w-liste" data-cle="prestataire" data-i="${l.indexOf(x)}">${x.actif ? "Retirer de la liste" : "Remettre dans la liste"}</button></div>${mes.length ? `<div style="overflow-x:auto"><table class="cf-tableau"><thead><tr><th>Quand</th><th>Travail</th><th>Vignes</th><th class="cf-nombre">Surface</th><th>Statut</th></tr></thead><tbody>${mes.map(t => `<tr data-href="${lien("travaux", { id: t.id })}"><td>${periode(t)}</td><td class="cf-principal"><a class="ligne" href="${lien("travaux", { id: t.id })}">${puceType(t.type)} ${esc(t.type)}</a><br><small class="texte-3">${esc(Domaine.societe((S.societes.find(y => y.id === t.societe_id) || {}).nom || ""))}</small></td><td>${esc(t.parcelles.map(nomParc).join(", "))}</td><td class="cf-nombre">${ha(surf([t]))}</td><td>${statutT(t.statut)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="cf-aide">Aucun travail noté. Dans « Ajouter un travail », choisissez « Un prestataire ».</p>`}` : ""}</section></div>` };
}
/* Première ouverture : deux prestataires inventés, reliés à quelques travaux d'exemple */
function amorcerPrestataires() {
  if (S.listes.prestataire) return; S.listes.prestataire = [{ v: "Équipe de taille (exemple)", actif: 1 }, { v: "Entreprise de travaux (exemple)", actif: 1 }];
  S.travaux.filter(t => t.exemple && t.statut === "fait").forEach(t => { const p = t.type === "Tirage des bois" ? 0 : t.type === "Relevage" ? 1 : -1; if (p >= 0 && t.id % 2) { t.prestataire = S.listes.prestataire[p].v; t.operateurs = []; } });
}
/* ---------- Paramètres : parcelles, types de travaux, prestataires, opérateurs */
const FIXES = { "Traitements": "alimente le registre phyto", "Désherbage": "peut alimenter le registre phyto", "Travail du sol": "a sa propre liste de façons", "Vendange": "envoie la récolte en cave" };
function blocParam(on, id) {
  const ici = i => lien("referentiels", { onglet: on, id: i }), neuf = id === "nouveau", ret = x => (x.actif ? "" : RETIRE("Retiré")); let tete, lignes, fiche = "", suite = "";
  const rang = (x, h, sel, nom, ...c) => `<tr data-href="${h}" class="${x.actif ? "" : "annule"}" ${sel ? 'aria-selected="true"' : ""}><td class="cf-principal"><a class="ligne" href="${h}">${nom}</a>${ret(x)}</td>${c.map(y => `<td>${y}</td>`).join("")}</tr>`;
  const pan = (titre, x, form, corps, bascule) => `<section class="cf-detail"><div style="display:flex"><h2>${esc(titre)}</h2><a class="fermer" href="${lien("referentiels", { onglet: on })}" aria-label="Fermer">×</a></div><form class="form-detail" data-form="p-${form}" data-avant="${esc(x.v || "")}">${corps}<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="cf-btn cf-btn-principal">Enregistrer</button>${x.v && bascule ? `<button type="button" class="cf-btn" data-act="w-retire" data-liste="${form}" data-v="${esc(x.v)}">${x.actif ? "Retirer de la liste" : "Remettre dans la liste"}</button>` : ""}</div></form></section>`;
  const nom = (x, ph) => `<label class="cf-label">Nom<span class="cf-champ"><input name="v" required value="${esc(x.v || "")}" placeholder="${ph}"></span></label>`;
  if (on === "parcelles") {
    const s = soc(); tete = ["Parcelle", "Îlot", "Cépage", "Surface"]; lignes = S.parcelles.filter(p => saisissable(p, s.id)).sort((a, b) => b.actif - a.actif || a.nom.localeCompare(b.nom)).map(p => rang(p, lien("parcelles", { id: p.id, mod: 1 }), false, esc(p.nom), esc(p.ilot || ""), esc(p.cepage || ""), `${nb(p.surface_ares)} a`));
  } else if (on === "travaux") {
    const x = neuf ? { actif: 1 } : S.types_travaux.find(y => y.v === id); tete = ["Travail", "Famille"]; lignes = S.types_travaux.slice().sort((a, b) => b.actif - a.actif).map(y => rang(y, ici(y.v), x === y, `${puceType(y.v, "")} ${esc(y.v)}`, FAMILLES[infoType(y.v)[1]]));
    if (x) { const [l, fam] = x.v ? infoType(x.v) : ["", "autre"], fixe = FIXES[x.v]; fiche = pan(x.v || "Nouveau travail", x, "travail", `${fixe ? `<p class="cf-aide">Ce travail ${fixe} : son nom ne change pas.</p>` : nom(x, "Ex. : effeuillage")}<div class="deux"><label class="cf-label">Lettres<span class="cf-champ"><input name="l" maxlength="2" required value="${esc(l)}"></span></label><label class="cf-label">Famille<span class="cf-champ"><select name="fam">${Object.entries(FAMILLES).map(([k, lib]) => `<option value="${k}" ${k === fam ? "selected" : ""}>${lib}</option>`).join("")}</select></span></label></div>${x.v && !fixe ? `<p class="cf-aide">Un nouveau nom s'applique aussi aux travaux déjà notés.</p>` : ""}`, true); }
    const r = S.reglages.rendement || {}, sol = S.listes.sol || [];
    suite = `<section class="section"><h2>Façons de travailler le sol</h2><div class="puces-l">${sol.map((y, i) => `<span class="${y.actif ? "" : "annule"}">${esc(y.v)} <button class="cf-btn-lien" data-act="w-liste" data-cle="sol" data-i="${i}">${y.actif ? "Retirer" : "Remettre"}</button></span>`).join("")}</div><form class="ligne-form" data-form="w-liste" data-cle="sol"><label class="cf-label">Ajouter<span class="cf-champ"><input name="v" required></span></label><button class="cf-btn">Ajouter</button></form></section><form class="section" data-form="w-rendement"><h2>Plafond de rendement</h2><p class="cf-aide">En hL/ha, d'après le cahier des charges de l'année. Affiché avec chaque vendange.</p><div class="ligne-form"><label class="cf-label">Sancerre<span class="cf-champ"><input name="s" inputmode="decimal" value="${r.SANCERRE ? nb(r.SANCERRE) : ""}"></span></label><label class="cf-label">Menetou-Salon<span class="cf-champ"><input name="m" inputmode="decimal" value="${r["MENETOU-SALON"] ? nb(r["MENETOU-SALON"]) : ""}"></span></label><button class="cf-btn">Enregistrer</button></div></form>`;
  } else {
    const pr = on === "prestataires", l = pr ? prestataires() : Domaine.d.operateurs, x = neuf ? { actif: 1 } : l.find(y => y.v === id), n = v => S.travaux.filter(t => pr ? t.prestataire === v : t.operateurs.includes(v)).length; tete = [pr ? "Prestataire" : "Opérateur", "Travaux notés"];
    lignes = l.slice().sort((a, b) => b.actif - a.actif).map(y => rang(y, ici(y.v), x === y, esc(y.v), `${n(y.v) || "Aucun"} travail${n(y.v) > 1 ? "x" : ""}`.replace("travailx", "travaux"))); if (x) fiche = pan(x.v || (pr ? "Nouveau prestataire" : "Nouvel opérateur"), x, pr ? "prestataire" : "operateur", nom(x, "Nom") + `<p class="cf-aide">${pr ? "Un nouveau nom s'applique aussi aux travaux déjà notés." : "Même liste dans Vigne, Atelier et Cave. Un nouveau nom s'applique partout."}</p>`, true);
  }
  return `<div class="zone"><div class="principal"><table class="cf-tableau"><thead><tr>${tete.map(t => `<th>${t}</th>`).join("")}</tr></thead><tbody>${lignes.join("") || `<tr><td colspan="${tete.length}" class="vide">Liste vide.</td></tr>`}</tbody></table>${suite}</div>${fiche}</div>`;
}
/* Enregistrer une fiche de Paramètres : un nom corrigé suit dans tout l'historique */
function enregistrerParam(quoi, avant, g) {
  const v = g("v") || avant; if (quoi === "operateur") return Domaine.opNote(avant, v);
  const l = quoi === "travail" ? S.types_travaux : prestataires(); if (!v) return "Indiquez un nom."; if (l.some(x => x.v !== avant && x.v.toLowerCase() === v.toLowerCase())) return `${v} est déjà dans la liste.`; let x = l.find(y => y.v === avant); if (!x) l.push(x = { v, actif: 1 });
  if (quoi === "travail") { Object.assign(x, { v, l: g("l"), fam: g("fam") }); S.travaux.forEach(t => { if (avant && t.type === avant) t.type = v; }); } else { x.v = v; S.travaux.forEach(t => { if (avant && t.prestataire === avant) t.prestataire = v; }); }
  journal(Domaine.utilisateur().nom, "paramètre modifié", avant && avant !== v ? `${avant} devient ${v}` : v); sauver(); return "";
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act^='w-']"); if (!b) return; const a = b.dataset.act; const t = S.travaux.find(x => x.id === +b.dataset.id);
  if (a === "w-j-plus") { const d = new Date((F.jours[F.jours.length - 1].date || auj()) + "T12:00"); d.setDate(d.getDate() + 1); F.jours.push({ date: Domaine.jourIso(d), hd: "", hf: "" }); Object.keys(F.sel).forEach(i => F.ouverts.add(parc(i).ilot || "Sans îlot")); if (F.jours.every(j => j.date <= Domaine.jourIso(d)) && Domaine.jourIso(d) > auj()) { F.jours.forEach((j, i) => { const x = new Date(auj() + "T12:00"); x.setDate(x.getDate() - (F.jours.length - 1 - i)); j.date = Domaine.jourIso(x); }); } Object.values(F.sel).forEach(x => x.s.push("")); refaire(); }
  else if (a === "w-j-moins") { F.jours.splice(+b.dataset.i, 1); Object.values(F.sel).forEach(x => x.s.splice(+b.dataset.i, 1)); refaire(); }
  else if (a === "w-reste") { const x = F.sel[b.dataset.id]; const n = F.jours.length - 1; const autres = x.s.reduce((s, v, i) => i === n ? s : s + (num(v) || 0), 0); x.s[n] = Math.round(Math.max(0, maxSel(b.dataset.id, x) - autres) * 100) / 100; dessinerParcellesW(); }
  else if (a === "w-terminer") { t.statut = "fait"; journal(Domaine.utilisateur().nom, "travail terminé", `${t.type} n° ${t.id}`); sauver(); flash("Travail terminé."); rendre(); }
  else if (a === "w-supprimer") { if (confirm("Supprimer ce travail ?")) { S.travaux = S.travaux.filter(x => x !== t); Domaine.modifier(d => { d.apports = d.apports.filter(x => !(x.travail === t.id && x.statut === "attente")); }); journal(Domaine.utilisateur().nom, "travail supprimé", `${t.type} n° ${t.id}`); sauver(); flash("Travail supprimé."); aller("travaux"); } }
  else if (a === "w-retire") { const v = b.dataset.v, k = b.dataset.liste; if (k === "operateur") Domaine.opBascule(v); else { const x = (k === "travail" ? S.types_travaux : prestataires()).find(y => y.v === v); x.actif = x.actif ? 0 : 1; sauver(); } rendre(); }
  else if (a === "w-liste") { const l = b.dataset.cle === "types_travaux" ? S.types_travaux : S.listes[b.dataset.cle]; const x = l[+b.dataset.i]; x.actif = x.actif ? 0 : 1; sauver(); rendre(); }
});
document.addEventListener("submit", e => {
  const typ = e.target.dataset.form; if (typ === "w-saisie") { e.preventDefault(); const r = enregistrerW(); if (r.err) { r.err.forEach(x => flash(x, "erreur")); rendre(); window.scrollTo(0, 0); } else { F = null; flash(r.ok); aller(...r.vers); } }
  else if (typ === "w-liste") { e.preventDefault(); const v = e.target.v.value.trim(); const k = e.target.dataset.cle, l = k === "types_travaux" ? S.types_travaux : (S.listes[k] = S.listes[k] || []); const x = l.find(y => y.v.toLowerCase() === v.toLowerCase()); if (x) x.actif = 1; else if (v) l.push({ v, actif: 1 }); sauver(); rendre(); }
  else if (typ && typ.startsWith("p-")) { e.preventDefault(); const quoi = typ.slice(2), err = enregistrerParam(quoi, e.target.dataset.avant, k => (e.target.elements[k] ? e.target.elements[k].value.trim() : "")); if (err) { flash(err, "erreur"); rendre(); } else { flash("Enregistré."); aller("referentiels", { onglet: { travail: "travaux", prestataire: "prestataires", operateur: "operateurs" }[quoi] }); } }
  else if (typ === "w-rendement") { e.preventDefault(); S.reglages.rendement = { SANCERRE: num(e.target.s.value), "MENETOU-SALON": num(e.target.m.value) }; sauver(); flash("Plafonds enregistrés."); rendre(); }
});
