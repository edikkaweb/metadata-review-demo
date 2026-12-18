import { question } from "./questions.mjs";
import { canonical } from "./core.mjs";
import { scenarios, sourceLabels } from "./scenarios.mjs";
import { controls, definition, evidence, approvalCurrent } from "./engine.mjs";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const pair = (l, f, e) => (l === "en" ? e : f);
const label = (l, id) =>
  pair(
    l,
    {
      pending_review: "Revue à effectuer",
      approved: "Approbation simulée",
      review_required: "Nouvelle revue nécessaire",
      kept_existing: "Existant conservé",
      rejected: "Proposition refusée",
      evidence_requested: "Preuve demandée",
      idle: "Aucune application",
      no_change: "Rien à appliquer, valeur conservée",
      locked_preserved: "Verrou respecté · existant conservé",
      human_review_required: "Revue requise · existant conservé",
      applied_in_simulation: "Appliqué dans la simulation",
      proposal_changed: "Proposition modifiée",
      evidence_changed: "Preuve modifiée",
      rules_changed: "Règles modifiées",
      approved_in_simulation: "Approbation simulée consignée",
      existing_preserved: "Existant conservé",
      proposal_rejected_existing_preserved:
        "Proposition refusée · existant conservé",
      evidence_requested_existing_preserved:
        "Preuve demandée · existant conservé",
      unlocked: "Verrou levé",
      locked: "Verrou posé",
    }[id] || id,
    {
      pending_review: "Editorial review needed",
      approved: "Simulated approval",
      review_required: "New review needed",
      kept_existing: "Existing value retained",
      rejected: "Proposal rejected",
      evidence_requested: "Evidence requested",
      idle: "Nothing applied",
      no_change: "Nothing to apply, value retained",
      locked_preserved: "Lock respected · existing value retained",
      human_review_required: "Review needed · existing value retained",
      applied_in_simulation: "Applied within the simulation",
      proposal_changed: "Proposal changed",
      evidence_changed: "Evidence changed",
      rules_changed: "Rules changed",
      approved_in_simulation: "Simulated approval recorded",
      existing_preserved: "Existing value retained",
      proposal_rejected_existing_preserved:
        "Proposal rejected · existing value retained",
      evidence_requested_existing_preserved:
        "Evidence requested · existing value retained",
      unlocked: "Unlocked",
      locked: "Locked",
    }[id] || id,
  );
