/* Tablette du poste d'étiquetage, en trois étapes : choisir les commandes, étiqueter vin par vin, terminer les commandes.
   On amène un box d'un seul vin, on étiquette et on met en carton pour chaque commande, puis on passe au vin suivant. */
"use strict";
const FINIES = ["prete", "enlevement", "expediee"];
/* Un box plein contient 500 à 600 bouteilles de 75 cl */
const BOX = [500, 600];
function commencerSerie(S, ids, t) {
  const enc = S.serie.filter(id => { const o = S.orders.find(x => x.id === id); return o && o.statut === "encours"; });
  const base = enc.length ? S.serie : S.orders.filter(o => o.statut === "encours").map(o => o.id);
  const neuves = ids.filter(id => { const o = S.orders.find(x => x.id === id); return o && ["etiquetage", "encours"].includes(o.statut); });
  S.serie = [...new Set([...base, ...neuves])];
  neuves.forEach(id => { const o = S.orders.find(x => x.id === id); o.vue = true; if (o.statut === "etiquetage") { o.statut = "encours"; o.hist.push({ t, txt: "Préparation commencée" }); S.log.push({ t, txt: `Commande ${o.num} · préparation commencée` }); } });
}
/* Les plus pressées d'abord */
const parDate = (a, b) => a.souhaitee < b.souhaitee ? -1 : a.souhaitee > b.souhaitee ? 1 : a.num - b.num;
/* La série garde ses commandes finies : les totaux ne bougent pas en route, et on voit que tout est prêt */
function maSerie() {
  const enc = S.orders.some(o => o.statut === "encours");
  return S.orders.filter(o => o.statut === "encours" || (S.serie.includes(o.id) && !estArchivee(o) && (enc ? FINIES.includes(o.statut) : o.statut === "prete"))).sort(parDate);
}
const enAttente = () => S.orders.filter(o => o.statut === "etiquetage").sort(parDate);
const ligneFinie = l => !!(l.ce && l.et && l.ca);
const estPrete = o => FINIES.includes(o.statut);
const presse = o => !estPrete(o) && o.souhaitee <= TODAY();
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const pourQuand = o => o.souhaitee === TODAY() ? "Aujourd'hui" : o.souhaitee === plusJ(1) ? "Demain" : fmtD(o.souhaitee);

