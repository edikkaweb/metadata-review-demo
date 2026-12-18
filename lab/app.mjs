import { initReview } from "./review.mjs";
import { scenarios } from "./scenarios.mjs";
import {
  question,
  tryCase,
  recordAnswer,
  remainingCase,
} from "./questions.mjs";
import {
  initialState,
  transition,
  controls,
  approvalCurrent,
  definition,
  binding,
  stateFromHash,
  presetLink,
  exportSession,
  reviewCSV,
} from "./engine.mjs";
import {
  workspaceHTML,
  comparisonHTML,
  summaryHTML,
  suggestApply,
  instruction,
  checksHTML,
  verdictHTML,
  stateHTML,
  historyHTML,
} from "./render.mjs";
let lang = document.documentElement.lang,
  state,
  data,
  blobURL;
const $ = (id) => document.getElementById(id),
  t = (fr, en) => (lang === "en" ? en : fr);
const answers = new Map();
const cases = scenarios(lang);
let changedAfterApply = false;

function updateSummary() {
  if (cases.every(({ id }) => answers.get(id)?.done)) {
    const panel = $("mr-summary") || document.createElement("section");
    panel.id = "mr-summary";
    panel.innerHTML = summaryHTML(answers, lang);
    panel.setAttribute("aria-labelledby", "mr-summary-heading");
    if (!panel.isConnected) $("workspace").after(panel);
  }
}
function finishCase() {
  const answer = answers.get(state.scenario);
  if (!answer || !$("mr-onward")) return;
  answer.done = true;
  const next = remainingCase(cases, answers, state.scenario);
  const count = cases.filter(({ id }) => answers.get(id)?.done).length;
  $("mr-count").textContent = t(
    `${count} cas sur ${cases.length} ${count === 1 ? "terminé" : "terminés"}`,
    `${count} of ${cases.length} cases complete`,
  );
  $("mr-next").dataset.next = next?.id || "";
  $("mr-next").textContent = next
    ? t("Cas suivant", "Next case") + " · " + "ABCDE"[cases.indexOf(next)]
    : t("Voir mon bilan", "View my summary");
  $("mr-onward").hidden = false;
  updateSummary();
}
function announce(message) {
  $("live").textContent = message;
}
function clearOutput() {
  if (blobURL) URL.revokeObjectURL(blobURL);
  blobURL = null;
  $("output").hidden = true;
  $("export-value").value = "";
  $("download").removeAttribute("href");
  $("download").hidden = true;
}
const guidedHash = (id) =>
  id === "promise" ? "#cases" : "#question=" + id;
const reveal = (el) =>
  el.scrollIntoView({
    block: "start",
    behavior: document.documentElement.hasAttribute("data-motion-allowed")
      ? "smooth"
      : "instant",
  });