export function ruleText(r, l) {
  const t = (f, e) => pair(l, f, e),
    field =
      r.field === "description"
        ? "Meta description"
        : r.field === "title"
          ? t("Titre", "Title")
          : t("Les deux champs", "Both fields");
  const result = {
    field_present: [
      t("Champ renseigné", "Field present"),
      r.status === "block"
        ? t("Le champ est vide.", "The field is empty.")
        : t(
            `${r.length} caractères (repère indicatif).`,
            `${r.length} characters (indicative only).`,
          ),
      t(
        "Aucune longueur ne garantit l’affichage dans Google.",
        "No character length guarantees display in Google.",
      ),
    ],
    template_variables: [
      t("Variables non remplacées", "Unresolved variables"),
      r.status === "block"
        ? t("Variable non remplacée : ", "Unresolved variable: ") +
          (r.terms || []).join(", ")
        : t(
            "Aucune variable détectée par les motifs documentés.",
            "No variable matched the documented patterns.",
          ),
      t(
        "Ce contrôle ne reconnaît pas tous les langages de template.",
        "This check does not recognise every template language.",
      ),
    ],
    claim_unverified: [
      t("Preuve manquante", "Missing evidence"),
      t(
        `« ${r.term} » : le fait n’est pas documenté.`,
        `“${r.term}”: the fact is not documented.`,
      ),
      t(
        "Absence de preuve disponible ≠ preuve de fausseté.",
        "Missing available evidence ≠ proof that the claim is false.",
      ),
    ],
    claim_supported: [
      t("Fait documenté dans ce scénario", "Fact documented in this scenario"),
      t(
        `« ${r.term} » correspond au fait structuré.`,
        `“${r.term}” matches the structured fact.`,
      ),
      t(
        "Ce contrôle porte sur cette formulation précise.",
        "This check covers this exact wording.",
      ),
    ],
    claim_contradicted: [
      t("Contradiction dans les preuves", "Contradictory evidence"),
      t(
        `La source contredit « ${r.term} ». ${r.fact === "free" ? "L’audit est payant." : "Le rapport est livré sous " + r.observed + " heures."}`,
        `The source contradicts “${r.term}”. ${r.fact === "free" ? "The audit has a fee." : "The report is due within " + r.observed + " hours."}`,
      ),
      t(
        "Conclusion limitée aux faits structurés de cet exercice fictif.",
        "Conclusion limited to this fictional exercise’s structured facts.",
      ),
    ],
    lexical_hint: [
      t("Termes à examiner", "Terms to examine"),
      (r.terms || []).join(" · "),
      t(
        "Repérage lexical seulement : « non gratuit » contient « gratuit ». Aucun verdict de vérité.",
        "Lexical cue only: “not free” contains “free”. No truth verdict.",
      ),
    ],
    free_text_not_evaluated: [
      t("Texte libre non vérifié", "Free text not verified"),
      t(
        "La véracité et la complétude de ce texte restent à examiner.",
        "The truth and completeness of this text still need review.",
      ),
      t(
        "Le moteur ne comprend pas universellement une phrase ; même sans alerte lexicale, il ne la valide pas.",
        "The engine cannot universally understand a sentence; absence of lexical flags does not validate it.",
      ),
    ],
    title_similarity: [
      t("Titres proches", "Similar titles"),
      t(
        `Ressemblance de ${Math.round(r.score * 100)} % (seuil de 72 %). Comparez les intentions.`,
        `${Math.round(r.score * 100)}% similarity (72% threshold). Compare intent.`,
      ),
      t(
        "Une proximité n’est pas une preuve de cannibalisation.",
        "Similarity is not evidence of cannibalisation.",
      ),
    ],
    exact_title_duplicate: [
      t("Doublon exact", "Exact duplicate"),
      t("Les deux titres sont identiques.", "The two titles are identical."),
      t(
        "Le constat textuel ne démontre aucun effet SEO.",
        "This textual fact establishes no SEO effect.",
      ),
    ],
    manual_lock: [
      t("Valeur protégée", "Protected value"),
      t(
        "Une application conserve la valeur verrouillée.",
        "Applying a proposal preserves the locked value.",
      ),
      t(
        "Le verrou n’empêche pas les preuves de devenir obsolètes.",
        "A lock does not prevent evidence from becoming outdated.",
      ),
    ],
    version_changed: [
      t("Combinaison modifiée", "Combination changed"),
      t(
        "Les preuves, la proposition ou les règles diffèrent de la décision enregistrée.",
        "Evidence, proposal or rules differ from the recorded decision.",
      ),
      t(
        "Une différence exige un examen ; elle ne prouve pas automatiquement une erreur.",
        "A difference requires review; it does not automatically prove an error.",
      ),
    ],
    editorial_review: [
      t("Décision éditoriale distincte", "Separate editorial decision"),
      r.status === "simulated_approval"
        ? t(
            "Le visiteur, ou le cas fictif initial, a approuvé cette combinaison dans la simulation.",
            "The visitor, or initial fictional fixture, approved this combination in the simulation.",
          )
        : t(
            "La cohérence, la pertinence et les points non évalués demandent une revue humaine.",
            "Consistency, relevance and unevaluated points require human review.",
          ),
      t(
        "Les contrôles réussis ne donnent jamais une autorisation de publication.",
        "Passing checks never grants permission to publish.",
      ),
    ],
  };
  return {
    field,
    title: result[r.rule]?.[0] || r.rule,
    text: result[r.rule]?.[1] || "",
    limit: result[r.rule]?.[2] || "",
  };
}
const translate = (l) => (fr, en) => pair(l, fr, en);
const action = (id, text, secondary = true) =>
  `<button type="button" data-action="${id}"${secondary ? ' class="secondary"' : ""}>${text}</button>`;
const identical = (a, b) => canonical(a) === canonical(b);
function problems(rs) {
  // Quote the title when both fields express the same fact. Keep field checks intact.
  const byFact = new Map();
  for (const r of rs) {
    if (r.rule !== "claim_unverified" && r.rule !== "claim_contradicted")
      continue;
    if (r.field === "title" || !byFact.has(r.fact)) byFact.set(r.fact, r);
  }
  return [...byFact.values()];
}
const terms = (issues, l) =>
  issues
    .map((r) => (l === "fr" ? `« ${esc(r.term)} »` : `“${esc(r.term)}”`))
    .join(pair(l, " et ", " and "));

