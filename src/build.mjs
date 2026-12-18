import { mkdir, writeFile, cp, readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { verify } from "./verify.mjs";
import { execFileSync } from "node:child_process";
import { replay } from "./compare.mjs";
import { page } from "./evidence.mjs";
import { scenarios as current } from "../lab/scenarios.mjs";
import { scenarios } from "./scenarios.mjs";
const data = await verify(),
  root = new URL("../", import.meta.url),
  dist = new URL("dist/", root);
await mkdir(dist, { recursive: true });
await mkdir(new URL("assets/", dist), { recursive: true });
await mkdir(new URL("data/", dist), { recursive: true });
await cp(new URL("originals/", root), new URL("originals/", dist), {
  recursive: true,
});
await cp(
  new URL("data/provenance.json", root),
  new URL("data/provenance.json", dist),
);
await writeFile(
  new URL("data/corpus.json", dist),
  JSON.stringify(data, null, 2) + "\n",
);
const sc = { fr: scenarios("fr"), en: scenarios("en") };
await writeFile(
  new URL("data/scenarios.json", root),
  JSON.stringify(sc, null, 2) + "\n",
);
await cp(
  new URL("data/scenarios.json", root),
  new URL("data/scenarios.json", dist),
);
for (const file of [
  "fragment.mjs",
  "evidence.css",
  "app.mjs",
  "core.mjs",
  "engine.mjs",
  "scenarios.mjs",
  "render.mjs",
  "style.css",
])
  await cp(new URL("src/" + file, root), new URL("assets/" + file, dist));
const results=await replay();
await cp(new URL("lab/corpus-2026-12-16.csv",root), new URL("data/corpus-2026-12-16.csv",dist));
await writeFile(new URL("data/current.json",dist),JSON.stringify({fr:current("fr"),en:current("en")},null,2)+"\n");
await writeFile(new URL("data/comparison.json",dist),JSON.stringify(results,null,2)+"\n");
for (const lang of ["fr","en"]) {
  await writeFile(new URL(lang==="fr"?"index.html":"index-en.html",dist),page(lang,results));
}
execFileSync("python3",["src/package.py"],{cwd:root});
const entries = [];
async function walk(url, prefix = "") {
  for (const e of await readdir(url, { withFileTypes: true })) {
    if (e.isDirectory())
      await walk(new URL(e.name + "/", url), prefix + e.name + "/");
    else if (e.name !== "build-manifest.json") {
      const b = await readFile(new URL(e.name, url));
      entries.push({
        path: prefix + e.name,
        bytes: b.length,
        sha256: createHash("sha256").update(b).digest("hex"),
      });
    }
  }
}
await walk(dist);
entries.sort((a, b) => a.path.localeCompare(b.path));
await writeFile(
  new URL("build-manifest.json", dist),
  JSON.stringify({ version: "1.1.0", files: entries }, null, 2) + "\n",
);
console.log(
  `Built FR/EN static site: ${entries.length} files; originals verified.`,
);
