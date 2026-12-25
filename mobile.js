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
  /* Onglets du bas */
  const barre = document.createElement("nav"); barre.className = "m-tab"; barre.setAttribute("aria-label", "Rubriques"); barre.innerHTML = `<span class="m-lentille sans" aria-hidden="true"></span><div class="m-boutons"></div>`; corps.appendChild(barre); const boutons = barre.lastChild, lentille = barre.firstChild; let empreinte = "";
  function onglets() {
    const L = liens().map(a => { const s = a.querySelector("svg"), bg = a.querySelector(".cf-badge"); return { k: cle(a), a, svg: s ? s.outerHTML : "", badge: bg ? bg.textContent : "", actif: a.hasAttribute("aria-current"), nom: [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim() }; });
    const prin = Object.keys(ONGLETS).map(k => L.find(x => x.k === k)).filter(Boolean), reste = L.filter(x => !ONGLETS[x.k]); const e = JSON.stringify([prin.map(x => [x.k, x.actif, x.badge]), reste.map(x => [x.k, x.actif, x.badge])]); barre.hidden = !L.length; if (e === empreinte) return; empreinte = e;
    const go = k => { const a = liens().find(x => cle(x) === k); if (a) { corps.classList.remove("m-det"); a.click(); window.scrollTo(0, 0); tic(); } };
    const bt = x => `<button type="button" data-k="${x.k}" ${x.actif ? 'aria-current="page"' : ""}>${x.svg}<span>${esc(ONGLETS[x.k])}</span>${x.badge ? `<i class="m-badge">${esc(x.badge)}</i>` : ""}</button>`;
    boutons.innerHTML = prin.map(bt).join("") + (reste.length ? `<button type="button" data-k="+" ${reste.some(x => x.actif) ? 'aria-current="page"' : ""}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Plus</span>${reste.some(x => x.badge && x.badge !== "!") ? '<i class="m-badge">•</i>' : ""}</button>` : "");
    placer(); barre.onclick = ev => { if (glisseA) { glisseA = 0; return; } const b = ev.target.closest("button"); if (!b) return; if (b.dataset.k !== "+") return go(b.dataset.k); tic(); const l = liens().filter(a => !ONGLETS[cle(a)]); ouvrirFeuille("Autres rubriques", l.map(a => ({ nom: [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim(), ico: a.querySelector("svg") ? a.querySelector("svg").outerHTML : "", badge: (a.querySelector(".cf-badge") || {}).textContent, actif: a.hasAttribute("aria-current"), faire: () => go(cle(a)) }))); };
  }
  /* La bulle de verre va sous l'onglet choisi ; on peut aussi la faire glisser du doigt */
  let glisseA = 0;
  function placer() { const b = boutons.querySelector("[aria-current]"); lentille.classList.toggle("sans", !b); if (!b || !b.offsetWidth) return; lentille.style.setProperty("--l", b.offsetWidth + "px"); lentille.style.setProperty("--x", b.offsetLeft + "px"); }
  addEventListener("resize", placer);
  (() => {
    let x0 = null, bouge = false, vise = null; const sous = x => { const l = [...boutons.children]; return l.reduce((m, b) => { const r = b.getBoundingClientRect(), d = Math.abs(x - r.left - r.width / 2); return !m || d < m.d ? { b, d } : m; }, null).b; }; const marquer = b => { if (b === vise) return; if (vise) vise.classList.remove("vise"); vise = b; if (b) { b.classList.add("vise"); tic(); } };
    barre.addEventListener("pointerdown", e => { x0 = e.clientX; bouge = false; glisseA = 0; });
    barre.addEventListener("pointermove", e => { if (x0 === null || !boutons.children.length) return; if (!bouge) { if (Math.abs(e.clientX - x0) < 9) return; bouge = true; barre.classList.add("glisse"); lentille.classList.remove("sans"); try { barre.setPointerCapture(e.pointerId); } catch (x) { /* sans effet */ } } const r = barre.getBoundingClientRect(), l = lentille.offsetWidth; lentille.style.setProperty("--x", Math.max(5, Math.min(r.width - l - 5, e.clientX - r.left - l / 2)) + "px"); marquer(sous(e.clientX)); });
    const fin = ok => () => { if (x0 === null) return; x0 = null; if (!bouge) return; bouge = false; const b = vise; marquer(null); barre.classList.remove("glisse"); placer(); if (ok && b && !b.hasAttribute("aria-current")) b.click(); glisseA = 1; setTimeout(() => { glisseA = 0; }, 60); };
    barre.addEventListener("pointerup", fin(true)); barre.addEventListener("pointercancel", fin(false));
  })();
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
  function passer() { if (!champ(document.activeElement || corps)) corps.classList.remove("m-clavier"); onglets(); etiqueter(); detail(); preparation(); corps.classList.toggle("m-saisie", !!document.querySelector(".recap")); placer(); }
  let prevu = false; const cible = document.getElementById("app"); if (cible) new MutationObserver(() => { if (prevu) return; prevu = true; queueMicrotask(() => { prevu = false; passer(); }); }).observe(cible, { childList: true, subtree: true });
  mq.addEventListener("change", passer); passer();
  /* Clavier ouvert : on libère la place */
  document.addEventListener("focusin", e => { if (champ(e.target)) corps.classList.add("m-clavier"); }); document.addEventListener("focusout", () => corps.classList.remove("m-clavier"));
})();