export function checksHTML(s, l, rs = controls(s)) {
  const t = translate(l);
  const groups = [
    ["deterministic", t("Contrôles automatiques", "Automatic checks")],
    ["heuristic", t("Indices à examiner", "Clues to review")],
    ["human", t("Revue humaine", "Human review")],
  ];
  return (
    groups
      .map(([group, name]) => {
        const rows = rs.filter((r) => r.category === group);
        return `<details name="lab-rules" class="rule"><summary><span>${name}</span><span class="mr-count">${String(rows.length).padStart(2, "0")}</span></summary>
      ${
        rows.length
          ? rows
              .map((r) => {
                const m = ruleText(r, l);
                return `<div class="mr-fact"><strong>${esc(m.title)} · ${m.field}</strong>
          <p>${esc(m.text)} ${esc(m.limit)}</p></div>`;
              })
              .join("")
          : `<p>${t("Aucune ressemblance signalée dans les comparaisons disponibles.", "No similarities flagged in the available comparisons.")}</p>`
      }
    </details>`;
      })
      .join("") +
    `<details name="lab-rules"><summary>${t("Détail technique", "Technical details")}</summary><pre>${esc(JSON.stringify({ source: evidence(s), controls: rs }, null, 2))}</pre></details>`
  );
}

// A simulated approval can be used to explore an unsafe decision.
// Highlight the application action only when the evidence supports this path.
export function suggestApply(s, rs = controls(s)) {
  return (
    approvalCurrent(s) &&
    !s.lock &&
    !problems(rs).length &&
    !rs.some((r) => r.status === "not_evaluated" || r.status === "block")
  );
}

