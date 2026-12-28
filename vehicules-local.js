/* Formulaire des véhicules sans compte : les réponses et les photos restent dans l'appareil (IndexedDB), puis partent dans un seul fichier .zip.
   Rien n'est envoyé sur internet par cette page. Même interface que « db » et « assets » de la version en ligne. */
window.PHOTOS_ICI = {};
(() => {
  "use strict";
  const DEPART = [["g4", { nom: "G4", type: "vendangeuse", marque: "Grégoire", modele: "G4", annee: "2014", couleur: "#E9AE12", ordre: 1 }], ["gs4", { nom: "GS4", type: "enjambeur", ordre: 2 }], ["expert", { nom: "Expert", type: "fourgon", marque: "Peugeot", modele: "Expert", annee: "2018", couleur: "#565C64", ordre: 3 }], ["berlingo", { nom: "Berlingo", type: "ludospace", marque: "Citroën", modele: "Berlingo", annee: "2012", couleur: "#A81214", ordre: 4 }]];
  const $ = i => document.getElementById(i), abonnes = [], V = new Map(); let base = null, fichier = null;
  const ouvrir = () => new Promise((ok, non) => { const r = indexedDB.open("vehicules-domaine", 1); r.onupgradeneeded = () => { const v = r.result.createObjectStore("vehicules"); r.result.createObjectStore("photos"); DEPART.forEach(([k, x]) => v.put(x, k)); }; r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
  const ecrire = (t, f) => new Promise((ok, non) => { const x = base.transaction(t, "readwrite"); f(x.objectStore(t)); x.oncomplete = () => ok(); x.onerror = x.onabort = () => non(x.error); });
  const lire = t => new Promise((ok, non) => { const s = base.transaction(t).objectStore(t), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => ok(k.result.map((c, i) => [c, v.result[i]])); v.onerror = () => non(v.error); });
  const etat = () => ({ metadata: {}, docs: [...V].map(([id, x]) => ({ id, data: () => ({ ...x }) })) }), prevenir = () => abonnes.forEach(f => f(etat()));
  const montrer = (id, b) => { window.PHOTOS_ICI[id] = URL.createObjectURL(new Blob([b], { type: "image/jpeg" })); };
  const pret = (async () => { base = await ouvrir(); (await lire("vehicules")).forEach(([k, x]) => V.set(k, x)); (await lire("photos")).forEach(([k, b]) => montrer(k, b)); navigator.storage?.persist?.().catch(() => {}); return true; })().catch(() => false);
  const garder = async (id, x) => { await ecrire("vehicules", s => s.put(x, id)); V.set(id, x); prevenir(); };
  const db = { doc: p => { const id = p.split("/")[1]; return { set: x => garder(id, x), update: x => garder(id, { ...V.get(id), ...x }), delete: async () => { await ecrire("vehicules", s => s.delete(id)); V.delete(id); prevenir(); } }; }, collection: () => ({ onSnapshot: f => { abonnes.push(f); setTimeout(() => f(etat())); } }) };
  const assets = { upload: async b => { const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), a = await b.arrayBuffer(); await ecrire("photos", s => s.put(a, id)); montrer(id, a); return { id }; }, delete: async id => { await ecrire("photos", s => s.delete(id)); URL.revokeObjectURL(window.PHOTOS_ICI[id]); delete window.PHOTOS_ICI[id]; } };
  window.claude = { use: async n => (await pret) ? { db, assets }[n] || null : null };

  /* Fichier .zip sans compression : les photos sont déjà compressées */
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  function zip(l) {
    const T = new TextEncoder(), corps = [], fin = [], d = new Date(), date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(), heure = d.getHours() << 11 | d.getMinutes() << 5; let o = 0;
    for (const [nom, b] of l) {
      const n = T.encode(nom), c = crc(b), tete = (sig, plus) => { const h = new DataView(new ArrayBuffer(plus ? 46 : 30)), p = plus ? 2 : 0; h.setUint32(0, sig, true); if (plus) h.setUint16(4, 20, true); h.setUint16(4 + p, 20, true); h.setUint16(6 + p, 0x800, true); h.setUint16(10 + p, heure, true); h.setUint16(12 + p, date, true); h.setUint32(14 + p, c, true); h.setUint32(18 + p, b.length, true); h.setUint32(22 + p, b.length, true); h.setUint16(26 + p, n.length, true); if (plus) h.setUint32(42, o, true); return h; };
      corps.push(tete(0x04034b50), n, b); fin.push(tete(0x02014b50, true), n); o += 30 + n.length + b.length;
    }
    const t = fin.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, l.length, true); e.setUint16(10, l.length, true); e.setUint32(12, t, true); e.setUint32(16, o, true);
    return new Blob([...corps, ...fin, e], { type: "application/zip" });
  }
  async function preparer() {
    $("ed").textContent = "Préparation du fichier…"; $("ep").hidden = $("es").hidden = true; $("envoi").showModal(); fichier = null;
    try {
      await new Promise(r => setTimeout(r, 900));   /* laisse finir la dernière frappe */
      const P = new Map(await lire("photos")), l = [], sortie = []; let n = 0;
      for (const [id, x] of await lire("vehicules")) { const nom = (x.nom || x.type || "vehicule").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "vehicule"; const photos = (x.photos || []).filter(p => P.has(p.id)).map((p, i) => { const f = `photos/${nom}-${id}-${p.genre}-${i + 1}.jpg`; l.push([f, new Uint8Array(P.get(p.id))]); n++; return { genre: p.genre, fichier: f }; }); sortie.push({ id, ...x, photos }); }
      l.unshift(["vehicules.json", new TextEncoder().encode(JSON.stringify({ version: 1, le: new Date().toISOString(), vehicules: sortie }, null, 1))]);
      fichier = new File([zip(l)], "Vehicules du domaine.zip", { type: "application/zip" }); const mo = fichier.size / 1048576, partage = !!navigator.canShare?.({ files: [fichier] });
      $("ed").textContent = `${sortie.length} véhicule${sortie.length > 1 ? "s" : ""}, ${n} photo${n > 1 ? "s" : ""}, ${mo < .1 ? "moins de 0,1" : mo.toFixed(1).replace(".", ",")} Mo.` + (mo > 20 ? " C'est lourd pour un mail : passez plutôt par WhatsApp ou Messages." : "") + (partage ? "" : " Enregistrez le fichier, puis joignez-le à un message ou à un mail.");
      $("ep").hidden = !partage; $("es").hidden = false; $("es").classList.toggle("p", !partage);
    } catch (e) { $("ed").textContent = "Le fichier n'a pas pu être préparé. Fermez, puis réessayez."; }
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-envoi]")) preparer(); });
  $("ef").onclick = () => $("envoi").close();
  $("ep").onclick = async () => { try { await navigator.share({ files: [fichier] }); $("ed").textContent = "Fichier transmis. Vos réponses restent dans ce téléphone si vous voulez compléter."; } catch (e) { if (e.name !== "AbortError") { $("ed").textContent = "Le partage n'a pas marché. Enregistrez le fichier, puis joignez-le à un message."; $("es").classList.add("p"); } } };
  $("es").onclick = () => { const a = document.createElement("a"), u = URL.createObjectURL(fichier); a.href = u; a.download = fichier.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); $("ed").textContent = "Fichier enregistré dans les téléchargements. Joignez-le à un message ou à un mail."; };
})();
