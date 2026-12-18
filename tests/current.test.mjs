import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  controls,
  initialState,
  transition,
  approvalCurrent,
  presetLink,
  stateFromHash,
  exportSession,
  reviewCSV,
} from "../lab/engine.mjs";
import {
  verdictHTML,
  suggestApply,
  instruction,
  workspaceHTML,
  comparisonHTML,
  summaryHTML,
} from "../lab/render.mjs";
import { parseCSV } from "../lab/core.mjs";
import { question, tryCase, recordAnswer, remainingCase } from "../lab/questions.mjs";
import { scenarios } from "../lab/scenarios.mjs";

const root = "lab/";
const kit = JSON.parse(await readFile(root + "corpus.json", "utf8"));
const rows = parseCSV(await readFile(root + "corpus-2026-12-16.csv", "utf8"));
const keys = ["title", "description", "h1", "canonical"];
assert.equal(rows.length, 6);
assert.deepEqual(
  kit.rows.map((a) => {
    const b = rows.find((row) => row.url === a.url);
    for (const row of [a, b]) {
      assert.equal(row.human_decision, "pending_review");
      assert.equal(
        row.source_hash,
        "sha256:" +
          createHash("sha256")
            .update(keys.map((k) => row[k]).join("\n"))
            .digest("hex"),
      );
    }
    return keys.filter((k) => a[k] !== b[k]);
  }),
  [keys.slice(0, 3), keys.slice(0, 3), [], [], ["title"], ["description"]],
);