export function verdictHTML(s, l, rs = controls(s)) {
  const t = translate(l),
    approved = approvalCurrent(s),
    issues = problems(rs);
  const freeText = rs.some((r) => r.status === "not_evaluated");
  const score = rs.find((r) => r.rule === "title_similarity");
  const notes = [];
  if (s.lastAction === "applied_in_simulation")
    notes.push(
      t(
        `Version ${s.editorialVersion} appliquée dans la simulation.`,
        `Version ${s.editorialVersion} applied in the simulation.`,
      ),
    );
  else if (
    ["no_change", "human_review_required", "locked_preserved"].includes(
      s.lastAction,
    )
  )
    notes.push(label(l, s.lastAction) + ".");
  if (rs.some((r) => r.status === "block"))
    notes.push(
      t(
        "Remplissez les deux champs et remplacez les variables avant d’approuver.",
        "Fill in both fields and replace any variables before approval.",
      ),
    );
  if (s.decision.kind === "review_required") {
    notes.push(
      s.decision.previousKind === "approved"
        ? t(
            "L’approbation ne tient plus. Elle couvrait le texte, la source et les règles exactes de votre revue.",
            "Approval no longer applies. It covered the exact wording, evidence and rules at review time.",
          )
        : t(
            "Relisez la proposition avant de prendre une nouvelle décision.",
            "Review the proposal again before making a new decision.",
          ),
    );
  } else if (
    approved &&
    ["proposal_changed", "evidence_changed", "rules_changed"].includes(
      s.lastAction,
    )
  )
    notes.push(
      t(
        "La version approuvée est rétablie. Le texte, la source et les règles correspondent de nouveau.",
        "Approval applies again. The text, source and rules match the approved version exactly.",
      ),
    );
  if (issues.length) {
    const words = terms(issues, l);
    if (approved)
      notes.push(
        t(
          `Vous avez approuvé ${words} sans preuve suffisante. Demandez un justificatif ou refusez la proposition.`,
          `You approved ${words} without sufficient evidence. Ask for evidence or reject the proposal.`,
        ),
      );
    const contradictions = issues.filter(
      (r) => r.rule === "claim_contradicted",
    );
    if (contradictions.length)
      notes.push(contradictions.map((r) => ruleText(r, l).text).join(" "));
    const missing = terms(
      issues.filter((r) => r.rule === "claim_unverified"),
      l,
    );
    if (missing && !approved)
      notes.push(
        t(
          `La source ne confirme pas ${missing}.`,
          `The source does not support ${missing}.`,
        ),
      );
  }
  if (freeText)
    notes.push(
      t(
        "Texte libre. Vérifiez vous-même les faits, même si les contrôles techniques passent.",
        "Custom wording. Check the facts yourself even if the technical checks pass.",
      ),
    );
  if (score) notes.push(ruleText(score, l).text);
  if (rs.some((r) => r.rule === "exact_title_duplicate"))
    notes.push(
      t(
        "Une autre page porte exactement ce titre.",
        "Another page has exactly this title.",
      ),
    );
  if (s.lock) {
    const retained = problems(controls({ ...s, proposal: s.current }));
    if (retained.length)
      notes.push(
        t(
          `Attention, le texte verrouillé contient toujours ${terms(retained, l)}. Vérifiez aussi cette version.`,
          `The locked text still contains ${terms(retained, l)}. Review this version too.`,
        ),
      );
    else
      notes.push(
        t(
          "Le verrou empêche de remplacer le texte conservé.",
          "The lock prevents changes to the retained text.",
        ),
      );
  }
  if (s.scenario === "changed" && s.source === "cosmetic")
    notes.push(
      t(
        "Un synonyme a changé l’empreinte de la source. Le tarif et le délai restent identiques.",
        "A synonym changed the source fingerprint. The price and delivery time stayed the same.",
      ),
    );
  if (suggestApply(s, rs) && !identical(s.proposal, s.current))
    notes.push(
      t(
        "Simulez l’application pour remplacer le titre conservé.",
        "Apply the proposal in the simulation to replace the retained title.",
      ),
    );
  if (
    s.scenario === "promise" &&
    s.source === "base" &&
    s.lastAction === "proposal_changed" &&
    s.decision.kind === "pending_review" &&
    s.proposal.title === definition(s).proposals.corrected.title &&
    s.proposal.description === definition(s).proposals.corrected.description
  )
    notes.push(
      t(
        "Les promesses ont été retirées. Expliquez pourquoi, puis approuvez et simulez l’application.",
        "Both claims have been removed. Explain why, approve the text and try applying it.",
      ),
    );
  if (!notes.length && s.decision.kind === "pending_review")
    notes.push(
      t(
        "Relisez les deux champs, puis expliquez votre décision.",
        "Read both fields and explain your decision.",
      ),
    );
  return `<strong>${label(l, s.decision.kind)}</strong> ${notes.join(" ")}`;
}

export function stateHTML(s, l) {
  const t = translate(l);
  return `<span class="mr-legend">${t("Titre conservé", "Retained title")} · V${s.editorialVersion}${s.lock ? t(" · Verrouillé", " · Locked") : ""}</span>
    <strong lang="${s.locale}" id="retained-title">${esc(s.current.title)}</strong>
    <p lang="${s.locale}">${esc(s.current.description)}</p>`;
}
export function historyHTML(s, l) {
  const t = translate(l);
  return `<p>${t("Révision de la proposition", "Proposal revision")} ${s.proposalVersion} · ${t("Règles", "Rules")} ${esc(s.rules)}</p>
    ${s.decision.actor === "documented_fixture" ? `<p>${t("La validation initiale fait partie du scénario fictif.", "The initial approval is part of the fictional scenario.")}</p>` : ""}
    ${
      s.history.length
        ? `<ol start="${Math.max(1, s.history.length - 29)}">${s.history
            .slice(-30)
            .map(
              (h) =>
                `<li>${esc(label(l, h.action))}${h.reason ? " — " + esc(h.reason) : ""} <time datetime="${esc(h.at)}">${esc(h.at.slice(11, 19))} UTC</time></li>`,
            )
            .join("")}</ol>`
        : ""
    }
    ${s.history.length > 30 ? `<p>${t("Les 30 dernières actions sont affichées. Le JSON contient tout l’historique.", "Showing the last 30 actions. The JSON contains the full history.")}</p>` : ""}`;
}

