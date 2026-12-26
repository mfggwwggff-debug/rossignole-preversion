/* Téléphone : onglets flottants en bas, panneaux glissants, tableaux en fiches. Commun aux quatre logiciels. */
"use strict";
(() => {
  const APP = document.querySelector("#suite nav [aria-current]") ? [...document.querySelector("#suite nav [aria-current]").classList].find(c => c.startsWith("s-")).slice(2) : "";
  const mq = matchMedia("(max-width: 760px)"), esc = Domaine.esc, corps = document.body;
  const ONGLETS = { vigne: { accueil: "Accueil", saisie: "Ajouter", travaux: "Travaux", carte: "Carte" }, atelier: { garage: "Garage", entretien: "Intervention", pieces: "Pièces", outils: "Outils" }, cave: { cuverie: "Cuverie", saisie: "Saisir", vendanges: "Vendanges", mises: "Mises" }, commandes: { cmd: "Commandes", mails: "Mails", stock: "Stock", habs: "Habillages" } }[APP] || {};
  const cle = a => a.dataset.v || (a.getAttribute("href") || "").replace(/^#\/?/, "").split("?")[0];
  const liens = () => [...document.querySelectorAll(".cf-nav a")];
  document.addEventListener("touchstart", () => {}, { passive: true }); // sans écouteur, Safari n'applique pas :active
  const tic = () => { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* sans effet */ } };

  /* Glisser une poignée vers le bas ferme le panneau */
  function glisser(poignee, panneau, fermer) {
    let y0 = null, t0 = 0, dy = 0;
    poignee.addEventListener("pointerdown", e => { y0 = e.clientY; t0 = performance.now(); dy = 0; panneau.style.transition = "none"; panneau.style.animation = "none"; try { poignee.setPointerCapture(e.pointerId); } catch (x) { /* souris */ } });
    poignee.addEventListener("pointermove", e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panneau.style.transform = `translateY(${dy}px)`; });
    const fin = () => { if (y0 === null) return; const v = dy / Math.max(1, performance.now() - t0); y0 = null; panneau.style.transition = "transform .22s ease"; if (dy > 110 || (v > .6 && dy > 30)) { panneau.style.transform = "translateY(100%)"; setTimeout(fermer, 190); } else panneau.style.transform = ""; };
    poignee.addEventListener("pointerup", fin); poignee.addEventListener("pointercancel", fin);
  }
  /* Panneau de menu */
  let feuille = null;
  function fermerFeuille() { if (feuille) { feuille.remove(); feuille = null; } }
  function ouvrirFeuille(titre, lignes, extra) {
    fermerFeuille(); feuille = document.createElement("div"); feuille.className = "m-voile"; feuille.innerHTML = `<div class="m-feuille" role="dialog" aria-label="${esc(titre)}"><div class="m-grab" aria-hidden="true"></div><h2>${esc(titre)}</h2><div class="m-extra"></div><div class="m-liste"></div></div>`;
    const l = feuille.querySelector(".m-liste"); lignes.forEach(x => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${x.ico || ""}<span>${esc(x.nom)}</span>${x.badge ? `<span class="m-badge">${esc(x.badge)}</span>` : ""}`; if (x.actif) b.setAttribute("aria-current", "page"); b.addEventListener("click", () => { fermerFeuille(); x.faire(); }); l.appendChild(b); });
    if (extra) feuille.querySelector(".m-extra").appendChild(extra); feuille.addEventListener("click", e => { if (e.target === feuille) fermerFeuille(); }); corps.appendChild(feuille); glisser(feuille.querySelector(".m-grab"), feuille.firstChild, fermerFeuille); const b = l.querySelector("button"); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") fermerFeuille(); });

  /* Haut de l'écran : le nom du logiciel ouvre le choix des logiciels */
  if (APP) {
    const b = document.createElement("button"); b.type = "button"; b.className = "m-app"; b.innerHTML = `${esc(Domaine.APPS[APP].nom)} <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`; b.setAttribute("aria-label", "Changer de logiciel");
    b.addEventListener("click", () => ouvrirFeuille("Logiciels", [{ nom: "Accueil du domaine", faire: () => { location.href = "./"; } }, ...[...document.querySelectorAll("#suite nav a")].map(a => ({ nom: a.textContent, actif: a.hasAttribute("aria-current"), faire: () => { location.href = a.href; } })), { nom: "Remettre à zéro", faire: () => document.querySelector("#suite .s-zero").click() }])); document.getElementById("suite").prepend(b);
  }
  /* Onglets du bas. Les boutons sont créés une seule fois : ensuite on ne change que leur état, sinon la barre saccade. */
  const barre = document.createElement("nav"); barre.className = "m-tab"; barre.setAttribute("aria-label", "Rubriques"); barre.innerHTML = `<span class="m-lentille sans" aria-hidden="true"></span><div class="m-boutons"></div>`; corps.appendChild(barre); const boutons = barre.lastChild, lentille = barre.firstChild; let structure = "", etat = "";
  const nomDe = a => [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
  const PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  function onglets() {
    const L = liens().map(a => { const bg = a.querySelector(".cf-badge"); return { k: cle(a), a, badge: bg ? bg.textContent : "", actif: a.hasAttribute("aria-current") }; });
    const prin = Object.keys(ONGLETS).map(k => L.find(x => x.k === k)).filter(Boolean), reste = L.filter(x => !ONGLETS[x.k]); if (barre.hidden !== !L.length) barre.hidden = !L.length;
    const T = prin.map(x => ({ k: x.k, actif: x.actif, badge: x.badge })); if (reste.length) T.push({ k: "+", actif: reste.some(x => x.actif), badge: reste.some(x => x.badge && x.badge !== "!") ? "•" : "" });
    const e = JSON.stringify(T); if (e === etat) return; etat = e; const st = T.map(x => x.k).join();
    if (st !== structure) { structure = st; mesures = null; boutons.innerHTML = T.map(x => { const svg = x.k === "+" ? PLUS : ((L.find(y => y.k === x.k).a.querySelector("svg") || {}).outerHTML || ""); return `<button type="button" data-k="${x.k}">${svg}<span>${x.k === "+" ? "Plus" : esc(ONGLETS[x.k])}</span><i class="m-badge" hidden></i></button>`; }).join(""); }
    T.forEach((x, i) => { const b = boutons.children[i], bg = b.lastChild; if (x.actif !== b.hasAttribute("aria-current")) { if (x.actif) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); } if (bg.textContent !== x.badge) bg.textContent = x.badge; if (bg.hidden !== !x.badge) bg.hidden = !x.badge; });
    placer();
  }
  function autres() { ouvrirFeuille("Autres rubriques", liens().filter(a => !ONGLETS[cle(a)]).map(a => ({ nom: nomDe(a), ico: a.querySelector("svg") ? a.querySelector("svg").outerHTML : "", badge: (a.querySelector(".cf-badge") || {}).textContent, actif: a.hasAttribute("aria-current"), faire: () => go(cle(a)) }))); }
  /* La bulle part tout de suite ; la page, plus lourde, se dessine juste après */
  let attente = 0;
  function go(k) {
    tic(); const b = [...boutons.children].find(x => x.dataset.k === k) || boutons.querySelector('[data-k="+"]');
    if (b) { [...boutons.children].forEach(x => { if (x === b) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }); etat = ""; placer(); }
    const n = ++attente; requestAnimationFrame(() => setTimeout(() => { if (n !== attente) return; const a = liens().find(x => cle(x) === k); if (a) { corps.classList.remove("m-det"); a.click(); window.scrollTo(0, 0); } }, 0));
  }
  /* La bulle de verre : une seule propriété animée (transform), sur des positions mesurées une fois */
  let mesures = null, cibleX = null, anim = null, glisseA = 0; const calme = matchMedia("(prefers-reduced-motion: reduce)");
  function mesurer() { if (mesures) return mesures; const l = [...boutons.children]; if (!l.length || !barre.offsetWidth) return null; const w = l[0].offsetWidth; lentille.style.width = w + "px"; return mesures = { w, larg: barre.offsetWidth, x: l.map(b => b.offsetLeft) }; }
  const tr = (x, sx, sy) => `translate3d(${x.toFixed(2)}px,0,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
  const ici = () => { const m = new DOMMatrixReadOnly(getComputedStyle(lentille).transform); return { x: m.m41, sx: m.m11 || 1, sy: m.m22 || 1 }; };
  function placer() {
    if (doigt && doigt.bouge) return; const i = [...boutons.children].findIndex(b => b.hasAttribute("aria-current")), m = i < 0 ? null : mesurer(); lentille.classList.toggle("sans", i < 0); if (!m) return;
    const x = m.x[i]; if (x === cibleX) return; const premier = cibleX === null; cibleX = x; const d = ici(); if (anim) { anim.cancel(); anim = null; } lentille.style.transform = tr(x, 1, 1); if (premier || calme.matches) return;
    /* Ressort calculé d'avance : la bulle s'étire en partant et se repose sans à-coup, même si la page travaille */
    const dx = x - d.x, etire = Math.min(.2, Math.abs(dx) / 900), K = []; for (let n = 0; n <= 24; n++) { const t = n / 24, r = Math.exp(-6.2 * t) * Math.cos(5.2 * t), v = Math.sin(Math.PI * Math.min(1, t * 1.9)), q = Math.exp(-7 * t); K.push({ transform: tr(x - dx * (n === 24 ? 0 : r), 1 + (d.sx - 1) * q + etire * v, 1 + (d.sy - 1) * q - etire * .45 * v) }); }
    anim = lentille.animate(K, { duration: 460, easing: "linear" }); anim.onfinish = () => { anim = null; };
  }
  addEventListener("resize", () => { mesures = null; cibleX = null; placer(); });
  barre.addEventListener("click", ev => { if (glisseA) { glisseA = 0; return; } const b = ev.target.closest("button"); if (!b) return; if (b.dataset.k === "+") { tic(); autres(); } else go(b.dataset.k); });
  /* Glisser du doigt : la bulle suit image par image, avec un peu d'inertie, et s'étire selon la vitesse */
  let doigt = null;
  const viser = b => { if (b === doigt.vise) return; if (doigt.vise) doigt.vise.classList.remove("vise"); doigt.vise = b; if (b) { b.classList.add("vise"); tic(); } };
  function suivre(t) {
    const o = doigt; if (!o || !o.bouge) return; const m = o.m, dt = Math.min(40, t - (o.t || t - 16)); o.t = t; const min = m.x[0], max = m.x[m.x.length - 1]; let but = o.px - o.gauche - m.w / 2; if (but < min) but = min - (min - but) * .12; if (but > max) but = max + (but - max) * .12;
    const av = o.x, f = 1 - Math.exp(-dt / 38); o.x += (but - o.x) * f; const v = dt ? Math.abs(o.x - av) / dt : 0; o.e += (Math.min(.22, v * .16) - o.e) * .3; o.g += (1 - o.g) * .22; lentille.style.transform = tr(o.x, 1 + .07 * o.g + o.e, 1 + .13 * o.g - o.e * .5);
    let k = 0; m.x.forEach((x, i) => { if (Math.abs(x - but) < Math.abs(m.x[k] - but)) k = i; }); viser(boutons.children[k]); o.r = requestAnimationFrame(suivre);
  }
  barre.addEventListener("pointerdown", e => { if (doigt) return; glisseA = 0; doigt = { id: e.pointerId, x0: e.clientX, px: e.clientX, bouge: false }; });
  barre.addEventListener("pointermove", e => {
    const o = doigt; if (!o || e.pointerId !== o.id) return; o.px = e.clientX; if (o.bouge || Math.abs(e.clientX - o.x0) < 8) return; const m = mesurer(); if (!m) return;
    const d = ici(); if (anim) { anim.cancel(); anim = null; } Object.assign(o, { bouge: true, m, gauche: barre.getBoundingClientRect().left, x: lentille.classList.contains("sans") ? e.clientX - barre.getBoundingClientRect().left - m.w / 2 : d.x, e: 0, g: 0, vise: null }); lentille.style.transform = tr(o.x, d.sx, d.sy); barre.classList.add("glisse"); lentille.classList.remove("sans"); try { barre.setPointerCapture(e.pointerId); } catch (x) { /* sans effet */ } o.r = requestAnimationFrame(suivre);
  });
  const fin = ok => e => { const o = doigt; if (!o || e.pointerId !== o.id) return; if (!o.bouge) { doigt = null; return; } cancelAnimationFrame(o.r); const b = o.vise; viser(null); doigt = null; barre.classList.remove("glisse"); cibleX = -1; glisseA = 1; setTimeout(() => { glisseA = 0; }, 60); if (ok && b && b.dataset.k === "+") { placer(); autres(); } else if (ok && b && !b.hasAttribute("aria-current")) go(b.dataset.k); else placer(); };
  barre.addEventListener("pointerup", fin(true)); barre.addEventListener("pointercancel", fin(false)); barre.addEventListener("lostpointercapture", e => { if (e.target === barre) fin(false)(e); });
  /* Tableaux : chaque ligne devient une fiche, avec le titre de colonne devant la valeur */
  function etiqueter() { document.querySelectorAll("table.cf-tableau, table.tp").forEach(t => { const th = [...t.querySelectorAll("thead tr:last-child th")].map(x => x.textContent.trim()); if (!th.length) return; t.querySelectorAll("tbody tr").forEach(r => { let i = 0; [...r.children].forEach(c => { const l = th[i]; if (l && c.dataset.l !== l) c.dataset.l = l; i += c.colSpan || 1; }); }); }); }
  /* Panneau de détail */
  let ouvert = "", defile = 0;
  function detail() {
    const d = document.querySelector(".cf-detail"); const f = d && d.querySelector(".fermer"); const cmd = APP === "commandes"; const oui = !!d && (cmd ? corps.classList.contains("m-det") : !!f);
    corps.classList.toggle("m-panneau", oui && mq.matches); if (!oui || !mq.matches) { ouvert = ""; return; }
    const titre = (d.querySelector("h2") || {}).textContent || "x"; const fermer = () => { if (cmd) { corps.classList.remove("m-det"); detail(); } else { const x = document.querySelector(".cf-detail .fermer"); if (x) x.click(); } };
    if (!d.querySelector(".m-grab")) { const g = document.createElement("div"); g.className = "m-grab"; d.prepend(g); glisser(g, d, fermer); if (cmd) { const b = document.createElement("button"); b.type = "button"; b.className = "m-fermer"; b.textContent = "Fermer"; b.addEventListener("click", fermer); d.prepend(b); } d.addEventListener("scroll", () => { defile = d.scrollTop; }, { passive: true }); }
    if (!ouvert) { d.classList.add("m-entre"); defile = 0; } else if (ouvert === titre) d.scrollTop = defile; ouvert = titre; d._fermer = fermer;
  }
  corps.addEventListener("click", e => { if (e.target === corps.querySelector(".m-fond")) { const d = document.querySelector(".cf-detail"); if (d && d._fermer) d._fermer(); } });
  const fond = document.createElement("div"); fond.className = "m-fond"; corps.appendChild(fond);
  if (APP === "commandes") document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b || !mq.matches) return; const a = b.dataset.act;
    if (["order", "mail", "hab", "goorder", "mkorder"].includes(a)) { corps.classList.add("m-det"); setTimeout(passer, 0); }
    if (["torder", "tserie", "serie"].includes(a)) { corps.classList.add("m-prep"); window.scrollTo(0, 0); } if (["selvide", "tready"].includes(a)) corps.classList.remove("m-prep");
    if (["filtre", "pctab"].includes(a)) { corps.classList.remove("m-det"); setTimeout(passer, 0); }
  });
  /* Tablette vue sur téléphone : la liste, puis le détail, avec un retour */
  function preparation() {
    const t = document.querySelector(".tdet"); if (!t) { corps.classList.remove("m-prep"); return; } if (!t.querySelector(".m-retour")) { const b = document.createElement("button"); b.type = "button"; b.className = "m-retour"; b.textContent = "‹ Retour à la liste"; b.addEventListener("click", () => { corps.classList.remove("m-prep"); window.scrollTo(0, 0); }); t.prepend(b); }
    const n = document.querySelectorAll("[data-sel]:checked").length, l = document.querySelector(".tliste"); if (n && l && !l.querySelector(".m-choix")) { const b = document.createElement("button"); b.type = "button"; b.className = "m-choix"; b.textContent = `Voir les bouteilles à sortir (${n} commande${n > 1 ? "s" : ""})`; b.addEventListener("click", () => { corps.classList.add("m-prep"); window.scrollTo(0, 0); }); l.appendChild(b); }
  }
  const champ = e => e.matches && e.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea");
  function passer() { if (!champ(document.activeElement || corps)) corps.classList.remove("m-clavier"); onglets(); etiqueter(); detail(); preparation(); corps.classList.toggle("m-saisie", !!document.querySelector(".recap")); if (!mesures) { cibleX = null; placer(); } }
  let prevu = false; const cible = document.getElementById("app"); if (cible) new MutationObserver(() => { if (prevu) return; prevu = true; queueMicrotask(() => { prevu = false; passer(); }); }).observe(cible, { childList: true, subtree: true });
  mq.addEventListener("change", passer); passer();
  /* Clavier ouvert : on libère la place */
  document.addEventListener("focusin", e => { if (champ(e.target)) corps.classList.add("m-clavier"); }); document.addEventListener("focusout", () => corps.classList.remove("m-clavier"));
})();
