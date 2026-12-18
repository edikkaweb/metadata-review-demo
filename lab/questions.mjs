import { similarity } from "./core.mjs";
import {
  definition,
  transition,
  approvalCurrent,
  evidence,
  controls,
} from "./engine.mjs";

// The question describes the original fixture, never a visitor's current draft.
// Choices are [label, feedback]. Only the simulation actions change the session.
export function question(s, lang) {
  const d = definition(s),
    fr = lang === "fr",
    t = (a, b) => (fr ? a : b);
  const title = d.proposals.initial.title;
  switch (d.id) {
    case "promise":
      return {
        sourceLabel: t("Source · Atelier Orbe", "Source · Atelier Orbe"),
        source: d.sources.base.text,
        titleLabel: t("Titre proposé par l’IA", "Proposed AI title"),
        title,
        marks: d.proposals.initial.claims.title.map((c) => c.term),
        ask: t(
          "Que dit la source sur le prix de l’audit ?",
          "What does the source say about the price?",
        ),
        correct: 2,
        options: [
          t(
            [
              "Il est gratuit",
              "Relisez la source. Elle ne promet pas la gratuité. Le prix et le délai de 24 h restent à justifier.",
            ],
            [
              "It’s free",
              "Check the source again. It does not promise a free audit. Both the price and the 24-hour deadline need evidence.",
            ],
          ),
          t(
            [
              "Il est payant",
              "Relisez la source. Rien ne permet de conclure que l’audit est payant ou gratuit.",
            ],
            [
              "There’s a fee",
              "Check the source again. There is no evidence for a fee or a free audit.",
            ],
          ),
          t(
            [
              "Elle ne dit rien du prix",
              "Exact. La source ne donne ni prix ni délai. Cela ne prouve pas que « gratuit » et « 24 h » sont faux. Retirez ces promesses en attendant une preuve.",
            ],
            [
              "No price is given",
              "Correct. The source gives no price or deadline. That doesn’t mean “free” and “24 hours” are false. Remove both claims until you have evidence.",
            ],
          ),
        ],
      };
    case "similar":
      return {
        sourceLabel: t("Titre de la page de Lyon", "Lyon page title"),
        source: d.sources.base.otherPages[0].content,
        otherTitle: d.sources.base.otherPages[0].title,
        titleLabel: t("Titre de la page nationale", "National page title"),
        title,
        ask: t(
          "Qu’est-ce qui distingue les deux offres ?",
          "What sets the two offers apart?",
        ),
        correct: 1,
        options: [
          t(
            [
              "Le prix",
              "Aucun prix n’est indiqué. À Lyon, la restitution se fait chez le client. La prestation nationale se fait à distance.",
            ],
            [
              "Price",
              "Neither page gives a price. The Lyon meeting takes place on site. The national service is remote.",
            ],
          ),
          t(
            [
              "Le lieu",
              "Exact. À Lyon, le rendez-vous a lieu chez le client. La page nationale propose une restitution à distance.",
            ],
            [
              "Location",
              "Correct. The Lyon meeting takes place at the client’s office. The national page offers a remote meeting.",
            ],
          ),
          t(
            [
              "Le délai",
              "Les pages ne donnent aucun délai. C’est le lieu du rendez-vous qui change, chez le client ou à distance.",
            ],
            [
              "Delivery time",
              "Neither page gives a deadline. The difference is where the meeting takes place, on site or remotely.",
            ],
          ),
        ],
        trial: t("Préciser « à distance »", "Add “Remote”"),
        lesson: t(
          "Deux titres proches peuvent répondre à des besoins différents. Lisez les deux offres avant d’approuver.",
          "Similar titles can serve different needs. Read both offers before approving a title.",
        ),
      };
    case "locked":
      return {
        sourceLabel: t("Titre actuel · Verrouillé", "Current title · Locked"),
        source: d.existing.title,
        titleLabel: t("Nouveau titre proposé", "Proposed replacement"),
        title,
        marks: [t("votre site web", "Your website")],
        ask: t(
          "Quel titre reste en place si vous appliquez la proposition ?",
          "Which title stays if you apply the proposal?",
        ),
        correct: 0,
        options: [
          t(
            [
              "Le titre actuel",
              "Exact. Le verrou protège le titre actuel, même si vous tentez de le remplacer.",
            ],
            [
              "Current title",
              "Correct. The lock protects the current title even if you try to replace it.",
            ],
          ),
          t(
            [
              "Le nouveau titre",
              "Le nouveau titre est une proposition. Tant que le verrou est actif, le titre actuel reste en place.",
            ],
            [
              "New title",
              "The new title is a proposal. While the lock is active, the current title stays in place.",
            ],
          ),
          t(
            [
              "Aucun titre",
              "Le verrou empêche le remplacement. Il ne supprime pas le titre actuel.",
            ],
            [
              "Neither title",
              "The lock stops the replacement. It does not erase the current title.",
            ],
          ),
        ],
        trial: t("Tenter le remplacement", "Try replacing the title"),
        lesson: t(
          "Lever le verrou exige un motif. La nouvelle proposition doit encore être approuvée.",
          "Unlocking requires a reason. The new proposal still needs approval.",
        ),
      };
    case "changed":
      return {
        sourceLabel: t(
          "Nouvelles conditions · Atelier Orbe",
          "New terms · Atelier Orbe",
        ),
        source: t(
          `L’audit devient payant. Le rapport est livré sous ${d.sources.material.facts.deliveryHours} heures après réception des accès.`,
          `The audit now has a fee. The report is due within ${d.sources.material.facts.deliveryHours} hours of receiving access.`,
        ),
        titleLabel: t(
          "Titre approuvé avant le changement",
          "Title approved before the change",
        ),
        title,
        marks: d.proposals.initial.claims.title.map((c) => c.term),
        ask: t(
          "Que faut-il revoir dans le titre ?",
          "What needs revising in the title?",
        ),
        correct: 2,
        options: [
          t(
            [
              "Le prix seul",
              "La gratuité a disparu. Le délai a changé aussi, de 24 à 72 heures après réception des accès.",
            ],
            [
              "Price only",
              "The audit now has a fee. The deadline also changed from 24 to 72 hours after access is received.",
            ],
          ),
          t(
            [
              "Le délai seul",
              "Il manque le prix. Le délai passe à 72 heures et l’audit devient payant.",
            ],
            [
              "Timing only",
              "Check the price too. The deadline is now 72 hours and the audit has a fee.",
            ],
          ),
          t(
            [
              "Le prix et le délai",
              "Exact. L’audit est devenu payant et le rapport est livré sous 72 heures après réception des accès.",
            ],
            [
              "Both price and timing",
              "Correct. The audit now has a fee and the report is due within 72 hours of receiving access.",
            ],
          ),
        ],
        trial: t("Tester les nouvelles conditions", "Test the new terms"),
        lesson: t(
          "L’approbation est liée au texte exact de la source. Relisez les deux variantes. Seule la première oblige à corriger le titre.",
          "Approval is tied to the exact source text. Review both variants. Only the first requires a new title.",
        ),
      };
    case "unchanged":
      return {
        sourceLabel: t("Description en place · V1", "Current description · V1"),
        source: d.existing.description,
        titleLabel: t("Titre en place · V1", "Current title · V1"),
        title,
        ask: t(
          "Vous appliquez deux fois ces textes déjà approuvés. Quelle version reste affichée ?",
          "You apply the same approved title and description twice. Which version will you see?",
        ),
        correct: 0,
        options: [
          t(
            [
              "V1",
              "Exact. Le titre et la description restent identiques. La version reste V1.",
            ],
            [
              "V1",
              "Correct. The title and description are unchanged, so the version remains V1.",
            ],
          ),
          t(
            [
              "V2",
              "Une V2 suppose un changement de texte. Même le premier essai conserve V1.",
            ],
            [
              "V2",
              "V2 would require a change to the text. Even the first attempt keeps V1.",
            ],
          ),
          t(
            [
              "V3",
              "Deux essais laissent deux traces dans l’historique. Comme le texte reste identique, la version reste V1.",
            ],
            [
              "V3",
              "Two attempts leave two history entries. The text is identical, so the version stays at V1.",
            ],
          ),
        ],
        trial: t("Appliquer une fois", "Apply once"),
        lesson: t(
          "Seule une modification du texte crée une nouvelle version.",
          "Only a change to the text creates a new version.",
        ),
      };
  }
}