export function questionIntro(q, guided = false) {
  const [title, brand] = q.title.split(" | ");
  let quote = esc(title);
  for (const word of q.marks || [])
    quote = quote.replace(esc(word), `<mark>${esc(word)}</mark>`);
  return `<div class="mr-source"${guided ? ' id="mr-question-source"' : ""}>
    <div><span class="mr-legend">${esc(q.sourceLabel)}</span>
    ${q.otherTitle ? `<strong>${esc(q.otherTitle)}</strong>` : ""}
    <p>${esc(q.source)}</p></div>
  </div>
  <div class="mr-slip"${guided ? ' id="mr-question-title"' : ""}>
    <span class="mr-legend">${esc(q.titleLabel)}</span>
    <blockquote class="mr-title">${quote}${brand ? ` <span>| ${esc(brand)}</span>` : ""}</blockquote>
  </div>`;
}

function quizHTML(q, l) {
  const t = translate(l);
  return `<div id="mr-quiz"${q.options.every(([label]) => label.length <= 13) ? ` class="mr-brief"` : ""}>
    ${questionIntro(q, true)}
    <div class="mr-question">
      <span class="mr-legend">01 / ${q.trial ? "03" : "04"} · ${t("Comparer", "Compare")}</span>
      <h3><span id="mr-ask">${esc(q.ask)}</span></h3>
      <div class="mr-buttons mr-options" role="group" aria-labelledby="mr-ask">
        ${q.options.map(([x], i) => `<button type="button" class="secondary" aria-pressed="false" data-answer="${i}">${esc(x)}</button>`).join("")}
      </div>
      <p id="mr-feedback" hidden></p>
    </div>
  </div>`;
}

// The two language editions and the fallback use the same observed values.
export function variantHeading(second, l) {
  const t = translate(l);
  return second
    ? t(
        "Variante 2 · Seuls les mots changent",
        "Variant 2 · Only the wording changes",
      )
    : t("Variante 1 · Les faits changent", "Variant 1 · The facts change");
}
export function comparisonHTML(s, l) {
  const t = translate(l);
  const original = definition(s).existing;
  const row = (name, old, value) =>
    `<div><dt>${name}</dt><dd>${esc(old)}</dd>${old === value ? "" : `<dd>${esc(value)}</dd>`}</div>`;
  const count = s.history.length;
  const identical =
    original.title === s.current.title &&
    original.description === s.current.description;
  return `<div class="mr-compare">
  <span class="mr-legend">${identical ? t("Textes identiques avant et après", "Same text before and after") : t("Avant et après", "Before and after")}</span>
  <dl>${row(t("Titre", "Title"), original.title, s.current.title)}${row(t("Meta description", "Meta description"), original.description, s.current.description)}</dl>
  <table>
    <caption class="sr-only">${t("Version et historique du cas E", "Version and history for case E")}</caption>
    <thead><tr><th scope="col">${t("Suivi", "Record")}</th><th scope="col">${t("Avant", "Before")}</th><th scope="col">${t("Après", "After")}</th></tr></thead>
    <tbody><tr><th scope="row">Version</th><td>V1</td><td>V${s.editorialVersion}</td></tr>
    <tr><th scope="row">${t("Essais", "Attempts")}</th><td>0</td><td>${count}</td></tr></tbody>
  </table></div>`;
}

const onward = (t) => `<div class="mr-buttons" id="mr-onward" hidden>
<button type="button" id="mr-next" aria-describedby="mr-count">${t("Cas suivant", "Next case")}</button><span class="fine" id="mr-count"></span></div>`;
function trialHTML(q, id, l) {
  const t = translate(l);
  return `<div id="mr-trial">
   <span class="mr-legend">${t("02 / 03 · Vérifier dans la simulation", "02 / 03 · Check in the simulation")}</span>
   <div class="mr-buttons">
     <button type="button" id="mr-run">${esc(q.trial)}</button>
     <button type="button" class="secondary" id="mr-open">${id === "changed" ? t("Voir la version d’origine", "View original version") : t("Ouvrir l’éditeur", "Open editor")}</button>
   </div>
   <div id="mr-result" role="group" aria-labelledby="mr-stage" hidden>
     <span id="mr-stage" class="mr-legend">${t("03 / 03 · Résultat", "03 / 03 · Result")}</span>
     ${id === "changed" ? `<span class="mr-legend mr-variant">${variantHeading(false, l)}</span>` : ""}
     <p id="mr-first-try" hidden></p>
     ${id === "changed" ? `<span class="mr-legend mr-variant" id="mr-variant" hidden>${variantHeading(true, l)}</span>` : ""}
     <p id="mr-observation"></p>
     <strong id="mr-observed-title" hidden></strong>
     <div id="mr-detail"></div>
     <p id="mr-takeaway">${esc(q.lesson)}</p>
     ${onward(t)}
   </div>
 </div>`;
}