for (const lang of ["fr", "en"]) {
  const answers = new Map(), cases = scenarios(lang);
  // Starting at E, revisiting it and changing a choice do not skip A.
  recordAnswer(answers, "unchanged", 0);
  answers.get("unchanged").done = true;
  recordAnswer(answers, "unchanged", 1);
  assert.equal(remainingCase(cases, answers, "unchanged").id, "promise");
  assert.deepEqual(answers.get("unchanged"), { first: 0, last: 1, done: true });
  for (const { id } of cases.slice(0, 4)) {
    const {correct}=question(initialState(id,lang),lang);
    if(id==="promise")recordAnswer(answers,id,0);
    recordAnswer(answers,id,correct);
    answers.get(id).done=true;
  }
  assert.equal(remainingCase(cases, answers, "changed"),undefined);
  const summary=summaryHTML(answers,lang);
  assert.equal(summary.match(/data-outcome="right"/g).length,3);
  assert.equal(summary.match(/data-outcome="corrected"/g).length,1);
  assert.equal(summary.match(/data-outcome="review"/g).length,1);
  assert.equal(summary.match(/data-retry=/g).length,2);
  assert.ok(!summary.includes("visitor_simulation"));
  let s;
  const act = (type, props = {}) => (s = transition(s, { type, ...props }));
  const approve = () => act("approve", { reason: "Checked" });
  const preset = (id) => act("preset", { id });
  const source = (id) => act("source", { id });
  const share = () => new URL(presetLink("https://example.test/", s)).hash;
  for (const d of scenarios(lang)) {
    const start = initialState(d.id, lang);
    const q = question(start, lang);
    const guided = workspaceHTML(start, lang, true);
    assert.equal(guided.match(/data-answer=/g).length, 3);
    assert.equal(new Set(q.options.map(([label]) => label)).size, 3);
    assert.equal(new Set(q.options.map(([, feedback]) => feedback)).size, 3);
    assert.ok(q.options[q.correct][1].startsWith(lang === "fr" ? "Exact." : "Correct."));
    assert.equal(q.title, start.proposal.title);
    for (const word of q.marks || []) assert.ok(guided.includes(`<mark>${word}</mark>`));
    if (d.id !== "promise") {
      assert.ok(guided.includes('id="mr-run"'));
      assert.ok(!guided.includes('id="reason"'));
      const { next, again } = tryCase(start, lang);
      assert.equal(start.history.length, 0);
      assert.equal(next.history.length, 1);
      assert.equal(next.editorialVersion, 1);
      assert.equal(Boolean(again), ["changed", "unchanged"].includes(d.id));
      if (d.id === "similar") {
        const {result,detail} = tryCase(start,lang);
        assert.match(result, lang==="fr"?/86.*50/:/86.*75/);
        assert.match(detail, lang==="fr"?/72.*approbation/:/72.*expected/);
        assert.equal(next.proposal.title, d.proposals.corrected.title);
        assert.equal(next.lastAction, "proposal_changed");
      } else if (d.id === "locked") {
        assert.equal(next.lastAction, "locked_preserved");
        assert.deepEqual(next.current, start.current);
      } else {
        const second = tryCase(next, lang);
        assert.equal(second.again, undefined);
        assert.equal(second.next.history.length, 2);
        if (d.id === "changed") {
          assert.equal(next.source, "material");
          assert.equal(second.next.source, "cosmetic");
          assert.ok(!approvalCurrent(next) && !approvalCurrent(second.next));
        } else {
          assert.equal(second.next.lastAction, "no_change");
          const table=comparisonHTML(second.next,lang);
          assert.ok(table.includes(d.existing.description));
          assert.match(table,/<td>V1<\/td><td>V1<\/td>/);
          assert.match(table,/<td>0<\/td><td>2<\/td>/);
          assert.equal(second.next.editorialVersion, 1);
        }
      }
    }
    for (const id of Object.keys(d.sources))
      for (const name of Object.keys(d.proposals)) {
        s = initialState(d.id, lang);
        source(id);
        preset(name);
        const restored = stateFromHash(share(), lang);
        assert.deepEqual(restored.proposal, s.proposal);
        assert.equal(restored.source, s.source);
        assert.doesNotMatch(
          verdictHTML(s, lang),
          /false|no_change|claim_unverified|undefined/,
        );
      }
  }
  s = initialState("promise", lang);
  const old = stateFromHash(
    `#case=promise&evidence=base&proposal=corrected&v=1.0.0&content=${lang}`,
    lang,
  );
  assert.deepEqual(old.proposal, s.current);
  assert.throws(() => stateFromHash(share() + "&v=1.0.0"), /invalid_link/);
  assert.throws(
    () =>
      stateFromHash(share().replace("evidence=base", "evidence=constructor")),
    /invalid_link/,
  );
  for (const type of ["approve", "reject", "request", "unlock"])
    assert.throws(() => act(type), /reason_required/);
  const titleTerms = lang === "fr" ? "« gratuit » et « 24 h »" : "“Free” and “24 hours”";
  const descriptionTerms = lang === "fr" ? "« gratuitement » et « 24 h »" : "“free” and “24 hours”";
  const variables = lang === "fr" ? "Variables non remplacées" : "Unresolved variables";
  assert.ok(workspaceHTML(s, lang, true).includes(variables));
  assert.ok(verdictHTML(s, lang).includes(titleTerms));
  const reversed = verdictHTML(s, lang, controls(s).reverse());
  assert.ok(reversed.includes(lang === "fr" ? "« gratuit »" : "“Free”"));
  assert.ok(workspaceHTML(s, lang).includes(lang === "fr" ? "« gratuitement »" : "“free”"));
  const descriptionOnly = { ...s, proposal: { ...s.proposal, title: s.current.title } };
  assert.ok(verdictHTML(descriptionOnly, lang).includes(descriptionTerms));
  approve();
  assert.ok(verdictHTML(s, lang).includes(titleTerms));
  assert.equal(suggestApply(s), false);
  assert.doesNotMatch(
    verdictHTML(s, lang),
    /Simulez l’application|Apply the proposal/,
  );
  act("apply");
  assert.match(verdictHTML(s, lang), /sans preuve|without sufficient/);
  act("reset");
  preset("corrected");
  approve();
  act("apply");
  assert.equal(s.editorialVersion, 2);
  assert.equal(approvalCurrent(s), true);
  preset("edited");
  assert.equal(approvalCurrent(s), false);
  act("apply");
  assert.equal(s.lastAction, "human_review_required");
  preset("corrected");
  assert.equal(approvalCurrent(s), true);
  act("apply");
  assert.equal(s.lastAction, "no_change");
  for (const type of ["reject", "keep", "request"]) {
    approve();
    preset("edited");
    act(type, { reason: "Override" });
    preset("corrected");
    assert.equal(approvalCurrent(s), false);
  }
  source("free");
  preset("free");
  approve();
  act("apply");
  act("lock");
  source("paid");
  preset("corrected");
  act("apply");
  assert.equal(s.lastAction, "locked_preserved");
  assert.match(verdictHTML(s, lang), /texte verrouillé|locked text/);
  act("unlock", { reason: "Review again" });
  for (const title of ["", "{{ville}}"]) {
    act("edit", { ...s.proposal, title });
    assert.throws(approve, /deterministic_block/);
  }
  act("edit", { ...s.proposal, title: "=1+1 <i>custom</i>" });
  assert.throws(share, /share_free_text/);
  assert.doesNotMatch(workspaceHTML(s, lang), /<i>custom/);
  assert.ok(
    !parseCSV(reviewCSV(s, kit.reviewColumns))[0].proposed_title.startsWith(
      "=",
    ),
  );
  const session = await exportSession(s, kit.provenance);
  assert.equal(session.proposal.title, s.proposal.title);
  for (const key of ["proposal", "evidence", "combination"])
    assert.match(session.fingerprints[key], /^sha256:[a-f0-9]{64}$/);
  s = initialState("similar", lang);
  assert.equal(
    controls(s).find((r) => r.rule === "title_similarity").score,
    6 / 7,
  );
  s = initialState("locked", lang);
  act("apply");
  assert.equal(s.lastAction, "locked_preserved");
  s = initialState("changed", lang);
  preset("corrected");
  assert.doesNotMatch(instruction(s, lang), /source a changé|source changed/);
  preset("initial");
  source("cosmetic");
  assert.equal(approvalCurrent(s), false);
  assert.ok(!controls(s).some((r) => r.rule === "claim_contradicted"));
  source("base");
  assert.equal(approvalCurrent(s), true);
  source("material");
  assert.match(verdictHTML(s, lang), /72/);
  source("base");
  assert.equal(approvalCurrent(s), true);
  s = initialState("unchanged", lang);
  act("apply");
  act("apply");
  assert.equal(s.editorialVersion, 1);
  assert.equal(s.lastAction, "no_change");
  console.log(lang, "OK");
}