/* ---------- morceaux d'écran */
const ROBES = { blanc: "#DCC765", rouge: "#8A2438", rose: "#E8A598" };
/* Une demie est dessinée plus petite, un magnum plus grand */
const dessin = (cid, h, hb) => { const c = cuv(cid), k = +c.cl === 37.5 ? .7 : +c.cl === 150 ? 1.15 : 1, y = Math.round(h * k); return `<svg class="tb-btl" width="${Math.round(y * .375)}" height="${y}" viewBox="0 0 24 64" aria-hidden="true"><path d="M9 1h6v18c0 5 5 7 5 14v27a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V33c0-7 5-9 5-14z" fill="${ROBES[c.coul] || ROBES.blanc}" stroke="currentColor"/>${etqDe(cid, hb) ? `<image href="${etqDe(cid, hb)}" x="4.4" y="35" width="15.2" height="20" preserveAspectRatio="xMidYMid ${PHOTOS[`${hb}:etq`] ? "slice" : "meet"}"/>` : `<path d="M4.5 38h15v14h-15z" fill="#FFFFFF"/>`}</svg>`; };
const coche = (ok, t) => `<svg class="tb-coche ${ok ? "on" : ""}" width="${t}" height="${t}" viewBox="0 0 26 26" aria-hidden="true"><rect x="1" y="1" width="24" height="24" rx="3.5" stroke-width="2"/>${ok ? `<path d="M7 13.5l4 4L19 9" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</svg>`;
/* « 10 cartons Manu 6 » ; pour un type nommé d'un seul chiffre, « 10 cartons de 6 » */
const cartonsNommes = (t, k) => `${pluriel(k, "carton")}${/^\d+$/.test(t.nom) ? " de" : ""} ${esc(t.nom)}`;
function cartonsTxt(o, l) {
  const n = alloc(l), p = Math.floor(n / l.carton), r = n % l.carton, t = typeDe(l), a = p ? cartonsNommes(t, p) : "";
  return !r ? a : o.mix ? `${a ? a + " + " : ""}${r} à mélanger` : a ? `${a} + 1 de ${r}` : `${cartonsNommes(t, 1)} (${r} bouteilles)`;
}
const cartonsDe = o => `${enPalette(o) ? "Palette" : "Vrac"}, ${pluriel(totCartons(o), "carton")}`;
const remarques = (o, notes = true) => `${expo(o)}${o.pb ? `<span class="tb-rem pb">Problème signalé</span>` : ""}${presse(o) ? `<span class="tb-rem">Urgent</span>` : ""}${o.via ? `<span class="tb-rem">Livrer chez ${esc(o.via)}</span>` : ""}${notes && o.notes ? `<span class="tb-rem note">${esc(o.notes)}</span>` : ""}`;

/* ---------- 1. Choisir */
function tbChoisir(att, serie) {
  const sel = att.filter(o => ui.sel.has(o.id)), enc = serie.some(o => o.statut === "encours");
  if (!att.length) return `<p class="tb-vide">Aucune commande en attente. Les commandes confirmées au bureau arrivent ici.</p>`;
  return `<div class="tb-corps">${att.map(o => { const ok = ui.sel.has(o.id); return `<div class="tb-rang ${ok ? "on" : ""}"><button class="tb-cmd ${ok ? "on" : ""} ${flashIds.has(o.id) ? "flash" : ""}" role="checkbox" aria-checked="${ok}" data-act="tsel" data-id="${o.id}">${coche(ok, 38)}<span class="tb-qui"><b>${esc(cli(o.client).nom)}</b>${remarques(o)}</span>
    <span class="tb-cases">${o.lignes.filter(l => alloc(l)).map(l => caseLigne(o, l)).join("")}</span><span class="tb-date">${pourQuand(o)}</span></button>${bi(o)}</div>`; }).join("")}</div>
  <div class="tb-bas">${sel.length ? "" : `<span>Touchez les commandes à préparer.</span>`}${sel.length ? `<button class="btn p tb-go" data-act="serie">${enc ? "Ajouter" : "Préparer"} ${sel.length > 1 ? `ces ${sel.length} commandes` : "cette commande"}</button>` : ""}</div>`;
}
/* Une case par ligne : le vin, son habillage, son type de carton */
function caseLigne(o, l) {
  const n = alloc(l), q = +l.carton || 6, p = Math.floor(n / q), r = n % q;
  const nb = !r ? pluriel(p, "carton") : `${p ? `${pluriel(p, "carton")} + ` : ""}${o.mix ? `${r} à mélanger` : `1 de ${r}`}`;
  return `<span class="tb-case"><span class="tb-cv">${dessin(l.cuvee, 52, l.hab)}<b>${n}</b><span>${esc(cuv(l.cuvee).nom)}</span></span><span class="tb-ch">${esc(hab(l.hab).nom)}</span><strong>${esc(nomType(typeDe(l)))}</strong><small>${nb}</small></span>`;
}

/* ---------- 2. Étiqueter : un passage par vin, les commandes pressées en tête, regroupées par habillage */
function passages(l) {
  const m = new Map(); l.forEach(o => o.lignes.forEach((x, i) => { if (!alloc(x)) return; if (!m.has(x.cuvee)) m.set(x.cuvee, { id: x.cuvee, l: [] }); m.get(x.cuvee).l.push({ o, l: x, i }); }));
  return [...m.values()].map(p => ({ ...p, n: p.l.reduce((a, x) => a + alloc(x.l), 0), reste: p.l.reduce((a, x) => a + (ligneFinie(x.l) ? 0 : alloc(x.l)), 0), cmds: new Set(p.l.map(x => x.o.id)).size }));
}
function boxTxt(p) { const cl = cuv(p.id).cl; if (cl && +cl !== 75) return ""; const a = Math.ceil(p.n / BOX[1]), b = Math.ceil(p.n / BOX[0]); return `environ ${a === b ? a : `${a} ou ${b}`} box à amener`; }
function tbEtiqueter(serie) {
  const L = passages(serie); if (!L.length) return `<p class="tb-vide">Choisissez d'abord les commandes à préparer.</p>`;
  let k = L.findIndex(p => p.id === ui.tabVin); if (k < 0) { k = Math.max(0, L.findIndex(p => p.reste)); ui.tabVin = L[k].id; }
  const p = L[k], suite = [...L.slice(k + 1), ...L.slice(0, k)].find(x => x.reste), g = new Map();
  p.l.forEach(x => { const im = impDe(x.o, x.l), c = `${x.l.hab}|${im ? im.id : im}`; if (!g.has(c)) g.set(c, { im, l: [] }); g.get(c).l.push(x); });
  const G = [...g.values()], seul = p.l.length === 1;
  return `<div class="tb-deux"><nav class="tb-liste" aria-label="Vins à étiqueter">${L.map(x => `<button data-act="tvin" data-id="${x.id}" class="${x.reste ? "" : "fait"}" ${x === p ? 'aria-current="true"' : ""}><span class="tb-fl">${dessin(x.id, 64, habUnique(x))}</span><span><b>${esc(cuv(x.id).nom)}</b><small>${x.n} pour ${x.cmds > 1 ? `${x.cmds} commandes` : esc(cli(x.l[0].o.client).nom)}</small>${x.l.some(y => !ligneFinie(y.l) && presse(y.o)) ? `<span class="tb-rem">Urgent</span>` : ""}</span>${x.reste ? "" : coche(true, 28)}</button>`).join("")}</nav>
  <div class="tb-vin"><header><span class="tb-fl">${dessin(p.id, 84, habUnique(p))}</span><div><h1>${cuvLib(p.id)}</h1><p>${p.cmds === 1 ? "Tout pour la même commande" : `${p.cmds} commandes, ${pluriel(new Set(p.l.map(x => x.l.hab)).size, "habillage")}`}</p></div><div class="tb-tot"><b>${pluriel(p.n, "bouteille")}</b><span>${boxTxt(p)}</span></div></header>
  <div class="tb-corps">${G.map((h, i) => `<section><button class="tb-hab" data-act="tvoir" data-id="${h.l[0].o.id}" data-i="${h.l[0].i}" aria-label="Voir l'habillage ${esc(hab(h.l[0].l.hab).nom)} et l'impression carton"><span>${i && G[i - 1].l[0].l.hab === h.l[0].l.hab ? "Même habillage" : i ? "Changer pour l'habillage" : "Habillage"} <b>${esc(hab(h.l[0].l.hab).nom)}</b></span><span class="tb-imp ${h.im === undefined ? "achoisir" : ""}">Carton : ${h.im === undefined ? "à choisir au bureau" : nomImp(h.im)}</span></button>
    ${h.l.map(x => { const f = ligneFinie(x.l), q = nbCartons(x.l); return `<div class="tb-ligne ${f ? "fait" : ""} ${seul ? "seul" : ""} ${flashIds.has(x.o.id) ? "flash" : ""}"><button class="tb-l1" tabindex="-1" data-act="tfait" data-id="${x.o.id}" data-i="${x.i}"><b class="tb-n">${alloc(x.l)}</b><span class="tb-qui"><b>${esc(cli(x.o.client).nom)}</b>${remarques(x.o)}</span></button>${traceBoutons(x.o, x)}${bi(x.o)}<button class="tb-l2" role="checkbox" aria-checked="${f}" aria-label="${alloc(x.l)} pour ${esc(cli(x.o.client).nom)}" data-act="tfait" data-id="${x.o.id}" data-i="${x.i}"><span class="tb-ct"><b>${cartonsTxt(x.o, x.l)}</b><small>${!f && x.l.faits ? `${x.l.faits} sur ${q} faits` : enPalette(x.o) ? "Sur sa palette" : "En vrac"}</small></span>${coche(f, 42)}</button></div>${tracePanneau(x.o, x)}`; }).join("")}</section>`).join("")}</div>
  <div class="tb-bas"><span>${p.reste ? `Encore ${p.reste} à étiqueter et à mettre en carton` : "Ce vin est fini."}</span><button class="btn p tb-go" data-act="${suite ? "tvin" : "tetape"}" data-id="${suite ? suite.id : ""}" data-v="terminer">${suite ? `Ensuite : ${esc(cuv(suite.id).nom)}` : "Terminer les commandes"}</button></div></div></div>`;
}

