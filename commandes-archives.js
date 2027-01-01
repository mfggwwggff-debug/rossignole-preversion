/* Commandes : archives des commandes enlevées, par semaine de l'année, et box vides (demandes d'Étienne du 01/01/2027). */
"use strict";
/* ---------- Archives : 7 jours après l'envoi (ou l'annulation), la commande quitte les listes. Elle reste dans S.orders, donc dans la recherche par lot. */
const ARCH_JOURS = 7;
const jourPlus = (s, n) => { const [y, m, d] = s.split("-").map(Number); return isoD(new Date(y, m - 1, d + n)); };
/* Jour réel de l'envoi, noté avec « Enlevée ». Une commande annulée n'a pas d'envoi : c'est le jour de l'annulation. */
const jourEnl = o => o.statut === "annulee" ? isoD(new Date(o.annuleeT || o.recu)) : o.envoi || isoD(new Date(o.parti || o.recu));
const jourValide = (s, t) => { const max = isoD(new Date(t)); return /^\d{4}-\d\d-\d\d$/.test(s) && jourPlus(s, 0) === s && s <= max ? s : max; };
const estArchivee = o => ["expediee", "annulee"].includes(o.statut) && jourPlus(jourEnl(o), ARCH_JOURS) <= TODAY();
const enListe = () => S.orders.filter(o => !estArchivee(o));
/* Semaine de l'année comme sur les calendriers français : elle commence le lundi, la semaine 1 contient le 4 janvier. L'année est celle de la semaine. */
function semaineDe(s) {
  const [y, m, d] = s.split("-").map(Number), j = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  const jeudi = new Date(Date.UTC(y, m - 1, d - j + 3)), an = jeudi.getUTCFullYear();
  return { an, n: 1 + Math.floor((jeudi - Date.UTC(an, 0, 1)) / 6048e5), lundi: isoD(new Date(y, m - 1, d - j)), dimanche: isoD(new Date(y, m - 1, d - j + 6)) };
}
/* [{ cle, an, n, lundi, dimanche, l: [commandes] }], la plus récente d'abord */
function semainesArchives(statut = ui.archOng || "expediee") {
  const m = new Map();
  S.orders.filter(o => o.statut === statut && estArchivee(o)).forEach(o => { const s = semaineDe(jourEnl(o)), cle = `${s.an}-${nn(s.n)}`; if (!m.has(cle)) m.set(cle, { cle, ...s, l: [] }); m.get(cle).l.push(o); });
  const r = [...m.values()].sort((a, b) => a.cle < b.cle ? 1 : -1); r.forEach(s => s.l.sort((a, b) => (jourEnl(a) < jourEnl(b) ? 1 : jourEnl(a) > jourEnl(b) ? -1 : 0) || b.num - a.num)); return r;
}
const nbMots = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const jourCourt = (s, an) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", ...(an ? { year: "numeric" } : {}) }); };
function pcArch() {
  const ann = ui.archOng === "annulee", sems = semainesArchives(), ans = [...new Set(sems.map(s => s.an))]; if (!ans.includes(ui.archAn)) ui.archAn = ans[0];
  const onglet = (id, lib) => { const n = S.orders.filter(o => o.statut === id && estArchivee(o)).length; return `<a href="#" data-act="archong" data-v="${id}" ${(ann ? "annulee" : "expediee") === id ? 'aria-current="page"' : ""}>${lib}${n ? `<span class="cf-compte">${n}</span>` : ""}</a>`; };
  const vues = sems.filter(s => s.an === ui.archAn); ui.archSem = ui.archSem || {};
  const ouverte = (s, i) => ui.archSem[s.cle] === undefined ? i === 0 : ui.archSem[s.cle];
  const o = ui.arch && ord(ui.arch), sel = o && estArchivee(o) && (o.statut === "annulee") === ann ? o : null;
  return `<div class="cf-barre"><h1>Archives</h1>${ans.length ? `<div class="cf-actions">${ans.length > 1 ? `<select data-archan aria-label="Année">${ans.map(a => `<option ${a === ui.archAn ? "selected" : ""}>${a}</option>`).join("")}</select>` : ""}<button class="btn p" data-act="archxl" data-v="${ui.archAn}">Exporter ${ui.archAn} (Excel)</button></div>` : ""}</div>
  <nav class="cf-onglets">${onglet("expediee", "Commandes envoyées")}${onglet("annulee", "Commandes annulées")}</nav>
  <div class="corps"><div class="liste"><p class="cf-aide ar-aide">${ann ? `Une commande annulée arrive ici au bout de ${ARCH_JOURS} jours, dans la semaine de son annulation.` : `Une commande enlevée arrive ici ${ARCH_JOURS} jours après son envoi, dans la semaine de l'envoi.`}</p>
    ${vues.map((s, i) => { const ouv = ouverte(s, i); return `<section class="ar-sem"><div class="ar-tete"><button type="button" class="ar-titre" data-act="archsem" data-v="${s.cle}" aria-expanded="${ouv}"><b>Semaine ${s.n}</b><span>du ${jourCourt(s.lundi)} au ${jourCourt(s.dimanche, true)}, ${nbMots(s.l.length, "commande")}</span></button><button class="btn s" data-act="archxl" data-v="${s.cle}" aria-label="Exporter la semaine ${s.n} en Excel">Excel</button></div>
      ${ouv ? `<table class="cf-tableau"><thead><tr><th>Réf.</th><th>Client</th><th>${ann ? "Annulée le" : "Envoyée le"}</th><th class="cf-nombre">Cartons</th><th>Lot</th></tr></thead><tbody>${s.l.map(x => `<tr data-act="arch" data-id="${x.id}" ${sel === x ? 'aria-selected="true"' : ""}><td class="cf-ref">${x.num}</td><td class="cf-principal">${esc(cli(x.client).nom)}</td><td class="muted">${fmtD(jourEnl(x))}</td><td class="cf-nombre">${totCartons(x)}</td><td class="muted">${x.lot ? esc(x.lot.num) : ""}</td></tr>`).join("")}</tbody></table>` : ""}</section>`; }).join("") || `<div class="empty">Aucune commande ${ann ? "annulée " : ""}archivée pour l'instant.</div>`}</div>
    <section class="cf-detail">${sel ? orderPane(sel) : `<div class="meta">Choisissez une commande pour voir son détail.</div>`}</section></div>`;
}

/* ---------- Excel : une ligne par vin */
/* Date en numéro de jour Excel : pas de décalage d'heure */
const dateXl = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5 + 25569; };
function feuillesArchives(sems) {
  const tete = ["Année", "Semaine", ui.archOng === "annulee" ? "Annulée le" : "Envoyée le", "Commande", "Client", "Ville", "Export", "Vin", "Millésime", "Habillage", "Bouteilles", "Cartons", "Bouteilles par carton", "Lot", "Mises", "Box", "Étiqueté par", "Transporteur", "Réf. enlèvement"];
  const vins = sems.flatMap(s => s.l.flatMap(o => o.lignes.map(l => { const c = cuv(l.cuvee); return [s.an, s.n, dateXl(jourEnl(o)), o.num, cli(o.client).nom, villeDe(o) || "", o.export ? "Oui" : "", c.nom, c.mill || "", hab(l.hab).nom, alloc(l), nbCartons(l), l.carton, o.lot ? o.lot.num : "", (l.mises || []).join(", "), boxTxtCourt(l).map(g => `${g.num} : ${g.ns.join(", ")}`).join(" ; "), (l.qui || []).join(", "), o.enl ? o.enl.tr : o.transp || "", o.enl && o.enl.ref || ""]; })));
  const resume = sems.map(s => [s.an, s.n, dateXl(s.lundi), dateXl(s.dimanche), s.l.length, s.l.reduce((a, o) => a + totCartons(o), 0), s.l.reduce((a, o) => a + totBt(o), 0)]);
  return { vins: [tete, ...vins], resume: [["Année", "Semaine", "Du", "Au", "Commandes", "Cartons", "Bouteilles"], ...resume] };
}
let xlAttente = null;
const moduleExcel = () => window.XLSX ? Promise.resolve() : xlAttente || (xlAttente = new Promise((ok, non) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload = ok; s.onerror = () => { xlAttente = null; s.remove(); non(); }; document.body.appendChild(s); }));
async function exporterArchives(v) {
  const sems = semainesArchives().filter(s => s.cle === v || String(s.an) === v); if (!sems.length) return;
  try { await moduleExcel(); } catch (e) { toast("L'export Excel a besoin d'Internet. Réessayez une fois connecté."); return; }
  const f = feuillesArchives(sems), wb = XLSX.utils.book_new();
  const feuille = (nom, rows, larg, dates) => { const ws = XLSX.utils.aoa_to_sheet(rows); for (let r = 1; r < rows.length; r++) dates.forEach(c => { const x = ws[XLSX.utils.encode_cell({ r, c })]; if (x) x.z = "dd/mm/yyyy"; }); ws["!cols"] = larg.map(wch => ({ wch })); ws["!autofilter"] = { ref: ws["!ref"] }; XLSX.utils.book_append_sheet(wb, ws, nom); };
  feuille("Commandes", f.vins, [7, 9, 12, 11, 26, 20, 8, 26, 10, 24, 11, 9, 12, 11, 16, 22, 22, 18, 16], [2]);
  if (v.length === 4) feuille("Par semaine", f.resume, [7, 9, 12, 12, 12, 10, 11], [2, 3]);
  XLSX.writeFile(wb, `Commandes_${ui.archOng === "annulee" ? "annulees_" : ""}${v.replace("-", "_semaine_")}.xlsx`);
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
  if (a === "arch") { ui.arch = b.dataset.id; render(true); }
  else if (a === "archong") { e.preventDefault(); ui.archOng = v; ui.arch = null; ui.archSem = {}; render(true); }
  else if (a === "archsem") { ui.archSem[v] = b.getAttribute("aria-expanded") !== "true"; render(true); }
  else if (a === "archxl") exporterArchives(v);
  else if (a === "tvides") { ui.vides = !ui.vides; render(true); }
  else if (a === "tvide") emit("box_vide", { num: b.dataset.m, n: +b.dataset.n, vide: b.getAttribute("aria-checked") !== "true" });
});
document.addEventListener("change", e => { if (e.target.dataset.archan !== undefined) { ui.archAn = +e.target.value; render(true); } });
/* Un écran laissé ouvert la nuit : la liste se met à jour quand le jour change */
let jourVu = TODAY(); setInterval(() => { if (jourVu !== TODAY()) { jourVu = TODAY(); render(); } }, 60000);

/* ---------- Box vides : notés sur la mise, ils ne sont plus proposés à l'étiquetage. Les commandes où ils ont servi les gardent. */
function noterBoxVide(S, p) {
  const m = S.mises.find(x => x.num === p.num && !x.off), n = Math.round(+p.n); if (!m || !(n >= 1 && n <= 999)) return;
  m.vides = (m.vides || []).filter(x => x !== n); if (p.vide) m.vides.push(n);
}
const boxVide = (m, n) => (m.vides || []).includes(n);
const miseVide = m => m.box > 0 && Array.from({ length: m.box }, (_, i) => i + 1).every(n => boxVide(m, n));
/* La mise proposée d'office : la plus ancienne qui a encore un box plein */
const miseProposee = ms => ms.find(m => !miseVide(m)) || ms[0];
