/* Commandes : adresses des clients. Suggestions tirées de la Base Adresse Nationale (service de géocodage de l'IGN),
   qui ne connaît que la France : une adresse étrangère s'écrit à la main. Un client peut avoir plusieurs adresses,
   la première est la principale. */
"use strict";
const ADR_URL = "https://data.geopf.fr/geocodage/search";
const adrTxt = a => a ? [a.rue, [a.cp, a.ville].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "";
/* « 3 rue Basse, 18300 Sancerre » → rue, code postal, ville. Sans code postal reconnu, le dernier morceau est la ville. */
function adrLire(t) {
  t = String(t || "").trim(); if (!t) return null;
  const m = t.match(/^(?:(.*?)[,\s]+)??(?:[A-Z]-)?(\d{5}|\d{4})\s+(\D.*)$/);
  if (m) return { rue: (m[1] || "").replace(/,+$/, "").trim(), cp: m[2], ville: m[3].trim() };
  const p = t.split(",").map(x => x.trim()).filter(Boolean), ville = p.pop() || "";
  return { rue: p.join(", "), cp: "", ville };
}
const adressesDe = c => c && c.adresses ? c.adresses : c && c.ville ? [{ rue: "", cp: "", ville: c.ville }] : [];
const champAdresse = (attrs, val) => `<input type="text" data-adresse ${attrs} value="${esc(val || "")}" placeholder="Numéro, rue, code postal ou ville" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list">`;
/* Fiche client, dans Paramètres */
const ligneAdresse = v => `<div class="adr-l"><div>${champAdresse('name="adr" aria-label="Adresse"', v)}</div><button type="button" class="adr-x" data-act="adrmoins" aria-label="Retirer cette adresse">×</button></div>`;
const blocAdresses = c => `<div class="cf-label">Adresses<div class="adr-liste">${(adressesDe(c).length ? adressesDe(c) : [null]).map(a => ligneAdresse(adrTxt(a))).join("")}</div><button type="button" class="btn s adr-plus" data-act="adrplus">+ Ajouter une adresse</button><small>La première est l'adresse principale.</small></div>`;
document.addEventListener("click", e => {
  const b = e.target.closest('[data-act="adrplus"], [data-act="adrmoins"]'); if (!b) return;
  if (b.dataset.act === "adrplus") { const l = b.parentNode.querySelector(".adr-liste"); l.insertAdjacentHTML("beforeend", ligneAdresse("")); l.lastElementChild.querySelector("input").focus(); }
  else { const l = b.closest(".adr-l"); if (l.parentNode.children.length > 1) l.remove(); else l.querySelector("input").value = ""; }
});
/* ---------- la liste de suggestions, sous le champ */
let adrTimer, adrStop, adrChoisie = false;
function adrFermer(el) { clearTimeout(adrTimer); if (adrStop) adrStop.abort(); const i = el || $("[data-adresse][aria-expanded=true]"); document.querySelectorAll(".adr-sugg").forEach(x => x.remove()); if (i) i.setAttribute("aria-expanded", "false"); }
function adrMontrer(input, adresses, note) {
  adrFermer(input); if (!input.isConnected || document.activeElement !== input) return;
  input.insertAdjacentHTML("afterend", `<div class="adr-sugg" role="listbox">${adresses.map(a => `<button type="button" role="option" tabindex="-1" data-adr="${esc(adrTxt(a))}"><b>${esc(a.rue || a.ville)}</b><span>${esc(a.cp)} ${esc(a.ville)}</span></button>`).join("")}${note ? `<p>${note}</p>` : ""}</div>`);
  input.setAttribute("aria-expanded", "true");
}
async function adrChercher(input) {
  const q = input.value.trim(); if (q.length < 3 || !/^[\p{L}\p{N}]/u.test(q)) return adrFermer(input);
  if (adrStop) adrStop.abort(); adrStop = new AbortController();
  try {
    const r = await fetch(`${ADR_URL}?q=${encodeURIComponent(q.slice(0, 180))}&limit=8&autocomplete=1&index=address`, { signal: adrStop.signal, credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const l = ((await r.json()).features || []).map(f => f.properties).map(p => ({ rue: p.type === "municipality" ? "" : p.name, cp: p.postcode || "", ville: p.city || p.name }));
    if (input.value.trim() === q) adrMontrer(input, l, l.length ? "" : "Aucune adresse trouvée en France : écrivez-la en entier.");
  } catch (e) { if (e.name !== "AbortError") adrMontrer(input, [], "Suggestions indisponibles : écrivez l'adresse en entier."); }
}
function adrChoisir(bouton) {
  const input = bouton.parentNode.previousElementSibling; input.value = bouton.dataset.adr; adrFermer(input);
  adrChoisie = true; input.dispatchEvent(new Event("input", { bubbles: true })); adrChoisie = false; input.focus();
}
document.addEventListener("input", e => { const i = e.target; if (i.dataset.adresse === undefined || adrChoisie) return; clearTimeout(adrTimer); adrTimer = setTimeout(() => adrChercher(i), 250); });
document.addEventListener("pointerdown", e => { if (e.target.closest(".adr-sugg")) e.preventDefault(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-adr]"); if (b) adrChoisir(b); });
document.addEventListener("focusout", e => { if (e.target.dataset && e.target.dataset.adresse !== undefined) setTimeout(() => { if (document.activeElement !== e.target) adrFermer(e.target); }, 150); });
document.addEventListener("keydown", e => {
  const i = e.target; if (!i.dataset || i.dataset.adresse === undefined) return; const liste = i.nextElementSibling; if (!liste || !liste.classList.contains("adr-sugg")) return;
  const b = [...liste.querySelectorAll("button")], n = b.findIndex(x => x.classList.contains("vise"));
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!b.length) return; const s = e.key === "ArrowDown" ? (n + 1) % b.length : (n <= 0 ? b.length : n) - 1; b.forEach((x, j) => { x.classList.toggle("vise", j === s); x.setAttribute("aria-selected", j === s); }); b[s].scrollIntoView({ block: "nearest" }); }
  else if (e.key === "Enter" && n >= 0) { e.preventDefault(); adrChoisir(b[n]); }
  else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); adrFermer(i); }
}, true);