function languageLinks(section = location.hash) {
  // Only public fixtures cross languages. Never serialize decisions or user input.
  const path = location.pathname;
  for (const link of document.querySelectorAll(".lang-switch a")) {
    if (link.pathname === path) continue;
    if (["", "#experiment", "#review", "#corpus", "#protocol", "#method", "#site-checks", "#resources"].includes(section)) {
      link.hash = section;
      continue;
    }
    if ($("mr-editor").hidden || $("mr-trial")) {
      link.hash = guidedHash(state.scenario);
      continue;
    }
    const target = lang === "en" ? "fr" : "en";
    let params;
    try {
      params = new URLSearchParams(
        new URL(presetLink(location.origin + path, state)).hash.slice(1),
      );
      params.set("content", target);
    } catch {
      const fallback = initialState(state.scenario, target);
      fallback.source = state.source;
      params = new URLSearchParams(
        new URL(presetLink(location.origin + path, fallback)).hash.slice(1),
      );
    }
    link.hash = params.toString();
  }
}
function panels() {
  const rs = controls(state);
  const prompt = document.querySelector("#workspace .mr-instruction");
  if (prompt) prompt.textContent = instruction(state, lang);
  const expanded = Array.from($("checks").children).findIndex((el) => el.open);
  $("checks").innerHTML = checksHTML(state, lang, rs);
  if (expanded >= 0) $("checks").children[expanded].open = true;
  $("verdict").innerHTML = verdictHTML(state, lang, rs);
  $("state-panel").innerHTML = stateHTML(state, lang);
  $("history").innerHTML = historyHTML(state, lang);
  const lock = $("lock-action");
  lock.dataset.action = state.lock ? "unlock" : "lock";
  lock.textContent = state.lock
    ? t("Lever le verrou", "Unlock")
    : t("Verrouiller la valeur", "Lock value");
  const approve = document.querySelector("#workspace [data-action=approve]");
  const apply = document.querySelector("#workspace [data-action=apply]");
  const ok = approvalCurrent(state);
  approve.classList.toggle("secondary", ok);
  apply.classList.toggle("secondary", !suggestApply(state, rs));
  const presets = definition(state).proposals;
  const changed =
    presets.edited && state.proposal.title === presets.edited.title;
  const original =
    presets.edited && state.proposal.title === presets.corrected.title;
  const checkpoint = $("mr-change");
  checkpoint.hidden = !(
    presets.edited &&
    (changed || original) &&
    state.decision.actor === "visitor_simulation" &&
    (ok || state.decision.previousKind === "approved") &&
    state.decision.binding ===
      binding({
        ...state,
        proposal: {
          title: presets.corrected.title,
          description: presets.corrected.description,
        },
      }) &&
    state.proposal.description === presets.corrected.description
  );
  if (!checkpoint.hidden) {
    const applied =
      state.current.title === presets.corrected.title &&
      state.current.description === presets.corrected.description;
    if (changed && applied) changedAfterApply = true;
    const restored = original && ok && applied && changedAfterApply;
    if ($("mr-onward")) {
      $("mr-onward").hidden = !restored;
      if (restored) finishCase();
    }

    $("mr-change-note").textContent = changed
      ? t(
          "Un seul mot a changé dans le titre. L’approbation ne couvre plus ce texte. Rétablissez le mot d’origine pour vérifier.",
          "One word changed in the title. Approval no longer covers this text. Restore the original word to check.",
        )
      : restored
        ? t(
            "Le mot d’origine est rétabli. L’approbation est à nouveau valable.",
            "The original word is back. Approval applies again.",
          )
        : !applied
          ? t(
              "Simulez l’application ci-dessus, puis changez un mot pour tester l’approbation.",
              "Simulate applying the text above, then change one word to test the approval.",
            )
          : t(
              "Remplacez « rapport » par « bilan ». L’approbation tient-elle encore ?",
              "Replace “report” with “summary”. Does approval still apply?",
            );
    $("mr-revision").textContent = state.proposal.title;
    $("mr-revision").hidden = !changed;
    $("mr-edit").textContent = changed
      ? t("Rétablir « rapport »", "Restore “report”")
      : t("Changer un mot", "Change one word");
    $("mr-edit").dataset.preset = changed ? "corrected" : "edited";
  }
  clearOutput();
  languageLinks();
}
function renderCase(guided = false) {
  changedAfterApply = false;
  clearTimeout(timer);
  timer = undefined;
  $("workspace-content").innerHTML = workspaceHTML(state, lang, guided);
  $("workspace").disabled = false;
  $("mr-offline").hidden = true;
  $("mr-answer").hidden = !guided || state.scenario !== "promise";
  $("mr-answer").open = false;
  $("share").open = false;
  $("share").hidden = !!$("mr-trial");
  clearOutput();
  languageLinks();
}
function clearErrors() {
  for (const id of ["error", "mr-error", "share-error"])
    if ($(id)) $(id).hidden = true;
  if (!$("reason")) return;
  for (const field of ["proposal-title", "proposal-description"]) {
    $(field).removeAttribute("aria-invalid");
    $(field).removeAttribute("aria-describedby");
  }
  $("reason").removeAttribute("aria-invalid");
  $("reason").setAttribute("aria-describedby", "mr-help");
}
function answer(button) {
  const q = question(state, lang);
  for (const choice of document.querySelectorAll("[data-answer]"))
    choice.setAttribute("aria-pressed", String(choice === button));
  const choice = Number(button.dataset.answer);
  recordAnswer(answers, state.scenario, choice);
  updateSummary();
  const message = q.options[choice][1];
  $("mr-feedback").textContent = message;
  $("mr-feedback").hidden = false;
  $("mr-editor").hidden = false;
  languageLinks("#cases");
  $("mr-answer").hidden = true;
  $("mr-answer").open = false;
  announce(message);
  const end = $("mr-run") || $("mr-feedback");
  if (end.getBoundingClientRect().bottom > innerHeight - 60)
    reveal(button.closest(".mr-question"));
}

