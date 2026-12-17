// The shell scripts of the workflows must parse. A `run:` script reaches bash
// as it is written, and the browser suites' script sits inside single quotes
// for xargs, where an apostrophe in a comment ends the quote: every shard then
// stops with "unexpected EOF" before a suite has run. Run: node --test tests/workflows.test.mjs
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";

const dir = ".github/workflows";
const bash = spawnSync("bash", ["--version"]).status === 0;

// The `run:` scripts of a workflow: a block (`run: |`) is the lines indented
// deeper than its key, and a script on the key's own line is the rest of it.
function scripts(text) {
  const lines = text.split("\n"), out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*(?:- )?)run: (.*)$/.exec(lines[i]);
    if (!m) continue;
    if (m[2].trim() !== "|") {
      out.push({ line: i + 1, code: m[2] });
      continue;
    }
    const block = [];
    for (let j = i + 1; j < lines.length; j++) {
      const depth = lines[j].search(/\S/);
      if (depth >= 0 && depth <= m[1].length) break;
      block.push(lines[j]);
    }
    const margin = Math.min(...block.filter((l) => l.trim()).map((l) => l.search(/\S/)));
    out.push({ line: i + 1, code: block.map((l) => l.slice(margin)).join("\n") });
  }
  return out;
}

// What bash says of a script it only reads (bash -n): nothing when it parses.
function parse(code) {
  const tmp = mkdtempSync(join(tmpdir(), "workflow-"));
  try {
    const file = join(tmp, "step.sh");
    // GitHub fills its own ${{ ... }} in before the shell sees the script.
    writeFileSync(file, code.replace(/\$\{\{.*?\}\}/g, "x"));
    return spawnSync("bash", ["-n", file], { encoding: "utf8" }).stderr.trim();
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

test("every workflow's shell script parses", { skip: !bash && "no bash here" }, () => {
  const files = readdirSync(dir).filter((f) => f.endsWith(".yml"));
  assert.ok(files.includes("browser.yml") && files.includes("verify.yml"));
  let count = 0;
  for (const f of files) {
    const found = scripts(readFileSync(join(dir, f), "utf8"));
    assert.ok(found.length, f + " has scripts");
    for (const s of found) {
      assert.equal(parse(s.code), "", `${f}, the script at line ${s.line}`);
      count++;
    }
  }
  assert.ok(count >= 8, "all the scripts were read: " + count);
  // The browser suites' script is read whole, its quoted part with it.
  const suites = scripts(readFileSync(join(dir, "browser.yml"), "utf8")).find((s) => s.code.includes("xargs -P 1"));
  assert.ok(suites && /limit=900; case \{\} in [\w|-]+\) limit=1500;; esac/.test(suites.code) && suites.code.includes("logs/*.failed"));
});

test("the check catches an apostrophe inside a quoted script", { skip: !bash && "no bash here" }, () => {
  const step = (comment) => scripts(`    steps:\n      - name: Run\n        run: |\n          printf x | xargs -I{} bash -c '\n            # ${comment}\n            echo {}'\n          echo done\n      - run: echo one line\n`);
  const [good, line] = step("the suite of the city");
  assert.equal(good.code, "printf x | xargs -I{} bash -c '\n  # the suite of the city\n  echo {}'\necho done");
  assert.equal(line.code, "echo one line");
  assert.equal(parse(good.code), "");
  assert.match(parse(step("the city's suite")[0].code), /unexpected EOF/);
});