const instructions = (l) => {
  const t = translate(l);
  return {
    promise: t(
      "Vérifiez le prix et le délai dans les deux champs.",
      "Check the price and delivery time in both fields.",
    ),
    similar: t(
      "Comparez les deux offres. Un titre proche suffit-il à prouver que les pages se concurrencent ?",
      "Compare the two offers. Can similar titles alone prove the pages compete?",
    ),
    locked: t(
      "Simulez l’application. Quel titre le verrou protège-t-il ?",
      "Try applying the proposal. Which title does the lock protect?",
    ),
    changed: t(
      "Changez la source du titre approuvé, puis essayez le simple ajout d’un synonyme.",
      "Change the source for the approved title, then try adding just a synonym.",
    ),
    unchanged: t(
      "Simulez deux fois l’application. Le numéro de version change-t-il ?",
      "Apply the proposal twice. Does the version number change?",
    ),
  };
};

export function instruction(s, l) {
  const d = definition(s),
    t = translate(l);
  if (s.scenario === "changed") {
    if (s.source !== d.defaultSource)
      return t(
        "La source a changé. Vérifiez le prix et le délai, puis rétablissez la source initiale.",
        "The source changed. Check the price and timing, then restore the original source.",
      );
    if (!approvalCurrent(s))
      return t(
        "Comparez le texte à la source initiale. Vérifiez le motif de la dernière décision.",
        "Compare the wording with the original source. Check the reason for the last decision.",
      );
  }
  if (s.scenario === "locked" && !s.lock)
    return t(
      "Verrou levé. Vérifiez si la proposition a aussi été approuvée.",
      "Lock released. Check whether the proposal has also been approved.",
    );
  return instructions(l)[s.scenario];
}
export function workspaceHTML(s, l, guided = false) {
  const d = definition(s),
    source = evidence(s),
    t = translate(l);
  const nav = [
    t("Promesse", "Claim"),
    t("Proximité", "Similarity"),
    t("Verrou", "Lock"),
    t("Preuve", "Evidence"),
    t("Version", "Version"),
  ];
  const heading = instruction(s, l);
  const quiz = guided ? question(s, l) : null;
  const caseNav = `<div class="case-nav" role="group" aria-label="${t("Cinq cas fictifs", "Five fictional cases")}">
    ${scenarios(l)
      .map(
        (x, i) =>
          `<button type="button" class="secondary" data-case="${x.id}" aria-pressed="${x.id === s.scenario}" aria-label="${"ABCDE"[i]} · ${nav[i]}"><span>${"ABCDE"[i]}</span><span>${nav[i]}</span></button>`,
      )
      .join("")}
  </div>`;
  if (quiz?.trial)
    return `${caseNav}${quizHTML(quiz, l)}
    <div id="mr-editor" hidden>${trialHTML(quiz, s.scenario, l)}</div>`;
  const sourceChoice =
    Object.keys(d.sources).length > 1
      ? `<div class="mr-source-choice"><label for="source-variant">${t("Changer la source", "Change the source")}</label>
    <select id="source-variant">${Object.keys(d.sources)
      .map(
        (k) =>
          `<option value="${k}"${k === s.source ? " selected" : ""}>${esc(sourceLabels[k][l])}</option>`,
      )
      .join("")}</select></div>`
      : "";
  return `${caseNav}
  ${
    quiz
      ? quizHTML(quiz, l)
      : `  <div class="mr-source">
    <div><span class="mr-legend"><span class="mr-mobile-case">${nav[scenarios(l).findIndex((x) => x.id === s.scenario)]} / </span>${t("Source · Atelier Orbe", "Source · Atelier Orbe")}</span>
    <p lang="${s.locale}">${esc(source.text)}</p></div>
    ${source.otherPages ? source.otherPages.map((p) => `<div lang="${s.locale}"><strong>${esc(p.title)}</strong><p>${esc(p.content)}</p></div>`).join("") : ""}
    ${sourceChoice}
  </div>
<p class="mr-instruction">${heading}</p>`
  }
  <div id="mr-editor"${guided ? " hidden" : ""}>
    ${guided ? `<p class="mr-legend">${t("02 / 04 · Corriger le titre et la description", "02 / 04 · Edit the title and description")}</p>` : ""}
    <label for="proposal-title">${t("Titre proposé", "Proposed title")} <code>&lt;title&gt;</code></label>
    <textarea id="proposal-title" lang="${s.locale}" rows="2" maxlength="2000">${esc(s.proposal.title)}</textarea>
    <label for="proposal-description">${t("Meta description proposée", "Proposed meta description")}</label>
    <textarea id="proposal-description" lang="${s.locale}" rows="3" maxlength="2000">${esc(s.proposal.description)}</textarea>
    <div class="mr-buttons mr-presets">
      ${s.scenario !== "unchanged" ? `<button type="button" data-preset="corrected">${s.scenario === "promise" ? t("Retirer les deux promesses", "Remove both claims") : s.scenario === "similar" ? t("Préciser le service", "Specify the service") : t("Reprendre le titre neutre", "Use the neutral title")}</button>` : ""}
      ${d.proposals.free ? `<button type="button" class="secondary" data-preset="free">${t("Garder « gratuit » seul", "Keep “free” only")}</button>` : ""}
      <button type="button" class="secondary" data-preset="initial">${t("Proposition initiale", "Initial proposal")}</button>
    </div>
    <div class="mr-decision">
      ${guided ? `<p class="mr-legend">${t("03 / 04 · Décider", "03 / 04 · Decide")}</p>` : ""}
      <div id="verdict">${verdictHTML(s, l)}</div>
      <label for="reason">${t("Motif de la décision", "Reason for your decision")}</label>
      <p id="mr-help" class="fine">${t("Obligatoire pour approuver, refuser, demander une preuve ou lever le verrou.", "Required to approve, reject, request evidence or unlock.")}</p>
      <input id="reason" type="text" aria-describedby="mr-help" maxlength="800" autocomplete="off">
      <p id="mr-error" role="alert" hidden></p>
      <div class="mr-buttons mr-choices">
        ${action("approve", t("Approuver", "Approve"), approvalCurrent(s))}
        ${action("apply", t("Simuler l’application", "Simulate applying"), !suggestApply(s))}
        ${action("request", t("Demander une preuve", "Request evidence"))}
        ${action("reject", t("Refuser", "Reject"))}
        ${action("keep", t("Conserver l’existant", "Keep existing"))}
      </div>
      <div id="state-panel">${stateHTML(s, l)}</div>
      <div id="mr-change" hidden>
        <p class="mr-legend">${t("04 / 04 · Vérifier l’approbation", "04 / 04 · Test the approval")}</p>
        <strong id="mr-revision" lang="${s.locale}"></strong>
        <p id="mr-change-note"></p>
        <button type="button" id="mr-edit">${t("Changer un mot", "Change one word")}</button>
        ${guided ? onward(t) : ""}
      </div>
      <div class="mr-buttons">
        <button id="lock-action" type="button" data-action="${s.lock ? "unlock" : "lock"}" class="secondary">${s.lock ? t("Lever le verrou", "Unlock") : t("Verrouiller la valeur", "Lock value")}</button>
        ${action("reset", t("Recommencer ce cas", "Restart case"))}
      </div>
    </div>
    ${guided ? sourceChoice : ""}
    <details name="mr-note"><summary>${t("Comprendre ce cas", "How this case works")}</summary><p>${esc(scenarios(l).find((x) => x.id === s.scenario).explanation)}</p></details>
    <details name="mr-note"><summary>${t("Historique local", "Local history")}</summary><div id="history">${historyHTML(s, l)}</div></details>
  </div>
  <div id="checks">${checksHTML(s, l)}</div>`;
}

