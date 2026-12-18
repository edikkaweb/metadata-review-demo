import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { compare, replay } from "../src/compare.mjs";
import { verify } from "../src/verify.mjs";
import { scenarios } from "../src/scenarios.mjs";
import { stateFromHash } from "../lab/engine.mjs";
import { checkEntry } from "../lab/review.mjs";
test("Published fields and decisions are independently reproducible",async()=>{
  const result=await replay();
  assert.deepEqual([result.pages,result.changed,result.titles],[6,4,3]);
  assert.deepEqual(result.rows.at(-1).changes,["description"]);
  const kit=await verify();
  assert.deepEqual(JSON.parse(await readFile("lab/corpus.json","utf8")),kit);
  assert.equal((await compare(kit.rows,[...kit.rows].reverse())).changed,0);
  for (const patch of [{title:"Changed"},{url:"?"},{locale:"xx"},{human_decision:"approved"}]) {
    const changed=structuredClone(kit.rows);
    Object.assign(changed[0],patch);
    await assert.rejects(compare(kit.rows,changed));
  }
});
test("All original 1.0 links still point to the same words in both editions",()=>{
  let count=0;
  for(const lang of ["fr","en"]) for(const d of scenarios(lang)) {
    for(const evidence of Object.keys(d.sources)) for(const [proposal,words] of Object.entries(d.proposals)) {
      const current=stateFromHash("#"+new URLSearchParams({case:d.id,evidence,proposal,v:"1.0.0",content:lang}));
      assert.equal(current.scenario,d.id);
      assert.equal(current.locale,lang);
      assert.equal(current.source,evidence);
      assert.equal(current.proposal.title,words.title);
      assert.equal(current.proposal.description,words.description);
      count++;
    }
  }
  assert.equal(count,46);
});
test("Manual review only checks text membership and decision shape",()=>{
  const check=(...args)=>checkEntry("Free audit","The quote is free.",...args);
  assert.equal(check("Free","supports","for free",[]),"quote");
  assert.equal(check("24 hours","unknown","",[]),"claim");
  assert.equal(check("Free","auto","",[]),"choice");
  assert.equal(check("Free","unknown","",[{claim:"Free"}]),"duplicate");
  assert.equal(check("Free","unknown","",[]),"");
  // Even an unsuitable quote may exist. Meaning is for the reader.
  assert.equal(check("Free","supports","The quote is free.",[]),"");
});