function selectCase(id) {
  state = initialState(id, lang);
  $("error").hidden = $("recover").hidden = true;
  history.replaceState(null, "", guidedHash(id));
  renderCase(true);
  const selected = $("workspace").querySelector(
    "[data-case][aria-pressed=true]",
  );
  selected.focus({ preventScroll: true });
  if (
    selected.getBoundingClientRect().top < 90 ||
    selected.getBoundingClientRect().bottom > innerHeight
  )
    reveal($("cases"));
  announce($("mr-ask").textContent);
}

function runTrial(button) {
  if (button.dataset.restart) return selectCase(state.scenario);
  const { next, result, again, detail } = tryCase(state, lang);
  state = next;
  const previous = $("mr-observation").textContent;
  if (previous && state.scenario === "changed") {
    $("mr-variant").hidden = false;
    $("mr-first-try").textContent = previous;
    $("mr-first-try").hidden = false;
  }
  $("mr-observation").textContent = result;
  const title = $("mr-observed-title");
  title.hidden = state.scenario === "changed" || state.scenario === "unchanged";
  if (!title.hidden)
    title.textContent =
      state.scenario === "similar" ? state.proposal.title : state.current.title;
  if (detail) {
    const note = document.createElement("p");
    note.textContent = detail;
    $("mr-detail").replaceChildren(note);
  }
  if (state.scenario === "unchanged") {
    $("mr-detail").innerHTML = comparisonHTML(state, lang);
  }
  $("mr-result").hidden = false;
  $("mr-open").textContent = t("Ouvrir l’éditeur", "Open editor");
  $("mr-stage").textContent = again
    ? t("Premier essai", "First attempt")
    : t("03 / 03 · Résultat", "03 / 03 · Result");
  $("mr-takeaway").hidden = !!again;
  if (!again) finishCase();
  button.textContent = again || t("Recommencer ce cas", "Restart case");
  if (!again) button.dataset.restart = "true";
  announce(
    [
      result,
      title.textContent,
      detail,
      again || $("mr-takeaway").textContent,
      !again && $("mr-count").textContent,
      !again && $("mr-next").textContent,
    ]
      .filter(Boolean)
      .join(" "),
  );
  if ($("mr-result").getBoundingClientRect().bottom > innerHeight - 30)
    reveal($("mr-trial"));
}

function fail(e) {
  const messages = {
    reason_required: t(
      "Ajoutez un motif court avant cette décision.",
      "Add a short reason before this decision.",
    ),
    reason_length: t(
      "Le motif dépasse 800 caractères.",
      "The reason exceeds 800 characters.",
    ),
    text_length: t(
      "Chaque champ est limité à 2 000 caractères.",
      "Each field is limited to 2,000 characters.",
    ),
    deterministic_block: t(
      "Corrigez les champs vides ou les variables non remplacées.",
      "Correct empty fields or unresolved variables.",
    ),
    apply_before_lock: t(
      "Approuvez cette combinaison puis appliquez-la dans la simulation avant de la verrouiller.",
      "Approve this combination, then apply it in the simulation before locking.",
    ),
    share_free_text: t(
      "Le texte libre n’est jamais placé dans un lien. Exportez le JSON, ou choisissez une proposition prédéfinie.",
      "Free text is never placed in a link. Export JSON, or choose a predefined proposal.",
    ),
  };
  const id =
    e.message === "share_free_text"
      ? "share-error"
      : !$("mr-error") || $("mr-editor").hidden
        ? "error"
        : "mr-error";
  $(id).textContent =
    messages[e.message] ||
    t(
      "Ce lien ne correspond à aucun cas. Reprenez l’exemple initial.",
      "This link does not match a case. Return to the first example.",
    );
  $(id).hidden = false;
  if (e.message === "reason_required") {
    $("reason").setAttribute("aria-invalid", "true");
    $("reason").setAttribute("aria-describedby", "mr-help mr-error");
    $("reason").focus();
  } else if (e.message === "deterministic_block") {
    const field = controls(state).find((r) => r.status === "block").field;
    const control = $("proposal-" + field);
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", "mr-error");
    control.focus();
  }
}
let timer;
function dispatch(event) {
  clearTimeout(timer);
  timer = undefined;
  clearErrors();
  try {
    state = transition(state, event);
    if (event.type === "source") {
      renderCase();
    } else {
      if (event.type === "preset") {
        $("proposal-title").value = state.proposal.title;
        $("proposal-description").value = state.proposal.description;
      }
      if (event.type === "edit") {
        clearOutput();
        // Keep typing responsive and avoid speaking over every keystroke.
        timer = setTimeout(() => {
          timer = undefined;
          panels();
          const message = $("verdict").textContent;
          if ($("live").textContent !== message) announce(message);
        }, 220);
        return;
      }
      panels();
    }
    const message = ["lock", "unlock"].includes(event.type)
      ? state.lock
        ? t("Valeur verrouillée.", "Value locked.")
        : t("Verrou levé.", "Unlocked.")
      : $("verdict").textContent;
    announce(message);
  } catch (e) {
    fail(e);
  }
}