export function summaryHTML(answers, l) {
  const t = translate(l);
  const lessons = [
    t(
      [
        "Vérifier la promesse",
        "En A, la source ne précise ni le prix ni le délai. Demandez une preuve avant de les annoncer. En D, les nouvelles conditions contredisent le titre. Corrigez-le.",
      ],
      [
        "Check the claim",
        "In A, the source gives no price or deadline. Ask for evidence before making either claim. In D, the new terms contradict the title. Correct it.",
      ],
    ),
    t(
      [
        "Distinguer les offres",
        "À Lyon, la restitution se fait chez le client. L’offre nationale prévoit une réunion à distance. Le score de ressemblance ne suffit pas pour décider.",
      ],
      [
        "Tell the offers apart",
        "The Lyon meeting takes place at the client’s office. The national service is remote. Similarity alone cannot tell you whether the offers overlap.",
      ],
    ),
    t(
      [
        "Respecter le verrou",
        "Le titre actuel reste en place. Lever le verrou et approuver un nouveau texte sont deux décisions distinctes.",
      ],
      [
        "Respect the lock",
        "The current title stays. Unlocking it and approving a replacement are separate decisions.",
      ],
    ),
    t(
      [
        "Relire la source",
        "Les nouvelles conditions changent le prix et le délai. Dans la seconde variante, seul un synonyme est ajouté. Les deux sources sont à relire.",
      ],
      [
        "Recheck the source",
        "The new terms change both price and timing. In the second variant, a synonym alone triggers another review.",
      ],
    ),
    t(
      [
        "Suivre la version",
        "Deux essais figurent dans l’historique. Le titre et la description restent identiques, donc la version reste V1.",
      ],
      [
        "Track the version",
        "The history records two attempts. The title and description are unchanged, so the version stays at V1.",
      ],
    ),
  ];
  const revisitCases = [];
  const rows = scenarios(l)
    .map(({ id }, i) => {
      const { first, last } = answers.get(id);
      const q = question({ scenario: id, locale: l }, l);
      const revisit = last !== q.correct;
      const status = revisit
        ? t("À revoir", "Revisit")
        : first !== q.correct
          ? t("Choix rectifié", "Corrected")
          : t("Juste dès le départ", "Right first time");
      const [heading, lesson] = lessons[i];
      const letter = "ABCDE"[i];
      if (revisit) revisitCases.push(letter);
      return `<li data-outcome="${revisit ? "review" : first !== q.correct ? "corrected" : "right"}">
      <div class="mr-review-head"><h4>${letter} · ${heading}</h4><span class="mr-legend">${status}</span></div>
      <dl><div><dt>${t("Premier choix", "First choice")}</dt><dd>${esc(q.options[first][0])}</dd></div>
      ${first === last ? "" : `<div><dt>${t("Dernier choix", "Latest choice")}</dt><dd>${esc(q.options[last][0])}</dd></div>`}
      ${revisit ? `<div><dt>${t("Réponse attendue", "Expected answer")}</dt><dd>${esc(q.options[q.correct][0])}</dd></div>` : ""}</dl>
      <p>${lesson}</p>
      ${revisit || first !== q.correct ? `<button type="button" class="secondary" data-retry="${id}">${t("Reprendre le cas", "Retry case")} ${letter}</button>` : ""}
    </li>`;
    })
    .join("");
  const list = new Intl.ListFormat(l).format(revisitCases);
  const focus = revisitCases.length
    ? t(
        `Revenez sur ${revisitCases.length === 1 ? "le cas" : "les cas"} ${list} pour vérifier votre raisonnement.`,
        `Revisit ${revisitCases.length === 1 ? "case" : "cases"} ${list} to check your reasoning.`,
      )
    : t(
        "Vos dernières réponses sont toutes justes. Voici les cinq vérifications à garder en tête.",
        "Your latest answers are all correct. Here are five checks to remember.",
      );
  return `<span class="mr-legend">${t("Les cinq cas", "All five cases")}</span>
  <h3 id="mr-summary-heading" tabindex="-1" aria-describedby="mr-priority">${t("Votre bilan de relecture", "Your review summary")}</h3>
  <p id="mr-priority">${focus}</p>
  <ol>${rows}</ol>
  <p class="fine">${t("Vos choix restent sur cette page. Si vous la rechargez ou changez de langue, le bilan s’efface.", "Your choices stay on this page. Reloading or switching languages clears your summary.")}</p>
  <button type="button" class="secondary" id="mr-clear">${t("Effacer le bilan et recommencer", "Clear my summary and start over")}</button>`;
}
