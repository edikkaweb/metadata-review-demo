import { readFile } from "node:fs/promises";
import { verify } from "./verify.mjs";
const [arg = "promise", ...flags] = process.argv.slice(2),
  data = await verify();
const input = arg.endsWith(".json") ? JSON.parse(await readFile(arg,"utf8")) : null;
const legacy = input?.state?.scenarioVersion === "1.0.0";
const {
  initialState,
  transition,
  exportSession,
  controls,
  binding,
  definition,
} = await import(legacy ? "./engine.mjs" : "../lab/engine.mjs");
const { canonical, VERSIONS } = await import(legacy ? "./core.mjs" : "../lab/core.mjs");
let state;
if (arg.endsWith(".json")) {
  if (!input || input.state?.scenarioVersion !== VERSIONS.demo) throw Error("Unsupported scenario version");
  if (
    input.schema !== VERSIONS.session ||
    input.kind !== "educational_simulation" ||
    !input.state
  )
    throw Error("Unsupported simulation export");
  state = input.state;
  const d = definition(state);
  if (
    !Object.hasOwn(d.sources, state.source) ||
    state.rules !== VERSIONS.rules ||
    typeof state.proposal.title !== "string" ||
    typeof state.proposal.description !== "string"
  )
    throw Error("Invalid state");
  const recalculated = await exportSession(
    state,
    data.provenance,
    input.exportedAt,
  );
  for (const key of [
    "controls",
    "fingerprints",
    "proposal",
    "retainedValue",
    "evidence",
    "decision",
    "editorialVersion",
    "approvalCurrent",
  ])
    if (canonical(input[key]) !== canonical(recalculated[key]))
      throw Error(`Replay mismatch: ${key}`);
  console.log(
    JSON.stringify(
      {
        status: "reproduced",
        scenario: state.scenario,
        controls: controls(state),
        approvalCurrent: recalculated.approvalCurrent,
        fingerprints: recalculated.fingerprints,
        note: "Local simulation record, not authentication of a human review or parent-contract validation.",
      },
      null,
      2,
    ),
  );
} else {
  const opts = Object.fromEntries(
    flags.map((x) => x.replace(/^--/, "").split("=")),
  );
  state = initialState(arg, opts.lang || "fr");
  if (opts.source)
    state = transition(state, { type: "source", id: opts.source });
  if (opts.proposal)
    state = transition(state, { type: "preset", id: opts.proposal });
  if (opts.apply === "true") state = transition(state, { type: "apply" });
  console.log(
    JSON.stringify(await exportSession(state, data.provenance), null, 2),
  );
}