function output(value, name, type) {
  clearOutput();
  $("output").hidden = false;
  $("output-label").textContent = name;
  $("export-value").value = value;
  if (type) {
    blobURL = URL.createObjectURL(new Blob([value], { type }));
    $("download").href = blobURL;
    $("download").download = name;
    $("download").hidden = false;
  }
  $("export-value").focus();
}
function bind() {
  document.getElementById("lab-panel").addEventListener("input", (event) => {
    if (event.target.id === "reason") clearErrors();
    if (["proposal-title", "proposal-description"].includes(event.target.id))
      dispatch({
        type: "edit",
        title: $("proposal-title").value,
        description: $("proposal-description").value,
      });
  });
  document.getElementById("lab-panel").addEventListener("change", (event) => {
    if (event.target.id === "source-variant") {
      const id = event.target.value;
      dispatch({ type: "source", id });
      $("source-variant").focus();
      if (state.scenario === "promise")
        announce(
          definition(state).sources[state.source].text +
            " " +
            $("verdict").textContent,
        );
    }
  });
  document
    .getElementById("lab-panel")
    .addEventListener("click", async (event) => {
      const b = event.target.closest("button");
      if (!b) return;
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        panels();
      }
      clearErrors();
      if (b.dataset.answer !== undefined) {
        answer(b);
      } else if (b.dataset.case || b.dataset.next || b.dataset.retry) {
        selectCase(b.dataset.case || b.dataset.next || b.dataset.retry);
      } else if (b.id === "mr-next") {
        $("mr-summary-heading").focus({ preventScroll: true });
        reveal($("mr-summary"));
      } else if (b.id === "mr-clear") {
        answers.clear();
        $("mr-summary").remove();
        selectCase("promise");
        announce(
          t(
            "Bilan effacé. Reprenez le cas A.",
            "Summary cleared. Start again with case A.",
          ),
        );
      } else if (b.id === "mr-run") {
        runTrial(b);
      } else if (b.id === "mr-open") {
        renderCase();
        const field = $("source-variant") || $("proposal-title");
        field.focus({ preventScroll: true });
        reveal(document.querySelector("#workspace .mr-source"));
        announce(instruction(state, lang));
      } else if (b.dataset.preset) {
        dispatch({ type: "preset", id: b.dataset.preset });
        if (b.id === "mr-edit")
          announce(
            [
              $("mr-revision").textContent,
              $("verdict").textContent,
              $("mr-change-note").textContent,
              $("mr-onward")?.hidden === false && $("mr-next").textContent,
            ]
              .filter(Boolean)
              .join(" "),
          );
      } else if (b.dataset.action) {
        if (b.dataset.action === "reset") selectCase(state.scenario);
        else dispatch({ type: b.dataset.action, reason: $("reason").value });
      } else if (b.id === "recover") {
        selectCase("promise");
      } else if (b.id === "share-button") {
        try {
          output(
            presetLink(location.origin + location.pathname, state),
            t(
              "Lien d’une variante publique, sans décision ni texte libre",
              "Link to a public variant, without decisions or free text",
            ),
          );
          announce(
            t(
              "Lien prédéfini prêt à copier.",
              "Predefined link ready to copy.",
            ),
          );
        } catch (e) {
          fail(e);
        }
      } else if (b.id === "export-json") {
        try {
          const snapshot = structuredClone(state);
          const current = state;
          const json = await exportSession(snapshot, data.provenance);
          if (state !== current) return;
          output(
            JSON.stringify(json, null, 2) + "\n",
            `edikka-simulation-${state.scenario}.json`,
            "application/json",
          );
          announce(
            t(
              "Export JSON exact affiché, sélectionnable et téléchargeable.",
              "Exact JSON export displayed, selectable and downloadable.",
            ),
          );
        } catch (e) {
          fail(e);
        }
      } else if (b.id === "export-csv") {
        output(
          reviewCSV(state, data.reviewColumns),
          `edikka-simulation-${state.scenario}.csv`,
          "text/csv;charset=utf-8",
        );
        announce(
          t(
            "CSV de simulation prêt. Les valeurs exactes restent dans le JSON.",
            "Simulation CSV ready. Exact values remain in JSON.",
          ),
        );
      }
    });
}
function loadCase() {
  $("error").hidden = $("recover").hidden = true;
  let invalid = false;
  try {
    const hash = location.hash.startsWith("#case=") ? location.hash : "";
    state = location.hash.startsWith("#question=")
      ? initialState(location.hash.slice(10), lang)
      : stateFromHash(hash, lang);
    if (hash && state.locale !== lang) {
      const params = new URLSearchParams(hash.slice(1));
      params.set("content", lang);
      state = stateFromHash(params.toString(), lang);
    }
  } catch {
    state = initialState("promise", lang);
    invalid = true;
  }
  renderCase(!location.hash.startsWith("#case=") || invalid);
  // Hand the incoming fragment to the question, so the first Tab reaches
  // an answer instead of skipping past the hidden fallback in some browsers.
  if (
    !invalid &&
    location.hash.startsWith("#question=") &&
    document.activeElement === document.body
  ) {
    const heading = $("mr-ask").closest("h3");
    heading.id = "question=" + state.scenario;
    heading.tabIndex = -1;
    heading.setAttribute(
      "aria-describedby",
      "mr-question-source mr-question-title",
    );
    heading.focus({ preventScroll: true });
  }
  if (/^#(case|question)=/.test(location.hash)) {
    document
      .getElementById("cases")
      .scrollIntoView({ behavior: "instant" });
  }
  if (invalid) {
    fail(Error("invalid_link"));
    $("recover").hidden = false;
  }
}
initReview(lang);
try {
  const response = await fetch("/asset/js/labs/metadata-review/corpus.json");
  if (!response.ok) throw Error("data");
  data = await response.json();
  // Never replace a static answer while someone is reading or using it.
  const reading = document.querySelector(
    'details[name="mr-static"]:is([open],:focus-within)',
  );
  if (reading) {
    const resume = $("mr-rejoin");
    reading.after(resume);
    resume.hidden = false;
    await new Promise((resolve) =>
      resume.addEventListener("click", resolve, { once: true }),
    );
    resume.hidden = true;
    const active =
      document.querySelector('details[name="mr-static"][open]') || reading;
    history.replaceState(
      null,
      "",
      guidedHash(active.dataset.question || "promise"),
    );
  }
  $("mr-offline")
    .querySelectorAll(".mr-anchor")
    .forEach((el) => el.remove());
  loadCase();
  if (reading)
    $("workspace").querySelector("[data-case][aria-pressed=true]").focus();
  // The shared table of contents pushes history without a hashchange event.
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash) languageLinks();
  });
  window.addEventListener("hashchange", () => {
    if (/^#(case|question)=/.test(location.hash)) loadCase();
    else languageLinks();
  });
  bind();
  $("live").classList.add("sr-only");
  for (const id of ["share-button", "export-json", "export-csv"])
    $(id).disabled = false;
  announce(
    t(
      "Simulation locale prête. Aucun texte envoyé à un serveur.",
      "Local simulation ready. No text is sent to a server.",
    ),
  );
} catch {
  const fallback = Array.from(
    document.querySelectorAll("#mr-offline [data-question]"),
  ).find((el) => guidedHash(el.dataset.question) === location.hash);
  if (fallback && !$("mr-offline").contains(document.activeElement))
    fallback.scrollIntoView({ behavior: "instant" });
  $("live").classList.remove("sr-only");
  announce(
    t(
      "Les commandes n’ont pas pu être chargées. Les exemples et les sources restent consultables ci-dessous.",
      "Controls could not load. Examples and sources remain available below.",
    ),
  );
}
