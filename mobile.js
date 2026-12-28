/* Téléphone : onglets flottants en bas, panneaux glissants, tableaux en fiches. Commun aux quatre logiciels. */
"use strict";
(() => {
  const APP = document.querySelector("#suite nav [aria-current]") ? [...document.querySelector("#suite nav [aria-current]").classList].find(c => c.startsWith("s-")).slice(2) : "";
  const mq = matchMedia("(max-width: 760px)"), esc = Domaine.esc, corps = document.body;
  const ONGLETS = { vigne: { accueil: "Accueil", saisie: "Ajouter", travaux: "Travaux", carte: "Carte" }, atelier: { garage: "Garage", entretien: "Intervention", pieces: "Pièces" }, cave: { cuverie: "Cuverie", chai: "Chai", saisie: "Saisir", mises: "Mises" }, commandes: { cmd: "Liste", mails: "Mails", stock: "Stock", habs: "Habillages" } }[APP] || {};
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
  /* Fermeture d'un panneau : il repart par où il est venu, plus vite qu'à l'ouverture */
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  function sortir(el, suite) {
    if (!el || !mq.matches || calme.matches || !el.animate) return suite(); let fait = false; const fin = () => { if (fait) return; fait = true; suite(); el.getAnimations().forEach(a => a.cancel()); };
    const t = getComputedStyle(el).transform; el.animate([{ transform: t === "none" ? "translateY(0)" : t }, { transform: "translateY(100%)" }], { duration: 200, easing: "cubic-bezier(.32, .72, 0, 1)", fill: "forwards" }).onfinish = fin; setTimeout(fin, 280);
  }
  window.sortirPanneau = sortir;
  /* Panneau de menu */
  let feuille = null;
  function fermerFeuille() { const v = feuille; feuille = null; if (!v) return; v.style.pointerEvents = "none"; if (mq.matches && !calme.matches && v.animate) v.animate([{ background: "rgb(0 0 0 / .4)" }, { background: "rgb(0 0 0 / 0)" }], { duration: 200, fill: "forwards" }); sortir(v.firstChild, () => v.remove()); }
  function ouvrirFeuille(titre, lignes, extra) {
    fermerFeuille(); feuille = document.createElement("div"); feuille.className = "m-voile"; feuille.innerHTML = `<div class="m-feuille" role="dialog" aria-label="${esc(titre)}"><div class="m-grab" aria-hidden="true"></div><h2>${esc(titre)}</h2><div class="m-extra"></div><div class="m-liste"></div></div>`;
    const l = feuille.querySelector(".m-liste"); lignes.forEach(x => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${x.ico || ""}<span>${esc(x.nom)}</span>${x.badge ? `<span class="m-badge${x.urg ? " u" : ""}">${esc(x.badge)}</span>` : ""}`; if (x.actif) b.setAttribute("aria-current", "page"); b.addEventListener("click", () => { fermerFeuille(); x.faire(); }); l.appendChild(b); });
    if (extra) feuille.querySelector(".m-extra").appendChild(extra); feuille.addEventListener("click", e => { if (e.target === feuille) fermerFeuille(); }); corps.appendChild(feuille); glisser(feuille.querySelector(".m-grab"), feuille.firstChild, fermerFeuille); const b = l.querySelector("button"); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") { fermerFeuille(); fermerBulles(); fermerMenu(); } });

  /* Haut de l'écran : le nom du logiciel ouvre le choix des logiciels */
  if (APP) {
    const b = document.createElement("button"); b.type = "button"; b.className = "m-app"; b.innerHTML = `${esc(Domaine.APPS[APP].nom)} <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`; b.setAttribute("aria-label", "Changer de logiciel");
    b.addEventListener("click", () => ouvrirFeuille("Logiciels", [{ nom: "Accueil du domaine", faire: () => { location.href = "./"; } }, ...[...document.querySelectorAll("#suite nav a")].map(a => ({ nom: a.textContent, actif: a.hasAttribute("aria-current"), faire: () => { location.href = a.href; } })), { nom: "À propos de la préversion", faire: () => Domaine.preversion() }], Object.assign(document.createElement("div"), { className: "m-mode", innerHTML: `<span>Affichage</span>${Mode.boutons()}` }))); document.getElementById("suite").prepend(b);
  }
  /* Onglets du bas. Les boutons sont créés une seule fois : ensuite on ne change que leur état, sinon la barre saccade. */
  const barre = document.createElement("nav"); barre.className = "m-tab"; barre.setAttribute("aria-label", "Rubriques"); barre.innerHTML = `<span class="m-lentille sans" aria-hidden="true"></span><div class="m-boutons"></div>`; corps.appendChild(barre); const boutons = barre.lastChild, lentille = barre.firstChild; let structure = "", etat = "";
  const nomDe = a => [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
  const PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  function onglets() {
    const L = liens().map(a => { const bg = a.querySelector(".cf-badge"); return { k: cle(a), a, badge: bg ? bg.textContent : "", urg: !!bg && bg.classList.contains("urgent"), actif: a.hasAttribute("aria-current") }; });
    const prin = Object.keys(ONGLETS).map(k => L.find(x => x.k === k)).filter(Boolean), reste = L.filter(x => !ONGLETS[x.k]); if (barre.hidden !== !L.length) barre.hidden = !L.length;
    const T = prin.map(x => ({ k: x.k, actif: x.actif, badge: x.badge, urg: x.urg })); if (reste.length) T.push({ k: "+", actif: reste.some(x => x.actif), badge: String(reste.reduce((a, x) => a + (x.badge ? +x.badge || 1 : 0), 0) || ""), urg: reste.some(x => x.urg) });
    const e = JSON.stringify(T); if (e === etat) return; etat = e; if (bul && T.map(x => x.k).join() !== structure) fermerBulles(); const st = T.map(x => x.k).join();
    if (st !== structure) { structure = st; mesures = null; boutons.innerHTML = T.map(x => { const svg = x.k === "+" ? PLUS : ((L.find(y => y.k === x.k).a.querySelector("svg") || {}).outerHTML || ""); return `<button type="button" data-k="${x.k}">${svg}<span>${x.k === "+" ? "Plus" : esc(ONGLETS[x.k])}</span><i class="m-badge" hidden></i></button>`; }).join(""); }
    T.forEach((x, i) => { const b = boutons.children[i], bg = b.lastChild; if (x.actif !== b.hasAttribute("aria-current")) { if (x.actif) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); } if (bg.textContent !== x.badge) bg.textContent = x.badge; if (bg.hidden !== !x.badge) bg.hidden = !x.badge; bg.classList.toggle("u", x.urg); });
    placer();
  }
  const autres = () => bulles("+", liens().filter(a => !ONGLETS[cle(a)]).map(a => ({ nom: nomDe(a), ico: a.querySelector("svg") ? a.querySelector("svg").outerHTML : "", badge: (a.querySelector(".cf-badge") || {}).textContent, urg: !!a.querySelector(".cf-badge.urgent"), actif: a.hasAttribute("aria-current"), faire: () => go(cle(a)) })));
  /* Bulles qui montent du bouton touché, celle du bas d'abord. La page reste visible et peut défiler. */
  const CROIX = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; let bul = null;
  function fermerBulles() {
    const o = bul; if (!o) return; bul = null; o.el.classList.remove("on"); o.el.inert = true; setTimeout(() => o.el.remove(), 170); if (o.b.isConnected) { o.b.classList.remove("ferme"); o.b.setAttribute("aria-expanded", "false"); o.b.querySelector("svg").outerHTML = o.svg; o.b.querySelector("span").textContent = o.lib; }
  }
  function bulles(k, L) {
    if (bul) { const meme = bul.k === k; fermerBulles(); if (meme) return; } const b = [...boutons.children].find(x => x.dataset.k === k); if (!b || !L.length) return;
    const el = document.createElement("div"); el.className = "m-bulles" + (k === "+" ? "" : " centre"); el.setAttribute("role", "menu"); el.innerHTML = L.map((x, i) => `<button type="button" role="menuitem" style="--r:${L.length - 1 - i}" ${x.actif ? 'aria-current="page"' : ""}>${x.ico || ""}<span>${esc(x.nom)}</span>${x.badge ? `<i class="m-badge${x.urg ? " u" : ""}">${esc(x.badge)}</i>` : ""}</button>`).join("");
    if (k !== "+") { const r = b.getBoundingClientRect(), l = 232; el.style.width = l + "px"; el.style.left = Math.max(8, Math.min(innerWidth - l - 8, r.left + r.width / 2 - l / 2)) + "px"; }
    [...el.children].forEach((x, i) => x.addEventListener("click", () => { fermerBulles(); L[i].faire(); })); corps.appendChild(el);
    bul = { k, el, b, svg: b.querySelector("svg").outerHTML, lib: b.querySelector("span").textContent }; b.classList.add("ferme"); b.setAttribute("aria-expanded", "true"); b.querySelector("svg").outerHTML = CROIX; b.querySelector("span").textContent = "Fermer"; el.getBoundingClientRect(); el.classList.add("on");
  }
  document.addEventListener("click", e => { if (!bul || bul.el.contains(e.target) || barre.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); fermerBulles(); }, true);
  addEventListener("hashchange", () => { fermerBulles(); fermerMenu(); });
  /* Choisir avant de remplir : bulles sur téléphone, liste sous le bouton sur ordinateur */
  const choix = () => (window.CHOIX ? window.CHOIX() : []).map(x => ({ nom: x.nom, ico: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${x.d}"/></svg>`, faire: () => { corps.classList.remove("m-det"); location.hash = x.href; window.scrollTo(0, 0); } }));
  let menu = null; function fermerMenu() { if (!menu) return; const m = menu; menu = null; m.b.setAttribute("aria-expanded", "false"); m.el.remove(); }
  function ouvrirMenu(b, L) {
    if (menu) { const meme = menu.b === b; fermerMenu(); if (meme) return; } const el = document.createElement("div"); el.className = "s-menu"; el.setAttribute("role", "menu"); el.innerHTML = L.map(x => `<button type="button" role="menuitem">${x.ico}${esc(x.nom)}</button>`).join(""); corps.appendChild(el); const r = b.getBoundingClientRect(); el.style.top = Math.max(8, Math.min(innerHeight - el.offsetHeight - 8, r.bottom + 6)) + "px"; el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.left > innerWidth / 2 ? r.right - el.offsetWidth : r.left)) + "px"; el.style.transformOrigin = r.left > innerWidth / 2 ? "100% 0" : "0 0";
    [...el.children].forEach((x, i) => x.addEventListener("click", () => { fermerMenu(); L[i].faire(); })); el.addEventListener("keydown", e => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); const l = [...el.children]; l[(l.indexOf(document.activeElement) + n + l.length) % l.length].focus(); }); b.setAttribute("aria-expanded", "true"); menu = { b, el }; el.firstChild.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    if (menu && !menu.el.contains(e.target) && !menu.b.contains(e.target)) fermerMenu(); const a = e.target.closest && e.target.closest('a[href="#/saisie"]'); if (!a || !window.CHOIX || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation(); if (mq.matches) bulles("saisie", choix()); else ouvrirMenu(a, choix());
  }, true);
  addEventListener("scroll", () => fermerMenu(), { passive: true });
  function agir(k) { if (k === "+") { tic(); autres(); return; } if (k === "saisie" && window.CHOIX) { tic(); bulles(k, choix()); return; } fermerBulles(); go(k); }
  /* La bulle part tout de suite ; la page, plus lourde, se dessine juste après */
  let attente = 0;
  function go(k) {
    tic(); if (window.closeModal && document.querySelector("#modal.on")) window.closeModal(); const b = [...boutons.children].find(x => x.dataset.k === k) || boutons.querySelector('[data-k="+"]');
    if (b) { [...boutons.children].forEach(x => { if (x === b) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); }); etat = ""; placer(); }
    const n = ++attente; requestAnimationFrame(() => setTimeout(() => { if (n !== attente) return; const a = liens().find(x => cle(x) === k); if (a) { corps.classList.remove("m-det"); a.click(); window.scrollTo(0, 0); } }, 0));
  }
  /* La bulle de verre : une seule propriété animée (transform), sur des positions mesurées une fois */
  let mesures = null, cibleX = null, anim = null, glisseA = 0; 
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
  barre.addEventListener("click", ev => { if (glisseA) { glisseA = 0; return; } const b = ev.target.closest("button"); if (b) agir(b.dataset.k); });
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
  const fin = ok => e => { const o = doigt; if (!o || e.pointerId !== o.id) return; if (!o.bouge) { doigt = null; return; } cancelAnimationFrame(o.r); const b = o.vise; viser(null); doigt = null; barre.classList.remove("glisse"); cibleX = -1; glisseA = 1; setTimeout(() => { glisseA = 0; }, 60); if (ok && b && (b.dataset.k === "+" || (b.dataset.k === "saisie" && window.CHOIX))) { placer(); agir(b.dataset.k); } else if (ok && b && !b.hasAttribute("aria-current")) agir(b.dataset.k); else placer(); };
  barre.addEventListener("pointerup", fin(true)); barre.addEventListener("pointercancel", fin(false)); barre.addEventListener("lostpointercapture", e => { if (e.target === barre) fin(false)(e); });
  /* Tableaux : nom à gauche, statut à droite, puis les détails. Une étiquette ne reste que si la valeur seule ne se comprend pas. */
  const GARDER = /^(Réf|N°|AMM|Réentrée|Cuivre$|Dose|IFT|Biocontrôle|7 ans|Pour|Étiquette|Contre|Stock|Réserv|Disponible|Libre|Demandé|En stock|Derni|Commande$|Remplissage|Densité|T°|Remontage|Mode|Vitesse|Poids|Code|Heures|Km$|Coût|Volume (pris|reçu)|Capacité|Dans)/, CACHER = /^(Reçue|N°|Cible|CMR)$/;
  function etiqueter() {
    document.querySelectorAll("table.cf-tableau, table.tp").forEach(t => {
      const th = [...t.querySelectorAll("thead tr:last-child th")].map(x => x.textContent.trim()); if (!th.length) return; const fiche = t.classList.contains("cf-tableau");
      t.querySelectorAll("tbody tr").forEach(r => { let i = 0; const C = [...r.children]; const nom = C.find(c => c.classList.contains("cf-principal")) || C[0];
        C.forEach(c => { const l = th[i] || ""; i += c.colSpan || 1; if (c.tagName !== "TD") return; if (l && c.dataset.l !== l) c.dataset.l = l; if (!fiche || c === nom) { if (fiche) c.classList.add("m-nom"); return; }
          const x = c.textContent.replace(/\s+/g, " ").trim(), st = c.querySelector(":scope > .cf-statut"), champ = !!c.querySelector("input, select, button, a.cf-btn, .barre-cu, .remp, ul");
          c.classList.toggle("m-champ", champ); c.classList.toggle("m-statut", !champ && !!st && st.textContent.trim() === x); c.classList.toggle("m-rien", !champ && ((!x && !c.querySelector("img")) || x === "—" || CACHER.test(l)));
          let av = "", ap = ""; if (l && !c.classList.contains("m-statut") && !/^(Année|Millésime)$/.test(l)) { const bas = l === "En cours" ? "commandes en cours" : l === "Réserve habituels" ? "réserve" : /^[A-ZÉ][a-zé]/.test(l) ? l.charAt(0).toLowerCase() + l.slice(1) : l; if (GARDER.test(l) || (champ && !c.querySelector(".remp"))) av = bas + " "; else if (/^[\d\s\u202f\u00a0.,]+$/.test(x)) ap = " " + (parseFloat(x.replace(/\s/g, "").replace(",", ".")) < 2 ? bas.replace(/(^commande|^rang|^pied|^parcelle|^carton|^travau|^bouteille|^jour|repéré|traité|^palette|^ligne|^traitement)[sx]\b/g, (_, w) => w === "travau" ? "travail" : w) : bas); }
          if ((c.dataset.av || "") !== av) c.dataset.av = av; if ((c.dataset.ap || "") !== ap) c.dataset.ap = ap; }); });
    });
  }
  /* Haut de page : la société dans la ligne du titre, un bouton principal, les filtres et le reste rangés */
  let filtresDe = ""; const ICO = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${p}"/></svg>`;
  function tete() {
    const b = document.querySelector("#app .cf-barre"); if (!b) return; const nav = document.querySelector("#app .cf-nav"), soc = document.querySelector("#app label.societe"); const page = APP + location.hash.split("?")[0] + (APP === "commandes" ? "" : "");
    if (!mq.matches) { if (soc && nav && !nav.contains(soc)) { soc.classList.remove("m-soc"); (nav.querySelector(".cf-app") || nav.firstElementChild).after(soc); } return; }
    if (soc && nav && nav.contains(soc)) { const sel = soc.querySelector("select"), n = document.createElement("span"); n.className = "m-soc-n"; n.innerHTML = `${esc((sel.selectedOptions[0] || {}).textContent.split(",")[0])}${ICO("m7 10 5 5 5-5")}`; soc.classList.add("m-soc"); soc.prepend(n); b.firstElementChild.after(soc); }
    const F = document.querySelector("#app div.filtres"); let ac = b.querySelector(".cf-actions"); const utile = F && F.querySelector("select, input"); if (filtresDe && filtresDe !== page) filtresDe = ""; corps.classList.toggle("m-filtres", !!filtresDe);
    if (!ac && utile) { ac = document.createElement("div"); ac.className = "cf-actions"; b.appendChild(ac); } if (!ac || ac.dataset.m) return; ac.dataset.m = "1";
    const B = [...ac.children].filter(x => x.matches("a, button")), prin = B.find(x => x.matches(".cf-btn-principal, .btn.p")) || (B.length > 1 ? B[B.length - 1] : null), autres2 = B.filter(x => x !== prin);
    if (utile) { const n = [...F.querySelectorAll("select")].filter(x => x.options[0] && x.options[0].value === "" && x.value !== "").length; const f = document.createElement("button"); f.type = "button"; f.className = "cf-btn m-outil"; f.innerHTML = `${ICO("M4 7h16M7 12h10M10 17h4")}<span>Filtrer</span>${n ? `<i class="m-badge">${n}</i>` : ""}`; f.setAttribute("aria-expanded", !!filtresDe); f.addEventListener("click", () => { filtresDe = filtresDe ? "" : page; corps.classList.toggle("m-filtres", !!filtresDe); f.setAttribute("aria-expanded", !!filtresDe); }); ac.appendChild(f); }
    if (autres2.length > (prin ? 0 : 1)) { autres2.forEach(x => x.classList.add("m-range")); const p = document.createElement("button"); p.type = "button"; p.className = "cf-btn m-outil m-points"; p.setAttribute("aria-label", "Autres actions"); p.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`; p.addEventListener("click", () => ouvrirFeuille("Autres actions", autres2.map(x => ({ nom: x.textContent.trim(), faire: () => x.click() })))); ac.appendChild(p); }
    if (!ac.querySelector(":scope > :not(.m-range)")) ac.remove();
  }
  /* Panneau de détail */
  let ouvert = "", defile = 0;
  function detail() {
    const d = document.querySelector(".cf-detail"); const f = d && d.querySelector(".fermer"); const cmd = APP === "commandes"; const oui = !!d && (cmd ? corps.classList.contains("m-det") : !!f);
    corps.classList.toggle("m-panneau", oui && mq.matches); if (!oui || !mq.matches) { ouvert = ""; return; }
    const titre = (d.querySelector("h2") || {}).textContent || "x"; const quitter = () => { if (cmd) { corps.classList.remove("m-det"); detail(); } else { const x = document.querySelector(".cf-detail .fermer"); if (x) { x._net = true; x.click(); } } }, fermer = () => sortir(document.querySelector(".cf-detail"), quitter);
    if (!d.querySelector(".m-grab")) { const g = document.createElement("div"); g.className = "m-grab"; d.prepend(g); glisser(g, d, () => { d.style.transform = ""; quitter(); }); if (cmd) { const b = document.createElement("button"); b.type = "button"; b.className = "m-fermer"; b.textContent = "Fermer"; b.addEventListener("click", fermer); d.prepend(b); } d.addEventListener("scroll", () => { defile = d.scrollTop; }, { passive: true }); }
    if (!ouvert) { d.classList.add("m-entre"); defile = 0; } else if (ouvert === titre) d.scrollTop = defile; ouvert = titre; d._fermer = fermer;
  }
  corps.addEventListener("click", e => { if (e.target === corps.querySelector(".m-fond")) { const d = document.querySelector(".cf-detail"); if (d && d._fermer) d._fermer(); } });
  document.addEventListener("click", e => { const x = e.target.closest && e.target.closest(".cf-detail .fermer"); if (!x || !mq.matches || x._net || calme.matches) return; e.preventDefault(); e.stopPropagation(); sortir(x.closest(".cf-detail"), () => { x._net = true; x.click(); }); }, true);
  const fond = document.createElement("div"); fond.className = "m-fond"; corps.appendChild(fond);
  if (APP === "commandes") document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b || !mq.matches) return; const a = b.dataset.act;
    if (["order", "mail", "hab", "imp", "impcreer", "par", "goorder", "mkorder"].includes(a)) { corps.classList.add("m-det"); setTimeout(passer, 0); }
    if (["torder", "tserie", "serie"].includes(a)) { corps.classList.add("m-prep"); window.scrollTo(0, 0); } if (["selvide", "tready"].includes(a)) corps.classList.remove("m-prep");
    if (["filtre", "pctab", "parl"].includes(a)) { corps.classList.remove("m-det"); setTimeout(passer, 0); }
  });
  /* Tablette vue sur téléphone : la liste, puis le détail, avec un retour */
  function preparation() {
    const t = document.querySelector(".tdet"); if (!t) { corps.classList.remove("m-prep"); return; } if (!t.querySelector(".m-retour")) { const b = document.createElement("button"); b.type = "button"; b.className = "m-retour"; b.textContent = "‹ Retour à la liste"; b.addEventListener("click", () => { corps.classList.remove("m-prep"); window.scrollTo(0, 0); }); t.prepend(b); }
    const n = document.querySelectorAll("[data-sel]:checked").length, l = document.querySelector(".tliste"); if (n && l && !l.querySelector(".m-choix")) { const b = document.createElement("button"); b.type = "button"; b.className = "m-choix"; b.textContent = `Voir les bouteilles à sortir (${n} commande${n > 1 ? "s" : ""})`; b.addEventListener("click", () => { corps.classList.add("m-prep"); window.scrollTo(0, 0); }); l.appendChild(b); }
  }
  /* Bandeaux d'onglets : ils gardent leur place d'un écran à l'autre, puis glissent pour centrer l'onglet choisi */
  const BANDES = {};
  function bandes() {
    if (!mq.matches) return; document.querySelectorAll("#app .cf-onglets").forEach(n => {
      if (n.dataset.m) return; n.dataset.m = "1"; const a = n.querySelector('[aria-current="page"]'), k = APP + (n.getAttribute("aria-label") || "") + n.children.length, v = BANDES[k], max = n.scrollWidth - n.clientWidth; if (max <= 0) return;
      const nom = a ? a.firstChild.textContent : "", but = a ? Math.max(0, Math.min(max, a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2)) : 0, o = BANDES[k] = { nom, x: v ? v.x : but, fin: v && v.nom === nom ? v.fin : 0 };
      n.scrollLeft = o.x; if (v && (v.nom !== nom || performance.now() < v.fin)) { o.fin = performance.now() + 500; n.scrollTo({ left: but, behavior: calme.matches ? "auto" : "smooth" }); }
      n.addEventListener("scroll", () => { if (n.isConnected) o.x = n.scrollLeft; }, { passive: true });
    });
  }
  const champ = e => e.matches && e.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea");
  /* On attend un instant : sinon la barre remonte sous le doigt et l'appui sur « Enregistrer » est perdu */
  let sortie = 0; const finClavier = () => { if (!sortie) sortie = setTimeout(() => { sortie = 0; if (!champ(document.activeElement || corps)) corps.classList.remove("m-clavier"); }, 300); };
  function passer() { if (corps.classList.contains("m-clavier") && !champ(document.activeElement || corps)) finClavier(); onglets(); bandes(); tete(); etiqueter(); detail(); preparation(); corps.classList.toggle("m-saisie", !!document.querySelector(".recap")); if (!mesures) { cibleX = null; placer(); } }
  let prevu = false; const cible = document.getElementById("app"); if (cible) new MutationObserver(() => { if (prevu) return; prevu = true; queueMicrotask(() => { prevu = false; passer(); }); }).observe(cible, { childList: true, subtree: true });
  mq.addEventListener("change", passer); passer();
  /* Clavier ouvert : on libère la place */
  /* Petit délai en sortant : sinon les boutons du bas bougent sous le doigt pendant l'appui */
  document.addEventListener("focusin", e => { if (champ(e.target)) { clearTimeout(sortie); sortie = 0; corps.classList.add("m-clavier"); } }); document.addEventListener("focusout", () => { finClavier(); });
})();
