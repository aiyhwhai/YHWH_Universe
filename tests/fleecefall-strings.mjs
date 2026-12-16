// Every piece of English display text in Fleecefall (J7), for the translation
// check in fleecefall.test.mjs. Run it directly to list the strings:
//   node tests/fleecefall-strings.mjs            all of them, as JSON
//   node tests/fleecefall-strings.mjs pt-PT      the ones pt-PT lacks
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "fleecefall");

// t("..."), tr("..."), N_("...") and the same with a plain `template` (no ${}).
const call = /(?<![\w.$])(?:t|tr|N_)\(\s*(?:"((?:[^"\\]|\\.)*)"|`([^`$\\]*)`)/g;

export async function englishStrings() {
  const found = new Map();
  const add = (s, where) => found.has(s) || found.set(s, where);
  for (const f of readdirSync(join(root, "src"))) {
    if (!f.endsWith(".js")) continue;
    const text = readFileSync(join(root, "src", f), "utf8");
    for (const m of text.matchAll(call)) add(m[1] !== undefined ? JSON.parse(`"${m[1]}"`) : m[2], f);
  }
  const html = readFileSync(join(root, "index.html"), "utf8");
  for (const m of html.matchAll(/data-t(?:-label)?="([^"]*)"/g)) add(m[1], "index.html");
  // Data tables translate when read; list their English as written.
  const data = await import("../fleecefall/src/data.js");
  const { setLanguage } = await import("../fleecefall/src/strings.js");
  setLanguage("en");
  for (const g of Object.values(data.games)) {
    add(g.blurb, "data.js");
    for (const l of g.links) add(l.label, "data.js");
  }
  for (const d of Object.values(data.districts)) {
    for (const k of ["name", "title", "blurb"]) add(d[k], "data.js");
    for (const l of d.extras) add(l.label, "data.js");
  }
  for (const d of Object.values(data.destinations)) {
    for (const k of ["title", "blurb"]) add(d[k], "data.js");
    for (const l of d.links) add(l.label, "data.js");
  }
  for (const p of Object.values(data.pieces)) add(p.name, "data.js");
  for (const [, n] of data.pieceCategories) add(n, "data.js");
  for (const r of data.ranks) add(r.name, "data.js");
  for (const n of data.tierNames) add(n, "data.js");
  for (const s of Object.values(data.stations)) add(s.name, "data.js");
  found.delete("");
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = await englishStrings();
  const lang = process.argv[2];
  if (!lang) console.log(JSON.stringify([...all.keys()], null, 1));
  else {
    const dict = (await import(`../fleecefall/src/strings/${lang}.js`)).default;
    const missing = [...all.keys()].filter((k) => !(k in dict));
    console.log(JSON.stringify(missing, null, 1));
    console.error(missing.length + " of " + all.size + " missing");
  }
}
