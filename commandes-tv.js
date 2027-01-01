/* TV de l'étiquetage : le miroir de la tablette, vin par vin. On regarde, on ne touche à rien.
   Chaque partie n'est redessinée que si elle change : un mouvement ne se fait qu'une fois, quand quelque chose vient de bouger. */
"use strict";
const TV = { vu: {}, faits: null, part: {}, connus: null, file: [], k: 0 };
const PLEIN = 7000, TOUR = 5000, POSE = 4000;
const cocheTv = (ok, t, neuf) => `<svg class="tv-c ${ok ? "on" : ""} ${neuf ? "pop" : ""}" width="${t}" height="${t}" viewBox="0 0 34 34" role="img" aria-label="${ok ? "Fait" : "À faire"}"><rect x="1.5" y="1.5" width="31" height="31" rx="5" stroke-width="3"/>${ok ? '<path d="M9 17.5l5.5 5.5L25 11.5" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' : ""}</svg>`;
const CLOCHE = '<svg class="cloche" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9 M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
const heureTv = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/* Pose un contenu s'il a changé. S'il déborde, on resserre les lignes, puis on cache ce qui est fait, puis on montre moins de lignes. */
function poser(el, versions) {
  const v0 = versions(0); if (TV.vu[el.id] === v0) return false; TV.vu[el.id] = v0; el.innerHTML = v0; el.classList.remove("serre");
  if (el.scrollHeight > el.clientHeight + 1) el.classList.add("serre");
  for (let n = 1; n < 14 && el.scrollHeight > el.clientHeight + 1; n++) el.innerHTML = versions(n);
  return true;
}
/* n = 0 : tout ; 1 : sans ce qui est fait ; ensuite une ligne de moins à chaque fois */
function court(l, fait, n) { if (!n) return [l, 0, 0]; const r = l.filter(x => !fait(x)), k = Math.max(1, r.length - (n - 1)); return [r.slice(0, k), l.length - r.length, r.length - Math.min(k, r.length)]; }
const reste = (caches, plus, f = "", mot = "fait", fini = false) => caches || plus ? `<li class="tv-suite">${[plus ? `et ${pluriel(plus, "autre")}${fini ? "" : " à faire"}` : "", caches ? `${caches} déjà ${mot}${f}${caches > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ")}</li>` : "";

/* ---------- à gauche : les vins de la série et les impressions carton */
function impTv(serie) {
  const m = new Map(), plus = (p, q, n, ok, t = String(q)) => { if (!n || p === null) return; const k = `${p ? p.id : "?"}|${q}|${t}`; if (!m.has(k)) m.set(k, { p, t, n: 0, ok: true }); const x = m.get(k); x.n += n; x.ok = x.ok && ok; };
  serie.forEach(o => { o.lignes.forEach(l => plus(impDe(o, l), +l.carton, o.mix ? Math.floor(alloc(l) / l.carton) : nbCartons(l), ligneFinie(l) || estPrete(o), typeDe(l).nom)); melanges(o).forEach(x => plus(impAuto(o, "mix", x.q) || undefined, x.q, 1, estPrete(o))); });
  return [...m.values()];
}
function gaucheTv(P, p, imps, n) {
  const pf = P.filter(x => !x.reste).length, [v, vc, vp] = court(n && p ? [p, ...P.filter(x => x !== p)] : P, x => p && !x.reste && x !== p, n), [i, ic, ip] = court(imps, x => p && x.ok, n);
  return `<section><header><h2>Les vins</h2><span>${pf} sur ${P.length} fini${pf > 1 ? "s" : ""}</span></header><ul>${v.map(x => `<li class="tv-v ${x.reste ? "" : "fait"} ${x === p ? "ici" : ""}">${dessin(x.id, 72, habUnique(x))}<span><b>${esc(cuv(x.id).nom)}</b><small>${x.n} pour ${x.cmds > 1 ? `${x.cmds} commandes` : esc(cli(x.l[0].o.client).nom)}</small></span>${x.l.some(y => !ligneFinie(y.l) && presse(y.o)) ? '<em class="tv-u">Urgent</em>' : ""}${x.reste ? "" : cocheTv(true, 42)}</li>`).join("")}${reste(vc, vp, "", "fait", !p)}</ul></section>
  ${imps.length ? `<section><header><h2>Impressions carton</h2><span>${pluriel(imps.reduce((a, x) => a + x.n, 0), "carton")}</span></header><ul>${i.map(x => `<li class="tv-i ${x.ok ? "fait" : ""}">${cocheTv(x.ok, 34)}<b class="${x.p ? "" : "achoisir"}">${x.p ? esc(x.p.nom) : "À choisir au bureau"}</b><span>${x.n} × ${esc(x.t)}</span></li>`).join("")}${reste(ic, ip, "e", "fait", !p)}</ul></section>` : ""}`;
}

/* ---------- à droite : le vin en cours, les commandes par habillage */
function vinTv(p, neufs, n) {
  const [l, caches, plus] = court(p.l, x => p.reste && ligneFinie(x.l), n), g = new Map(), seul = p.l.length === 1, fait = p.n - p.reste;
  l.forEach(x => { const im = impDe(x.o, x.l), c = `${x.l.hab}|${im ? im.id : im}`; if (!g.has(c)) g.set(c, { im, l: [] }); g.get(c).l.push(x); });
  const dites = new Set(), nh = new Set(p.l.map(x => x.l.hab)).size, box = boxTxt(p);
  return `<header class="tv-t">${dessin(p.id, 136, habUnique(p))}<div><h1>${cuvLib(p.id)}</h1><p>${p.cmds === 1 ? "Tout pour la même commande" : `${p.cmds} commandes, ${pluriel(nh, "habillage")}`}</p></div><div class="tv-n"><b>${p.n} <small>${p.n > 1 ? "bouteilles" : "bouteille"}</small></b><p>${box}</p></div></header>
  <div class="tv-b"><div><i style="width:${Math.round(fait / p.n * 100)}%"></i></div><b>${p.reste ? `Encore ${p.reste} à étiqueter` : "Ce vin est fini"}</b></div>
  ${[...g.values()].map((h, i) => `<div class="tv-h"><span>${i || (caches && n) ? "Changer pour l'habillage" : "Habillage"} <b>${esc(hab(h.l[0].l.hab).nom)}</b></span><span>Carton : <b class="${h.im === undefined ? "achoisir" : ""}">${h.im === undefined ? "à choisir au bureau" : nomImp(h.im)}</b></span></div>
  ${h.l.map(x => { const f = ligneFinie(x.l), k = x.o.id + "|" + x.i, note = dites.has(x.o.id) ? "" : x.o.pb ? "Problème signalé, en attente du bureau" : x.o.notes; dites.add(x.o.id); return `<div class="tv-l ${f ? "fait" : ""} ${seul ? "seul" : ""}"><b class="q">${alloc(x.l)}</b><span class="qui"><b>${esc(cli(x.o.client).nom)}${x.o.export ? ` ${expo(x.o)}` : ""}${presse(x.o) ? ' <em class="tv-u">Urgent</em>' : ""}</b>${x.o.via ? `<small>Livrer chez ${esc(x.o.via)}</small>` : ""}${note ? `<small class="${x.o.pb ? "pb" : ""}">${esc(note)}</small>` : ""}</span><span class="ct"><b>${cartonsTxt(x.o, x.l)}</b><small>${!f && x.l.faits ? `${x.l.faits} sur ${nbCartons(x.l)} faits` : enPalette(x.o) ? "Sur sa palette" : "En vrac"}</small></span>${cocheTv(f, 54, neufs.has(k))}</div>`; }).join("")}`).join("")}
  ${reste(caches, plus, "e", "fait", !p.reste).replace(/li/g, "p")}`;
}
/* Tout est étiqueté : il reste à terminer les commandes */
function finTv(serie, n) {
  const pr = serie.filter(estPrete).length, [l, caches, plus] = court(serie, o => pr < serie.length && estPrete(o), n);
  return `<header class="tv-t fin"><div><h1>${pr === serie.length ? "Tout est prêt" : "Terminer les commandes"}</h1></div><b>${pr} sur ${serie.length} prête${pr > 1 ? "s" : ""}</b></header>
  ${l.map(o => `<section class="tv-o ${estPrete(o) ? "fait" : ""}"><div><span><h2>${esc(cli(o.client).nom)}</h2>${expo(o)}<p>${cartonsDe(o)}, pour ${pourQuand(o).replace(/^[AD]/, c => c.toLowerCase())}${o.via ? `, livrer chez ${esc(o.via)}` : ""}</p></span>${estPrete(o) ? `<b class="ok">${cocheTv(true, 54)}Prête</b>` : '<b class="tv-u">À terminer</b>'}</div><ul>${o.lignes.filter(alloc).map(x => `<li>${dessin(x.cuvee, 76, x.hab)}<span><b>${alloc(x)}</b><strong>${esc(cuv(x.cuvee).nom)}</strong><small>${esc(hab(x.hab).nom)}</small><small>${cartonsTxt(o, x)}</small></span></li>`).join("")}</ul></section>`).join("")}
  ${reste(caches, plus, "", "prête").replace(/li/g, "p")}`;
}
const videTv = att => `<header class="tv-t fin"><div><h1>Rien en cours</h1><p>${att.length ? `${pluriel(att.length, "commande")} en attente. Choisissez celles à préparer sur la tablette.` : "Aucune commande à préparer pour le moment."}</p></div></header>`;

/* ---------- en bas : ce qui attend, et les messages du bureau */
function attenteTv(att) {
  const l = [...att].sort((a, b) => !!a.vue - !!b.vue || parDate(a, b)), v = l.slice(0, 3);
  return `<header><h2>En attente</h2><span>${l.length > 3 ? `3 premières sur ${l.length}` : l.length ? pluriel(l.length, "commande") : ""}</span></header>${l.length ? `<ul>${v.map(o => `<li class="${o.vue ? "" : "neuve"}" data-o="${o.id}"><b>${esc(cli(o.client).nom)}</b>${o.vue ? "" : "<i>Nouvelle</i>"}<span>${pluriel(totBt(o), "bouteille")}</span><time class="${presse(o) ? "tv-u" : ""}">${pourQuand(o)}</time></li>`).join("")}</ul>` : "<p>Aucune commande en attente.</p>"}`;
}
function messagesTv(l) {
  return `<header>${CLOCHE}<h2>${l.length > 1 ? "Messages du bureau" : "Message du bureau"}</h2></header><div class="tv-car"><div>${l.map(m => `<article><p class="${m.txt.length > 72 ? "long" : ""}">${esc(m.txt)}</p><small>${esc(m.qui)}, ${fmtT(m.t)}</small></article>`).join("")}</div></div>${l.length > 1 ? `<div class="tv-pts" role="img">${l.map(() => "<i></i>").join("")}</div>` : ""}`;
}
function tournerTv() {
  const c = $("#tv-msg .tv-car > div"); if (!c) return; const n = c.children.length; TV.k = TV.k % n; c.style.transform = `translateX(${-100 * TV.k}%)`;
  const p = $("#tv-msg .tv-pts"); if (p) { [...p.children].forEach((x, i) => x.classList.toggle("on", i === TV.k)); p.setAttribute("aria-label", `Message ${TV.k + 1} sur ${n}`); }
}
/* Un message qui arrive prend tout l'écran quelques secondes, puis rejoint les autres en bas à droite */
function pleinTv() {
  const z = $("#tv-plein"); if (!z || TV.joue || !TV.file.length) return; const id = TV.file.shift(), m = S.msgs.find(x => x.id === id); if (!m || m.vu) { pleinTv(); return; }
  TV.joue = m.id; z.innerHTML = `<div class="${m.txt.length > 72 ? "long" : ""}" role="alert"><h2>${CLOCHE}Message du bureau</h2><p>${esc(m.txt)}</p><small>${esc(m.qui)}, ${fmtT(m.t)}</small></div>`;
  TV.minuteur = setTimeout(rangerTv, PLEIN);
}
function rangerTv() { clearTimeout(TV.minuteur); const z = $("#tv-plein"), d = z && z.firstElementChild; if (d) d.classList.add("sort"); setTimeout(() => { if (z) z.innerHTML = ""; TV.joue = null; pleinTv(); }, 650); }

/* ---------- l'écran */
function vinEnCours(P) {
  const avant = P.find(x => x.id === TV.vin);
  /* Le vin qu'on vient de finir reste affiché quelques secondes */
  if (avant && !avant.reste) { if (TV.restait) { TV.pose = Date.now() + POSE; setTimeout(rendreTv, POSE + 60); } if (Date.now() < (TV.pose || 0)) return avant; }
  return P.find(x => x.id === S.vin && x.reste) || P.find(x => x.reste) || null;
}
function rendreTv() {
  if (ui.view !== "tv") return;
  if (!$("#tv")) {
    Object.assign(TV, { vu: {}, faits: null, part: {}, file: [], k: 0, vin: null, restait: 0, joue: null }); clearTimeout(TV.minuteur);
    $("#app").innerHTML = `<div class="sc-fond"><div class="sc tv" id="tv"><header class="tv-tete"><img src="img/logo.png" alt="Cherrier Frères — Sancerre, Menetou-Salon"><strong id="tv-jour"></strong><span id="tvclock">${heureTv()}</span></header><aside id="tv-g"></aside><main id="tv-d"></main><section class="tv-bas"><div id="tv-att"></div><div id="tv-msg"></div></section><div id="tv-plein"></div></div></div>`;
  }
  const serie = maSerie(), P = passages(serie), p = vinEnCours(P), att = enAttente(), msgs = S.msgs.filter(m => !m.vu).sort((a, b) => b.t - a.t);
  $("#tv-jour").textContent = "Étiquetage, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  /* messages : ceux d'avant l'ouverture vont droit en bas, sauf s'ils ont moins d'une minute */
  const premier = !TV.connus; if (premier) TV.connus = new Set(); const neufsMsg = msgs.filter(m => !TV.connus.has(m.id)); neufsMsg.forEach(m => TV.connus.add(m.id));
  TV.file.push(...neufsMsg.filter(m => !premier || Date.now() - m.t < 60000).map(m => m.id).reverse());
  const bas = $("#tv-msg"); bas.hidden = !msgs.length; if (poser(bas, () => msgs.length ? messagesTv(msgs) : "")) { TV.k = 0; tournerTv(); }
  const connues = TV.att, ici = new Set(att.map(o => o.id)); poser($("#tv-att"), () => attenteTv(att)); if (connues) document.querySelectorAll("#tv-att li[data-o]").forEach(x => { if (!connues.has(x.dataset.o)) x.classList.add("arrive"); }); TV.att = ici;
  /* ce qui vient d'être coché */
  const faits = new Set(serie.flatMap(o => o.lignes.map((l, i) => ligneFinie(l) ? o.id + "|" + i : "")).filter(Boolean)), neufs = new Set(TV.faits ? [...faits].filter(k => !TV.faits.has(k)) : []); TV.faits = faits;
  poser($("#tv-g"), n => P.length ? gaucheTv(P, p, impTv(serie), n) : `<section><header><h2>Les vins</h2></header><p class="tv-rien">Aucune série en cours.</p></section>`);
  const d = $("#tv-d"), change = TV.vin !== (p ? p.id : null) && TV.vin !== undefined, avant = p ? TV.part[p.id] : 0;
  const bouge = poser(d, n => p ? vinTv(p, neufs, n) : serie.length ? finTv(serie, n) : videTv(att));
  if (change) { d.classList.remove("entre"); void d.offsetWidth; d.classList.add("entre"); }
  else if (bouge && p) { const b = d.querySelector(".tv-b i"), w = b.style.width; if (avant !== undefined && avant !== w) { b.style.transition = "none"; b.style.width = avant; void b.offsetWidth; b.style.transition = ""; b.style.width = w; } }
  TV.vin = p ? p.id : null; TV.restait = p ? p.reste : 0; if (p) TV.part[p.id] = Math.round((p.n - p.reste) / p.n * 100) + "%";
  if (TV.joue && !msgs.some(m => m.id === TV.joue)) rangerTv(); else pleinTv();
}
setInterval(() => { if (ui.view === "tv" && $("#tv-msg .tv-pts")) { TV.k++; tournerTv(); } }, TOUR);
/* La police arrive parfois après le premier dessin : on remesure alors ce qui tient à l'écran */
if (document.fonts) document.fonts.ready.then(() => { TV.vu = {}; if ($("#tv")) rendreTv(); });
