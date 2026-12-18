import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { verify } from "./verify.mjs";
import { parseCSV, metadataFieldsHash } from "../lab/core.mjs";
export const fields = ["title","description","h1","canonical"];
export async function compare(before,after) {
  const match = new Map(after.map(row=>[row.url,row]));
  if(before.length!==6 || after.length!==6 || match.size!==6 || new Set(before.map(r=>r.url)).size!==6) throw Error("Six unique URL pairs required");
  const rows=[];
  for(const old of before) {
    const current=match.get(old.url);
    if (!current || old.locale!==current.locale) throw Error("URL or locale mismatch");
    for (const row of [old,current]) {
      if(row.human_decision!=="pending_review" || fields.some(k=>typeof row[k]!=="string") ||
        await metadataFieldsHash(row)!==row.source_hash) throw Error("Review state or hash mismatch");
    }
    const changes = fields.filter(k=>old[k]!==current[k]);
    rows.push({url:old.url,locale:old.locale,changes,before:old.source_hash,after:current.source_hash});
  }
  return {pages:rows.length, changed:rows.filter(r=>r.before!==r.after).length,
    titles:rows.filter(r=>r.changes.includes("title")).length,rows};
}
export async function replay() {
  const original=await verify();
  const csv=await readFile(new URL("../lab/corpus-2026-12-16.csv",import.meta.url));
  const sha=createHash("sha256").update(csv).digest("hex");
  if(sha!=="7488f69cf2d43f7b0a87b425c2fc3aba4ad3dd7f9d0c2feb10d0dbda88b1a709") throw Error("December file changed");
  return compare(original.rows,parseCSV(csv.toString()));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await replay(),null,2));
