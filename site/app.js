(function () {
  const t = window.TOUTOU || {};
  const $ = (id) => document.getElementById(id);
  const el = (tag, txt, cls) => {
    const e = document.createElement(tag);
    if (txt != null) e.textContent = txt;
    if (cls) e.className = cls;
    return e;
  };
  const dateFr = (s) =>
    new Date(s + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  function age(naissance) {
    if (!naissance) return "";
    const n = new Date(naissance + "T00:00:00"), now = new Date();
    let mois = (now.getFullYear() - n.getFullYear()) * 12 + now.getMonth() - n.getMonth();
    if (now.getDate() < n.getDate()) mois--;
    const ans = Math.floor(mois / 12), m = mois % 12;
    if (ans === 0) return m + " mois";
    return ans + (ans > 1 ? " ans" : " an") + (m ? " et " + m + " mois" : "");
  }

  document.title = t.nom || "Mon Toutou";
  $("nom").textContent = t.nom || "";
  $("sous-titre").textContent = [t.race, age(t.naissance)].filter(Boolean).join(" · ");
  $("description").textContent = t.description || "";
  $("photo").src = t.photoPrincipale || "";
  $("photo").alt = "Photo de " + (t.nom || "mon chien");

  (t.caractere || []).forEach((c) => $("caractere").appendChild(el("li", c)));
  (t.aime || []).forEach((c) => $("aime").appendChild(el("li", c)));

  const fiche = [
    ["Race", t.race],
    ["Né(e) le", t.naissance && dateFr(t.naissance)],
    ["Âge", age(t.naissance)],
    ["Sexe", t.sexe],
    ["Poids", t.poids],
    ["Couleur", t.couleur],
    ["Identification", t.puce]
  ];
  fiche.filter(([, v]) => v).forEach(([k, v]) => {
    $("fiche").appendChild(el("dt", k));
    $("fiche").appendChild(el("dd", v));
  });

  const dlg = $("visionneuse");
  (t.galerie || []).forEach((p) => {
    const fig = el("figure");
    const img = el("img");
    img.src = p.fichier;
    img.alt = p.legende || "";
    img.loading = "lazy";
    fig.appendChild(img);
    if (p.legende) fig.appendChild(el("figcaption", p.legende));
    fig.addEventListener("click", () => {
      dlg.querySelector("img").src = p.fichier;
      dlg.querySelector("p").textContent = p.legende || "";
      dlg.showModal();
    });
    $("galerie").appendChild(fig);
  });
  dlg.querySelector("button").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  (t.histoire || []).forEach((h) => {
    const li = el("li");
    li.appendChild(el("time", dateFr(h.date)));
    li.appendChild(el("span", h.texte));
    $("histoire").appendChild(li);
  });
})();
