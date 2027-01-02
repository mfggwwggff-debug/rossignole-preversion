/* Réseau d'abord : une mise à jour est vue dès l'ouverture. La copie locale ne sert que sans réseau.
   Le site partage son adresse avec d'autres applis : on ne touche qu'aux copies « domaine- ». */
const COPIE = "domaine-v70";
const FICHIERS = ["./", "vigne.html", "atelier.html", "cave.html", "commandes.html", "commun.js", "commun.css", "mode.js", "sombre.css", "img/logo-sombre.png", "mobile.js", "mobile.css", "accueil.js", "admin.js", "admin.css", "atelier.js", "atelier.css", "vigne-travaux.js", "vigne-pieds.js", "vigne-contours.js", "vigne-signalements.js", "cave-mises.js", "cave-assemblage.js", "cave-chai.js", "cave-plan.js", "cave-plan-edit.js", "cave-stock.js", "pdf.js", "lib/html2canvas.min.js", "lib/jspdf.umd.min.js", "cave-degres.js", "commandes-lots.js", "commandes-etiquettes.js", "commandes-habillages.js", "commandes-reserve.js", "img/reserve/reserve.json", "commandes-serie.js", "commandes-fiche.js", "commandes-fiche.css", "commandes-archives.js", "commandes-archives.css", ...["bois-belle", "bonne-aventure", "bonne-aventure-fleurie", "bonne-aventure-menetou", "chailloux", "chezeaux", "chezeaux-cepage", "chezeaux-potiers", "coffret-hector", "contre-essentiel", "contre-gb-blanc", "contre-gb-rose", "contre-gb-rouge", "contre-grand-picot", "contre-rossignole", "contre-staal-blanc", "contre-staal-menetou", "contre-staal-rose", "croix-poignant", "ecusson", "essentiel", "fleuins", "grand-picot", "guerlets", "loriot", "mangellerie", "mangellerie-menetou", "menetou-sobre", "monnaies", "nuit-hector", "pas-de-loup", "piton", "piton-essentiel", "renarderies", "renarderies-sobre", "rossignole", "sept-hommes", "staal", "staal-menetou", "vieilles-vignes"].map(n => `img/etiquettes/${n}.jpg`), "commandes-ajout.js", "commandes-adresses.js", "commandes-ajout.css", "commandes-tablette.css", "commandes-tv.js", "affichages.css", "cave-ecran.js", "cave-histoire.js", "cave-tags.js", "commandes-impressions.js", "commandes-parametres.js", "lib/leaflet.js", "lib/leaflet.css", "donnees-vigne.js", "contours-vigne.js", "donnees-cave.js", "manifest.webmanifest", "img/logo.png", "img/bouteille-blanc.png", "img/bouteille-rouge.png", "img/app/icone-192.png", ...["vendangeuse", "enjambeur", "vigneron", "chariot", "fourgon", "ludospace", "quad", "agricole", "grandfourgon", "grandtracteur", "minipelle", "minitracteur", "tractopelle"].flatMap(t => [`img/engins/${t}.webp`, `img/engins/${t}-peinture.webp`, `img/engins/${t}-reflet.webp`])];
/* Images de l'IGN déjà vues : gardées, elles s'affichent tout de suite et sans réseau */
const FOND = "domaine-fond", FOND_MAX = 700;
async function tuile(req) {
  const c = await caches.open(FOND), local = await c.match(req.url); if (local) return local;
  try { const r = await fetch(req.url, { mode: "cors", credentials: "omit" }); if (r.ok) { await c.put(req.url, r.clone()).catch(() => {}); if (Math.random() < .03) c.keys().then(l => l.slice(0, Math.max(0, l.length - FOND_MAX)).forEach(k => c.delete(k))); } return r; } catch (e) { return fetch(req); }
}
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(COPIE).then(c => Promise.all(FICHIERS.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {}))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("domaine-") && k !== COPIE && k !== FOND).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method === "GET" && u.host === "data.geopf.fr" && /ORTHOPHOTOS|PLANIGN/.test(u.search)) { e.respondWith(tuile(e.request)); return; } if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(COPIE); const propre = u.origin + u.pathname.replace(/index\.html$/, "");
    const reseau = fetch(propre + u.search, { cache: "no-cache", credentials: "same-origin" }).then(async r => { if (r.ok) await c.put(propre, r.clone()).catch(() => {}); return r; });
    const local = await c.match(propre); if (!local) return reseau;
    /* Réseau trop lent dans les vignes : au bout de 4 secondes, on ouvre la copie */
    return Promise.race([reseau.catch(() => local), new Promise(ok => setTimeout(() => ok(local.clone()), 4000))]);
  })());
});
