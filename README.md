# Peut-on publier ce titre ? · Can we publish this title?

**[Essayer le labo en français](https://www.edikka.com/bibliotheque/validation-des-titres#experiment) · [Try the lab in English](https://www.edikka.com/en/library/title-review#experiment)**

L’IA attribue à un audit web la gratuité et le délai du devis. La source contredit le prix annoncé et ne précise aucun délai pour l’audit. Retrouvez le défi, les cinq cas et la fiche de relecture personnelle sur Edikka.

An AI title attaches a quote’s price and turnaround to the audit itself. The source contradicts the price and gives no deadline for the audit. Try the opening exercise, five cases and personal worksheet on Edikka.

[Preuves FR](https://edikkaweb.github.io/metadata-review-demo/#replay) · [Evidence EN](https://edikkaweb.github.io/metadata-review-demo/index-en.html#replay) · [Kit hors ligne / Offline ZIP](https://edikkaweb.github.io/metadata-review-demo/metadata-review.zip)

## Deux relevés · Two snapshots

Les relevés du 22 septembre et du 16 décembre 2026 comparent six pages Edikka. Sur quatre pages, au moins un des quatre champs suivis a changé (balise `title`, méta-description, H1, URL canonique). Les empreintes diffèrent donc sur quatre pages, les balises `title` sur trois. Sur la page de l’expertise SEO en anglais, seule la méta-description a changé. Les douze observations restent en attente de relecture. Le corps complet des pages ne figure pas dans ces relevés.

The same six URLs were sampled on 22 September and 16 December 2026. On four pages, at least one of the four fields changed (`title` tag, meta description, H1, canonical URL). The fingerprints therefore differ on four pages and the `title` tags on three. Only the meta description changed on the English SEO services page. The twelve observations remain pending review. Neither snapshot includes the full page bodies.

- [Septembre / September](originals/corpus-edikka-2026-09-22.csv) · [Décembre / December](lab/corpus-2026-12-16.csv) · [Écarts / Differences](https://edikkaweb.github.io/metadata-review-demo/data/comparison.json)
- [Scénarios fictifs / Fictional cases](lab/scenarios.mjs) · [Tests](tests/) · [Protocole / Protocol](docs/REPRODUCTION.md)

## Exécuter / Run

Avec Node.js 22 ou plus récent, lancez les trois premières commandes dans l’archive décompressée. Aucune connexion ni installation de paquets requise. Python 3 sert uniquement à reconstruire le ZIP pendant la génération de la page de preuves.


Node.js 22 or later, no dependencies.

```sh
npm run verify    # frozen originals, bytes, hashes, six CSV rows and four-field hashes
npm test          # risk-based engine tests, no network
npm run compare   # 6 URL pairs, 4 changed fingerprints, 3 changed titles
npm run build     # optional evidence site and ZIP, needs Python 3
npm start         # http://127.0.0.1:4186/metadata-review-demo/
node src/replay.mjs promise --source=free --proposal=free
node src/replay.mjs unchanged --apply=true
node src/replay.mjs /path/to/exported-session.json
```

`npm run import` downloads the public kit and parent contract, verifies the manifest and **refuses** to replace an existing original with different bytes. It does not recrawl the six URLs. [Import provenance](data/provenance.json) records the actual import time, source URLs and hashes.

## What checks mean / Portée des contrôles

1. Deterministic facts: empty fields, recognised template variables, exact duplicates, lock state and version combination.
2. Heuristic flags: **the published extractor's exact algorithm**, normalised word-bigram set Jaccard at **0.72**, and explicitly limited lexical cues for free text.
3. Human review: consistency, intent, completeness and unevaluated claims. Known fixture claims are compared with structured facts, not inferred by word presence. A missing fact does not prove a false claim; “not free” is not evidence of “free”.

No global SEO score, automatic editorial validation, CTR claim or ranking prediction. Lengths are indicative. [Google title links](https://developers.google.com/search/docs/appearance/title-link) may use multiple sources; [snippets](https://developers.google.com/search/docs/appearance/snippet) may come from page content. Supplied tags do not guarantee display.

Similarity edge cases: one word creates a singleton; two empty sets yield 1; one empty set yields 0. Repeated bigrams collapse, accents remain distinct. Exact title equality is checked first. The published `plain` cleanup and entity decoding are retained exactly. This is not a language-independent semantic model or a cannibalisation detector.

## Versioned decisions / Décisions versionnées

Controls, visitor decision, lock, applied value and versions are separate. Explicit simulated approval binds **evidence + proposal + rules + scenario version + content language**. Editing title, description, evidence or rules invalidates it for the new combination. Locking prevents overwriting, not staleness. Rejecting or requesting evidence preserves the existing value. A valid unchanged replay returns `no_change` without a new editorial version.

Cases C, D and E include clearly identified fictional preconditions. No approval is attributed to Bertrand Morel or any invented real reviewer. Visitor actions have real local timestamps, with actor `visitor_simulation`, not a fabricated identity.

## Fingerprints and export / Empreintes et export

Historical `source_hash` is SHA-256 of `[title, description, h1, canonical].join('\n')`, UTF-8. **It is not full HTML.** A body paragraph or price change can leave this hash unchanged.

The separate scenario evidence hash covers `{scenario, scenarioVersion, locale, evidence}` using recursively sorted object keys, preserved array order, JSON string escaping, UTF-8 and SHA-256. Evidence includes text, structured facts, unknowns and any condition or compared pages. Proposal and approval-combination hashes are distinct. See [reproduction](docs/REPRODUCTION.md).

JSON preserves exact inputs, controls, state, history and provenance, explicitly as `educational_simulation`. It uses its **own session schema identity**, not the [parent recommendation contract](originals/parent-contract.schema.json). We do not claim parent-contract validation.

CSV follows the original review-template columns. It prefixes spreadsheet-dangerous cells with `'`; exact text remains in JSON. `source_hash`, `output_hash`, provider, model, prompt, generation time and reviewer fields stay empty when not actually known. `human_decision` is prefixed `simulation:`; `batch_id` is `fictional:<case>:<version>`. These deliberate simulation markers mean the CSV is a pedagogical adaptation, not an approved operational review record.

Share links contain only public scenario ID, documented evidence/proposal variant IDs, content language and version. They exclude free text, visitor approvals, history and reasons. An edited session can be exported, not silently embedded in a URL.

## Files

`originals/`: unchanged public kit + separately saved parent contract. `data/`: import provenance and derived bilingual scenario catalogue. `lab/`: current Edikka modules, two readings and 1.1 scenarios. `src/`: historical 1.0 engine, archive verification, comparison and static generator. `dist/`: generated evidence pages, download and checksums. The website template and branding remain on Edikka. Tests are independent of the DOM.

## Verification and limits

See [historical verification record (1 October)](docs/TESTING.md), [reproduction](docs/REPRODUCTION.md) and [changelog](CHANGELOG.md). No screen-reader testing or broad WCAG certification is implied. Passing checks does not prove truth or publication readiness.

## Sources and licences

[Edikka kit and library](https://www.edikka.com/bibliotheque#instrument-metadata-review-kit) · [article FR](https://www.edikka.com/insights/ia-automatisation-web/automatiser-meta-title-description) · [article EN](https://www.edikka.com/en/insights/ai-web-automation/automating-meta-titles-descriptions).

Original kit and December snapshot © Edikka, **CC BY 4.0**; preserve [original licence](originals/LICENSE.txt). The licence text still says 1.0.0; the manifest declares 1.0.2, and originals are not rewritten to conceal that difference. New demonstration code and fictional scenarios: **MIT**, see [LICENSE](LICENSE). Cite Bertrand Morel / Edikka for imported data, with kit version and access date from provenance.

[Contribuer / Contributing](CONTRIBUTING.md) · [Toutes les démonstrations / All experiments](https://edikkaweb.github.io/)

La détection automatique de GitHub peut afficher « Other » : le fichier LICENSE conserve les exclusions des archives, composants tiers et marques. Le code original reste sous MIT dans le périmètre indiqué. / GitHub may show “Other”; the existing licence scopes and exclusions remain authoritative.
