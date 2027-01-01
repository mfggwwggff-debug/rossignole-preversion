/* Sur iPad et iPhone, « Imprimer » ne fait rien quand la page est ouverte comme une application ou dans un navigateur intégré
   (signalé le 01/01/2027). Le logiciel fabrique alors lui-même le fichier PDF, à partir de la même feuille que l'impression. */
"use strict";
const SANS_IMPRESSION = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const chargerScript = src => new Promise((ok, non) => {
  if (document.querySelector(`script[src="${src}"][data-pret]`)) return ok();
  const s = document.createElement("script"); s.src = src; s.onload = () => { s.dataset.pret = "1"; ok(); }; s.onerror = () => { s.remove(); non(new Error(src)); }; document.head.appendChild(s);
});
/* Vigne, Commandes et les outils de Cave : la partie à imprimer est recopiée, avec le logo, dans la même feuille que Cave.
   Ailleurs que sur iPad et iPhone, l'impression habituelle ne change pas. */
function imprimerOuPdf(source, nom, classe = "") {
  if (!SANS_IMPRESSION || !source) { window.print(); return; }
  let el = document.getElementById("impression"); if (!el) { el = document.createElement("div"); el.id = "impression"; document.body.appendChild(el); }
  const copie = source.cloneNode(true), champs = [...source.querySelectorAll("input, select, textarea")];
  copie.querySelectorAll("input, select, textarea").forEach((n, i) => { const v = champs[i].tagName === "SELECT" ? champs[i].selectedOptions[0]?.text || "" : champs[i].value; const t = document.createElement("span"); t.textContent = v; t.style.fontWeight = "600"; n.replaceWith(t); });
  copie.querySelectorAll("button, .actions, .cf-actions, .cf-btn").forEach(n => n.remove()); copie.removeAttribute("id");
  const logo = new Image(); logo.src = "img/logo.png"; logo.alt = "Cherrier Frères"; logo.style.cssText = "display:block;width:38mm;height:auto;margin:0 auto 5mm";
  const boite = document.createElement("div"); boite.className = classe; boite.appendChild(copie); el.replaceChildren(logo, boite); montrerPdf(el, nom);
}
/* La copie photographiée reçoit les règles d'impression, et ses dessins leurs couleurs écrites sur place */
function preparerCopie(doc, feuille) {
  const regles = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } })
    .filter(r => r.media && /print/.test(r.media.mediaText)).flatMap(r => [...r.cssRules]).filter(r => r.selectorText).map(r => r.cssText);
  const style = doc.createElement("style"); style.textContent = regles.join("\n") + " #impression#impression#impression { display: block !important; } #impression { width: 1060px; padding: 4px 8px; background: #fff; color: #1E1E1E; } *, *::before, *::after { animation: none !important; transition: none !important; } #impression, #impression * { font-variant-numeric: normal !important; letter-spacing: 0 !important; text-wrap: wrap !important; word-spacing: 0 !important; } #impression .asm-c > * { width: max-content !important; margin-inline: auto !important; text-align: left !important; }"; doc.head.appendChild(style);
  feuille.querySelectorAll("svg, svg *").forEach(n => {
    const c = doc.defaultView.getComputedStyle(n);
    ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "stroke-opacity", "opacity", "font-size", "font-weight"].forEach(p => n.style.setProperty(p, c.getPropertyValue(p)));
    if (n.tagName === "svg") { const r = n.getBoundingClientRect(); n.setAttribute("width", r.width); n.setAttribute("height", r.height); }
  });
}
async function fabriquerPdf(el) {
  await Promise.all([chargerScript("lib/html2canvas.min.js"), chargerScript("lib/jspdf.umd.min.js")]);
  const toile = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff", windowWidth: 1200, logging: false, onclone: preparerCopie });
  /* A4 en paysage, marges de 8 mm. Une feuille un peu trop haute est réduite pour tenir sur une page, sinon elle continue. */
  const pdf = new jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" }), L = 281, H = 194, h = toile.height * L / toile.width;
  const jpeg = t => t.toDataURL("image/jpeg", .92);
  if (h <= H * 1.35) { const k = Math.min(1, H / h); pdf.addImage(jpeg(toile), "JPEG", 8 + L * (1 - k) / 2, 8, L * k, h * k); }
  else {
    const pas = Math.floor(H * toile.width / L);
    for (let y = 0; y < toile.height; y += pas) {
      const t = document.createElement("canvas"); t.width = toile.width; t.height = Math.min(pas, toile.height - y); t.getContext("2d").drawImage(toile, 0, -y);
      if (y) pdf.addPage(); pdf.addImage(jpeg(t), "JPEG", 8, 8, L, t.height * L / t.width);
    }
  }
  return { blob: pdf.output("blob"), apercu: jpeg(toile) };
}
/* La feuille à l'écran, avec le bouton qui ouvre le partage de l'iPad : Imprimer, Fichiers, Mail… */
async function montrerPdf(el, nom) {
  document.getElementById("pdf-vue")?.remove();
  const d = document.createElement("dialog"); d.id = "pdf-vue"; d.setAttribute("aria-label", "Fichier PDF");
  d.innerHTML = `<div class="pdf-barre"><p role="status">Préparation du PDF…</p><button type="button" class="cf-btn" data-pdf="fermer">Fermer</button></div><div class="pdf-page"></div>`;
  d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal();
  const dire = t => { d.querySelector("p").textContent = t; };
  try {
    const { blob, apercu } = await fabriquerPdf(el), fichier = new File([blob], `${(nom || "Feuille").replace(/[\\/:*?"<>|]+/g, " ").trim()}.pdf`, { type: "application/pdf" });
    const partage = !!(navigator.canShare && navigator.canShare({ files: [fichier] }));
    d.querySelector(".pdf-page").innerHTML = `<img alt="Aperçu de la feuille" src="${apercu}">`;
    dire(partage ? "Touchez le bouton pour imprimer, enregistrer ou envoyer." : "Le PDF est prêt.");
    d.querySelector(".pdf-barre").insertAdjacentHTML("beforeend", `<button type="button" class="cf-btn cf-btn-principal" data-pdf="partager">${partage ? "Imprimer ou enregistrer le PDF" : "Télécharger le PDF"}</button>`);
    d.querySelector('[data-pdf="partager"]').addEventListener("click", () => {
      if (partage) { navigator.share({ files: [fichier] }).catch(e => { if (e.name !== "AbortError") dire("Le partage n'a pas marché sur cet appareil."); }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fichier.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    });
  } catch (e) { console.error(e); dire("Le PDF n'a pas pu être préparé. Vérifiez la connexion et réessayez."); }
  el.replaceChildren();
}
/* Un clic dans cette fenêtre ne doit pas atteindre ce qui est derrière (la fenêtre du plan de palette) */
window.addEventListener("click", e => { if (!e.target.closest("#pdf-vue")) return; if (e.target.closest('[data-pdf="fermer"]')) document.getElementById("pdf-vue").close(); });