// Run the same transitions as the full editor. The resulting session can be
// inspected, exported or continued without replaying the exercise.
export function tryCase(s, lang) {
  const t = (fr, en) => (lang === "fr" ? fr : en);
  const first = s.history.length === 0;
  let next, result, again;
  switch (s.scenario) {
    case "similar": {
      const other = evidence(s).otherPages[0].title;
      const { score, threshold } = controls(s).find(
        (r) => r.rule === "title_similarity",
      );
      const percentage = (value) =>
        Math.round(value * 100) + (lang === "fr" ? " %" : "%");
      next = transition(s, { type: "preset", id: "corrected" });
      const after = similarity(next.proposal.title, other);
      result = t(
        `Ressemblance des titres : ${percentage(score)} avant, ${percentage(after)} après. Dans le titre national, « à distance » sépare « web » et « méthode ».`,
        `Title similarity fell from ${percentage(score)} to ${percentage(after)}. Adding “Remote” at the start of the national title keeps every original word pair intact.`,
      );
      const detail = t(
        `Sous le seuil de ${percentage(threshold)} de paires de mots communes, le signal disparaît. Cela ne vaut pas approbation. En anglais, « Remote » en tête conserve toutes les paires et le signal reste visible.`,
        `The score is still above ${percentage(threshold)}, so the flag stays. That’s expected, even though the offer is clearer. In French, inserting “à distance” in the middle breaks a word pair and the flag disappears.`,
      );
      return { next, result, detail };
    }
    case "locked":
      next = transition(s, { type: "apply" });
      result = t(
        `Titre conservé · V${next.editorialVersion}. Le verrou a empêché le remplacement.`,
        `Title retained · V${next.editorialVersion}. The lock prevented the change.`,
      );
      break;
    case "changed": {
      next = transition(s, {
        type: "source",
        id: first ? "material" : "cosmetic",
      });
      const facts = evidence(next).facts;
      const status = approvalCurrent(next)
        ? t("Approbation valide.", "Approval valid.")
        : t("Nouvelle relecture nécessaire.", "A fresh review is needed.");
      result = first
        ? t(
            `Audit payant, rapport sous ${facts.deliveryHours} h après réception des accès. Le titre contredit ces deux conditions. ${status}`,
            `There is a fee and the report is due within ${facts.deliveryHours} hours of receiving access. The title contradicts both terms. ${status}`,
          )
        : t(
            `À la source d’origine, on ajoute « réunion de synthèse » comme synonyme de « réunion de restitution ». L’audit reste gratuit et le rapport est dû sous ${facts.deliveryHours} h après réception des accès. ${status}`,
            `The original source now also calls the “review meeting” a “summary meeting”. The audit is still free and the report is due within ${facts.deliveryHours} hours of receiving access. ${status}`,
          );
      if (first)
        again = t("Tester un simple synonyme", "Try adding just a synonym");
      break;
    }
    case "unchanged":
      next = transition(s, { type: "apply" });
      result = t(
        `Essai ${next.history.length} sur 2 · V${next.editorialVersion}. ${first ? "Le texte reste identique." : "Deux essais dans l’historique, une seule version."}`,
        `Attempt ${next.history.length} of 2 · V${next.editorialVersion}. ${first ? "The text is unchanged." : "Two attempts in the history, one version."}`,
      );
      if (first) again = t("Appliquer à nouveau", "Apply again");
      break;
    default:
      throw Error("Unknown guided trial");
  }
  return { next, result, again };
}

// Only choice indices and completed exercises live here, outside the editor state.
// A shared variant, a language link or an export must never carry the review.
export function recordAnswer(answers, id, choice) {
  const prior = answers.get(id);
  answers.set(id, {
    first: prior?.first ?? choice,
    last: choice,
    done: prior?.done ?? false,
  });
}

export function remainingCase(cases, answers, from) {
  const index = cases.findIndex((c) => c.id === from);
  return [...cases.slice(index + 1), ...cases.slice(0, index + 1)].find(
    (c) => !answers.get(c.id)?.done,
  );
}
