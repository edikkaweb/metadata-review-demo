const origin = "https://edikkaweb.github.io/metadata-review-demo/";
const repo = "https://github.com/edikkaweb/metadata-review-demo";
export function page(lang, results) {
 const en=lang==="en",t=(fr,gb)=>en?gb:fr;
 const url=origin+(en?"index-en.html":"");
 const lab="https://www.edikka.com/"+t("bibliotheque/validation-des-titres","en/library/title-review");
 const title=t("Relecture des titres IA · Preuves et méthode","AI title review · Evidence and method");
 const description=t("Comparez six pages Edikka à deux dates, recalculez les empreintes des métadonnées et rejouez les cinq décisions éditoriales fictives hors ligne.","Compare six Edikka pages on two dates, recompute their metadata fingerprints and replay five fictional editorial decisions offline.");
 const names=[t("Guide des titres","Title guide"),t("Automatiser le SEO","SEO automation"),t("Expertise SEO","SEO services")];
 const labels={title:t("Balise title","Title tag"),description:t("Méta-description","Meta description"),h1:"H1",canonical:t("URL canonique","Canonical URL")};
 return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Edikka</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="fr" href="${origin}"><link rel="alternate" hreflang="en" href="${origin}index-en.html"><link rel="alternate" hreflang="x-default" href="${origin}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}">
<link rel="stylesheet" href="assets/evidence.css"><script type="module" src="assets/fragment.mjs"></script>
</head><body>
<header><strong>Edikka · ${t("Preuves","Evidence")}</strong><a href="${t("index-en.html","./")}" hreflang="${t("en","fr")}" lang="${t("en","fr")}">${t("English","Français")}</a></header>
<main>
<section class="lead">
<p class="label">${t("IA et relecture éditoriale","AI and editorial review")}</p>
<h1>${t("Six pages comparées. Trois balises title modifiées.","Six pages compared. Three title tags changed.")}</h1>
<p>${t("Sur quatre des six pages, au moins un des quatre champs suivis a changé. Comparez le titre de l’onglet (balise <code>title</code>), la méta-description, le titre principal de la page (H1) et l’URL canonique.","At least one of the four fields changed on four of the six pages. Compare the browser tab title (<code>title</code> tag), meta description, main page heading (H1) and canonical URL.")}</p>
<nav aria-label="${t("Accès direct","Quick links")}"><a class="cta" data-lab href="${lab}#experiment">${t("Essayer le labo sur Edikka","Try the lab on Edikka")}</a><a href="#replay">${t("Reproduire le résultat","Reproduce the result")}</a></nav>
</section>
<section id="corpus">
<p class="label">${t("Relevés Edikka · 2026","Edikka snapshots · 2026")}</p>
<h2>${t("Même titre, même empreinte ?","Same title, same fingerprint?")}</h2>
<p>${t("Sur la page de l’expertise SEO en anglais, seule la méta-description a changé. Une vérification limitée à la balise <code>title</code> aurait manqué cet écart.","On the English SEO services page, only the meta description changed. Checking the <code>title</code> tag alone would have missed that difference.")}</p>
<dl>${[[t("Pages comparées","Pages compared"),results.pages],[t("Empreintes modifiées","Fingerprints changed"),results.changed],[t("Balises title modifiées","Title tags changed"),results.titles]].map(([label,n])=>`<div><dt>${label}</dt><dd>${n}</dd></div>`).join("")}</dl>
<table><caption>${t("Du 22 septembre au 16 décembre 2026","22 September to 16 December 2026")}</caption>
<thead><tr><th scope="col">Page</th><th scope="col">${t("Champs modifiés","Changed fields")}</th><th scope="col">${t("Empreinte","Fingerprint")}</th></tr></thead>
<tbody>${results.rows.map(({changes,locale,before,after},i)=>`<tr><th scope="row">${names[Math.floor(i/2)]} · ${locale.toUpperCase()}</th><td>${changes.map(f=>labels[f]).join(", ")||t("Aucun","None")}</td><td>${before===after?t("Identique","Same"):t("Modifiée","Changed")}</td></tr>`).join("")}</tbody></table>
<div class="links"><a href="originals/corpus-edikka-2026-09-22.csv">${t("22 septembre","22 September")} · CSV</a><a href="data/corpus-2026-12-16.csv">${t("16 décembre","16 December")} · CSV</a><a href="data/comparison.json">${t("Écarts et empreintes","Changes and fingerprints")} · JSON</a></div>
</section>
<section id="method">
<p class="label">${t("Méthode","Method")}</p>
<h2>${t("Que mesure l’empreinte ?","What does the fingerprint measure?")}</h2>
<p>${t("Les pages sont appariées par URL et langue. Pour chaque ligne, le calcul SHA-256 utilise la balise <code>title</code>, la méta-description, le H1 puis l’URL canonique, en UTF-8, séparés par un saut de ligne LF.","Pages are matched by URL and language. For each row, SHA-256 is computed over the <code>title</code> tag, meta description, H1 and canonical URL in that order, encoded as UTF-8 with a single LF between fields.")}</p>
<p>${t("Ces relevés ne contiennent pas le corps entier des pages. Une empreinte identique ne garantit ni que le titre reflète le contenu de la page ni que Google l’affichera tel quel. Les douze lignes restent en attente de relecture.","These snapshots do not contain the full page bodies. Matching fingerprints do not guarantee that the title reflects the page content or that Google will display it as written. All twelve rows remain pending review.")}</p>
</section>
<section id="scenarios">
<p class="label">${t("Atelier Orbe · Fiction","Atelier Orbe · Fictional examples")}</p>
<h2>${t("Cinq décisions à rejouer","Five decisions to replay")}</h2>
<p>${t("Ces situations sont indépendantes des six pages observées. Ouvrez un cas sur Edikka pour le tester.","The cases are separate from the six observed pages. Open any case on Edikka to try it.")}</p>
<ol type="A">${["promise","similar","locked","changed","unchanged"].map((id,i)=>`<li><a href="${lab}#${i?"question="+id:"cases"}">${t(["Promesse sans preuve","Deux offres proches","Titre verrouillé","Source modifiée","Deux applications du même texte"][i],["Unsupported claim","Similar offers","Locked title","Changed source","Applying the same text twice"][i])}</a></li>`).join("")}</ol>
<a href="data/current.json">${t("Scénarios et sources FR et EN","Scenarios and sources in both languages")} · JSON</a>
</section>
<section id="replay">
<p class="label">${t("Reproduction locale","Local reproduction")}</p>
<h2>${t("Refaire le calcul hors ligne","Repeat the calculation offline")}</h2>
<p>${t("Décompressez l’archive. Dans le dossier obtenu, lancez ces commandes avec Node.js 22 ou plus récent. Les tests fonctionnent sans installation de paquets ni connexion.","Unzip the archive and run these commands inside the extracted folder using Node.js 22 or later. No package installation or internet connection is needed.")}</p>
<pre><code>npm run verify
npm test
npm run compare
npm run replay -- changed --source=cosmetic --apply=true --lang=${lang}</code></pre>
<p>${t("Résultat attendu pour la comparaison : 6 pages, 4 empreintes et 3 titres modifiés. Dans le cas D, même un synonyme invalide l’approbation liée au texte précédent.","Expected comparison result: 6 pages, 4 changed fingerprints and 3 changed titles. In case D, even a synonym invalidates the approval tied to the previous wording.")}</p>
<div class="links"><a href="metadata-review.zip" download>${t("Télécharger les sources et les tests","Download sources and tests")} · ZIP</a><a href="SHA256SUMS.txt">SHA-256 · ZIP</a><a href="${repo}/blob/main/docs/REPRODUCTION.md">${t("Protocole détaillé","Full protocol")}</a></div>
</section>
</main><footer><p>Bertrand Morel · Edikka · ${t("Données","Data")} <a href="originals/LICENSE.txt">CC BY 4.0</a> · Code <a href="${repo}/blob/main/LICENSE">MIT</a></p><a href="${repo}">${t("Dépôt GitHub","GitHub repository")}</a></footer>
</body></html>\n`;
}
