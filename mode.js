/* Affichage clair ou sombre. Chargé en tête de page, avant le premier dessin, pour éviter l'éclair blanc.
   Choix gardé dans l'appareil : "auto" (suit le téléphone ou l'ordinateur), "clair" ou "sombre". */
window.Mode = (() => {
  "use strict";
  const CLE = "domaine-mode", nuit = matchMedia("(prefers-color-scheme: dark)"), CHOIX = [["auto", "Automatique"], ["clair", "Clair"], ["sombre", "Sombre"]];
  const lire = () => { try { const v = localStorage.getItem(CLE); return CHOIX.some(x => x[0] === v) ? v : "auto"; } catch (e) { return memoire; } };
  let memoire = "auto";
  const appliquer = () => { const v = lire(); document.documentElement.classList.toggle("sombre", v === "sombre" || (v === "auto" && nuit.matches)); document.querySelectorAll("[data-affichage]").forEach(b => b.setAttribute("aria-pressed", b.dataset.affichage === v)); };
  const choisir = v => { memoire = v; try { localStorage.setItem(CLE, v); } catch (e) { /* stockage refusé : valable pour cette page */ } appliquer(); };
  nuit.addEventListener("change", appliquer); addEventListener("storage", e => { if (e.key === CLE) appliquer(); }); appliquer();
  const boutons = () => `<div class="s-mode" role="group" aria-label="Affichage">${CHOIX.map(([k, n]) => `<button type="button" data-affichage="${k}" aria-pressed="${k === lire()}">${n}</button>`).join("")}</div>`;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-affichage]"); if (b) { choisir(b.dataset.affichage); return; }
    const o = document.querySelector(".s-lune.ouvert"), l = e.target.closest(".s-lune > button"); if (o && !e.target.closest(".s-lune .s-mode")) { o.classList.remove("ouvert"); o.firstElementChild.setAttribute("aria-expanded", "false"); }
    if (l && l.parentNode !== o) { l.parentNode.classList.add("ouvert"); l.setAttribute("aria-expanded", "true"); }
  });
  document.addEventListener("keydown", e => { const o = e.key === "Escape" && document.querySelector(".s-lune.ouvert"); if (o) { o.classList.remove("ouvert"); o.firstElementChild.setAttribute("aria-expanded", "false"); o.firstElementChild.focus(); } });
  /* Ordinateur : un bouton dans la barre du haut */
  const bouton = () => `<span class="s-lune"><button type="button" aria-label="Affichage clair ou sombre" title="Affichage clair ou sombre" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>${boutons()}</span>`;
  return { boutons, bouton, choisir };
})();