/* ---------- 3. Terminer : l'écran se remplit avec ce qui est coché à l'étape 2 */
function tbTerminer(serie) {
  const dans = new Set(serie.map(o => o.id)), autres = S.orders.filter(o => o.statut === "prete" && !dans.has(o.id)).slice(-4);
  const tuile = (o, l, i) => alloc(l) ? `<button class="tb-tuile ${ligneFinie(l) ? "fait" : ""}" role="checkbox" aria-checked="${ligneFinie(l)}" data-act="tfait" data-id="${o.id}" data-i="${i}" ${fige(o) ? "disabled" : ""}><span class="tb-fl">${dessin(l.cuvee, 66, l.hab)}</span><span><b>${alloc(l)}</b><strong>${esc(cuv(l.cuvee).nom)}</strong><small>${esc(hab(l.hab).nom)}</small><small class="tb-tc">${cartonsTxt(o, l)}</small></span></button>` : "";
  const bloc = o => { const ok = estPrete(o); return `<section class="tb-fin ${ok ? "fait" : ""} ${flashIds.has(o.id) ? "flash" : ""}"><button class="tb-qui" data-act="torder" data-id="${o.id}"><b>${esc(cli(o.client).nom)} ›</b><span>${cartonsDe(o)}</span>${remarques(o)}</button><div class="tb-tuiles">${o.lignes.map((l, i) => tuile(o, l, i)).join("")}</div>${bi(o)}<button class="tb-prete ${ok ? "on" : ""}" role="checkbox" aria-checked="${ok}" aria-label="Commande prête, ${esc(cli(o.client).nom)}" data-act="tfin" data-id="${o.id}" ${fige(o) ? "disabled" : ""}>${ok ? "✓ Prête" : "Prête ?"}</button></section>`; };
  return `<div class="tb-corps">${serie.length ? serie.map(bloc).join("") : `<p class="tb-vide">Choisissez d'abord les commandes à préparer.</p>`}
    ${autres.length ? `<h2 class="tb-h">Déjà prêtes</h2>${autres.map(bloc).join("")}` : ""}</div>
  ${serie.length && serie.every(estPrete) ? `<div class="tb-bas"><span class="tb-ok">Tout est prêt.</span><button class="btn p tb-go" data-act="tetape" data-v="choisir">Choisir d'autres commandes</button></div>` : ""}`;
}
/* Une fois l'enlèvement réservé, la commande ne se modifie plus à l'atelier */
const fige = o => ["enlevement", "expediee"].includes(o.statut);

/* ---------- Une commande en grand */
function tabDetail(o) {
  const ok = estPrete(o), non = fige(o) ? "disabled" : "", pal = enPalette(o);
  return `<div class="tb tb-det"><header><button class="btn" data-act="tretour">‹ Retour</button><h1>${esc(cli(o.client).nom)}</h1>${expo(o)}${bi(o)}<p><b>${cartonsDe(o)}</b><span>Pour ${pourQuand(o).toLowerCase()}</span></p></header>
  ${o.pb ? `<p class="cf-alerte cf-alerte-erreur tb-note"><strong>Problème signalé :</strong> ${esc(o.pb.txt)}. En attente du bureau.</p>` : ""}${o.via ? `<p class="tb-note">Livrer chez ${esc(o.via)}</p>` : ""}${o.notes ? `<p class="tb-note">${esc(o.notes)}</p>` : ""}
  <div class="tb-corps">${o.lignes.map((l, i) => { if (!alloc(l)) return ""; const f = ligneFinie(l), n = nbCartons(l), im = impDe(o, l); return `<section class="tb-dl ${f ? "fait" : ""}"><button class="tb-dv" role="checkbox" aria-checked="${f}" data-act="tfait" data-id="${o.id}" data-i="${i}" ${non}><span class="tb-fl">${dessin(l.cuvee, 96, l.hab)}</span><span class="tb-dn"><b>${cuvLib(l.cuvee)}</b><span>${pluriel(alloc(l), "bouteille")}</span></span><span class="tb-de"><span>Habillage : <b>${esc(hab(l.hab).nom)}</b></span><span>Sur le carton : <b class="${im === undefined ? "achoisir" : ""}">${im === undefined ? "à choisir au bureau" : nomImp(im)}</b></span></span><span class="tb-dc"><b>${cartonsTxt(o, l)}</b></span>${coche(f, 48)}</button>
    <div class="tb-do"><button class="btn" data-act="tvoir" data-id="${o.id}" data-i="${i}">Voir l'habillage et l'impression</button><span class="sp"></span><span>Cartons faits</span><div class="cpt"><button data-act="tcnt" data-id="${o.id}" data-i="${i}" data-v="-1" ${ok ? "disabled" : ""} aria-label="Un carton de moins">−</button><b>${l.faits} / ${n}</b><button data-act="tcnt" data-id="${o.id}" data-i="${i}" data-v="1" ${ok ? "disabled" : ""} aria-label="Un carton de plus">+</button></div></div></section>`; }).join("")}
  ${o.mix && melanges(o).length ? `<div class="tb-plus tmel"><strong>Cartons mélangés</strong>${texteMelanges(o)}</div>` : ""}
  <div class="tb-plus">${pal ? `<strong>Palettes</strong><div class="cpt"><button data-act="tpal" data-id="${o.id}" data-v="-1" ${ok ? "disabled" : ""} aria-label="Une palette de moins">−</button><b>${nbPal(o)}</b><button data-act="tpal" data-id="${o.id}" data-v="1" ${ok ? "disabled" : ""} aria-label="Une palette de plus">+</button></div><button class="btn" data-act="plan" data-id="${o.id}">Voir le plan de palette</button>` : `<strong>Vrac, sans palette</strong>`}<span class="sp"></span><span>Commande ${o.num}${o.lot ? `, lot ${esc(o.lot.num)}` : ""}, environ ${poids(o)} kg</span></div></div>
  <div class="tb-bas">${ok ? `<span class="tb-ok">Commande prête. Le bureau s'occupe de l'enlèvement.</span><button class="btn tb-go" data-act="tfin" data-id="${o.id}" ${non}>Rouvrir la commande</button>` : `<button class="btn cf-btn-danger tb-go" data-act="tpb" data-id="${o.id}">Signaler un problème</button>${o.statut === "encours" ? `<button class="btn tb-go" data-act="tattente" data-id="${o.id}">Remettre en attente</button>` : ""}<span class="sp"></span><button class="btn p tb-go" data-act="tfin" data-id="${o.id}">Commande prête</button>`}</div></div>`;
}

/* ---------- L'écran */
function vTab() {
  ui.sel = ui.sel || new Set(); const serie = maSerie(), att = enAttente(); [...ui.sel].forEach(id => { if (!att.some(o => o.id === id)) ui.sel.delete(id); });
  const fi = ui.fiche && ord(ui.fiche); if (fi) return vFiche(fi); ui.fiche = null;
  const o = ui.tabOrder && ord(ui.tabOrder); if (o && ["etiquetage", "encours", ...FINIES].includes(o.statut)) return tabDetail(o); ui.tabOrder = null;
  if (!ui.tabE) ui.tabE = serie.some(x => x.statut === "encours") ? "etiqueter" : "choisir";
  const P = passages(serie), pf = P.filter(p => !p.reste).length, prets = serie.filter(estPrete).length, msg = S.msgs.filter(m => !m.vu);
  const T = [["choisir", "Choisir les commandes", att.length ? `${att.length} en attente` : "Rien en attente"], ["etiqueter", "Étiqueter, vin par vin", P.length ? `${pf} sur ${P.length} fini${pf > 1 ? "s" : ""}` : "Rien à étiqueter"], ["terminer", "Terminer les commandes", serie.length ? `${prets} sur ${serie.length} prête${prets > 1 ? "s" : ""}` : "Rien à terminer"]];
  return `<div class="tb">${TABLETTE ? "" : `<button class="m-bureau" data-act="view" data-v="pc">‹ Commandes</button>`}<nav class="tb-etapes" aria-label="Étapes">${T.map(([k, nom, sous], i) => `<button data-act="tetape" data-v="${k}" ${k === ui.tabE ? 'aria-current="step"' : ""}><i>${i + 1}</i><span><b>${nom}</b><small>${sous}</small></span></button>`).join("")}</nav>
  ${msg.map(m => `<div class="tb-msg" role="status"><p><b>${esc(m.qui)}, ${fmtT(m.t)}</b> ${esc(m.txt)}</p><button class="btn" data-act="msgvu" data-id="${esc(m.id)}">Vu</button></div>`).join("")}
  ${ui.tabE === "choisir" ? tbChoisir(att, serie) : ui.tabE === "etiqueter" ? tbEtiqueter(serie) : tbTerminer(serie)}</div>`;
}

/* ---------- Message du bureau */
function appliquerMsg(S, e) {
  const p = e.p || {}; if (e.type === "msg" && p.txt && !S.msgs.some(m => m.id === p.id)) { S.msgs.push({ id: String(p.id), txt: String(p.txt).slice(0, 100), qui: String(p.qui || "Bureau"), t: e.t }); S.log.push({ t: e.t, txt: "Message du bureau : " + String(p.txt).slice(0, 100) }); }
  if (e.type === "vin") S.vin = String(p.vin); // le vin ouvert sur la tablette, montré aussi sur la TV
  if (e.type === "cmdvue") { const o = S.orders.find(x => x.id === p.id); if (o) o.vue = true; }
  if (e.type === "msgvu") { const m = S.msgs.find(x => x.id === p.id); if (m && !m.vu) m.vu = { t: e.t, qui: String(p.qui || "") }; }
}
function msgModal() {
  const l = S.msgs.slice(-4).reverse();
  modal(`<h3>Message à l'atelier</h3><label for="msgTxt">Message, 100 caractères au plus</label><input type="text" id="msgTxt" maxlength="100" autocomplete="off"><p class="muted" style="font-size:13px">Il s'affiche en haut de la tablette jusqu'à ce que Kevin ou François touche « Vu ».</p>
    ${l.length ? `<ul class="hist">${l.map(m => `<li>${esc(m.txt)} (${esc(m.qui)}, ${fmtDT(m.t)}) : ${m.vu ? `vu par ${esc(m.vu.qui)} ${fmtDT(m.vu.t)}` : "pas encore vu"}</li>`).join("")}</ul>` : ""}
    <div class="actions"><span class="sp"></span><button class="btn" data-act="mclose">Annuler</button><button class="btn p" data-act="msgok">Envoyer</button></div>`);
  $("#msgTxt").focus();
}

/* ---------- Gestes */
const TOUT_FAIT = l => ({ ce: true, et: true, ca: true, faits: nbCartons(l) }), RIEN_FAIT = { ce: false, et: false, ca: false, faits: 0 };
function haut() { window.scrollTo(0, 0); }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return; const a = b.dataset.act, id = b.dataset.id, o = id && ord(id), i = +b.dataset.i;
  if (a === "tfiche") { ui.fiche = id; ui.pan = null; ui.retourY = scrollY; render(true); haut(); }
  else if (a === "tfermer") { ui.fiche = null; render(true); window.scrollTo(0, ui.retourY || 0); }
  else if (a === "tpan") { ui.vides = false; ui.pan = ui.pan === b.dataset.v ? null : b.dataset.v; render(true); const z = document.querySelector(".tb-pan"), bas = document.querySelector(".tb-bas"), d = z && bas ? z.getBoundingClientRect().bottom - bas.getBoundingClientRect().top : 0; if (d > 0) window.scrollBy(0, d); }
  else if (a === "tcoche" && o) { const l = o.lignes[i], k = b.dataset.k, v = b.dataset.v; if (!l || !["box", "qui"].includes(k)) return; const av = l[k] || []; emit("line_patch", { id, i, patch: { [k]: av.includes(v) ? av.filter(x => x !== v) : [...av, v] } }); }
  else if (a === "tetape") { ui.pan = null; ui.tabE = b.dataset.v; ui.tabOrder = null; render(true); haut(); }
  else if (a === "tsel") { if (ui.sel.has(id)) ui.sel.delete(id); else ui.sel.add(id); if (o && !o.vue) emit("cmdvue", { id }); else render(true); }
  else if (a === "tvin") { ui.tabVin = id; if (S.vin !== id) emit("vin", { vin: id }); else render(true); haut(); }
  else if (a === "tretour") { ui.tabOrder = null; render(true); haut(); }
  else if (a === "serie") { const ids = [...ui.sel]; ui.sel.clear(); ui.tabOrder = null; ui.tabVin = null; ui.tabE = "etiqueter"; emit("serie", { ids }); haut(); }
  else if (a === "tfait" && o && !fige(o)) {
    const l = o.lignes[i]; if (!l) return; const f = ligneFinie(l);
    if (o.statut === "etiquetage") emit("serie", { ids: [id] }); if (o.statut === "prete" && f) emit("statut", { id, statut: "encours", txt: "Rouverte au poste d'étiquetage" });
    emit("line_patch", { id, i, patch: f ? RIEN_FAIT : TOUT_FAIT(l) });
  }
  else if (a === "tfin" && o && !fige(o)) {
    if (o.statut === "prete") { emit("statut", { id, statut: "encours", txt: "Rouverte au poste d'étiquetage" }); return; }
    if (o.statut === "etiquetage") emit("serie", { ids: [id] });
    o.lignes.map((l, k) => [l, k]).filter(([l]) => alloc(l) && !ligneFinie(l)).forEach(([l, k]) => emit("line_patch", { id, i: k, patch: TOUT_FAIT(l) }));
    ui.tabE = "terminer"; if (ui.tabOrder) haut(); ui.tabOrder = null; emit("order_patch", { id, patch: { colis: totCartons(ord(id)) } }); emit("statut", { id, statut: "prete", txt: "Commande prête au conditionnement" }); toast("Commande prête, le bureau est prévenu");
  }
  else if (a === "tattente" && o && o.statut === "encours") { ui.tabOrder = null; ui.tabE = "choisir"; emit("statut", { id, statut: "etiquetage", txt: "Remise en attente à l'atelier" }); haut(); }
  else if (a === "tvoir" && o) { const l = o.lignes[i], im = impDe(o, l); modal(`<h3>${cuvLib(l.cuvee)}</h3>${detailHab(l)}${detailImp(o, l)}<div class="actions"><span class="sp"></span><button class="btn" data-act="mclose">Fermer</button></div>`); }
  else if (a === "msgvu") emit("msgvu", { id, qui: Domaine.utilisateur().nom });
  else if (a === "msgnew") msgModal();
  else if (a === "msgok") { const t = $("#msgTxt").value.trim(); if (!t) { $("#msgTxt").focus(); return; } emit("msg", { id: "g" + uid(), txt: t, qui: Domaine.utilisateur().nom }); closeModal(); toast("Message envoyé à l'atelier"); }
});
