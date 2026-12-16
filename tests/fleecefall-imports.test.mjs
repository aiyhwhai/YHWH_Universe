// Every name a Fleecefall module takes from a sibling module is imported, and
// every import names something its module exports.
//
// Merges keep touching the long import lines at the top of each module, because
// every change to a sibling moves its ?v= stamp. PR 22's merge dropped
// setDetail from main.js's import: main.js still called it, so the game stopped
// at boot with "setDetail is not defined", which no unit test could see because
// that line only runs in a browser. This reads every module in fleecefall/src
// and fails on a bare use of another module's export that the file neither
// imports nor declares, and on an import of a name the module does not export
// (which stops the whole game from loading).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const src = new URL("../fleecefall/src/", import.meta.url);
const files = [
  ...readdirSync(src).filter((f) => f.endsWith(".js")),
  ...readdirSync(new URL("strings/", src))
    .filter((f) => f.endsWith(".js"))
    .map((f) => "strings/" + f),
];
const read = (f) => readFileSync(new URL(f, src), "utf8");

// The code with comments gone and the insides of strings, templates and
// regular expressions blanked; a template's ${...} expressions stay as code.
export function codeOnly(text) {
  let i = 0;
  let out = "";
  let last = "";
  const n = text.length;
  const regexMayStart = () => !last || /[(,=:[!&|?{};+\-*%<>~^]/.test(last) || /\b(return|typeof|case|in|of|void|delete|new|throw|else|do|yield|await)$/.test(out.trimEnd());
  function code(untilBrace) {
    let depth = 0;
    while (i < n) {
      const c = text[i];
      const d = text[i + 1];
      if (c === "/" && d === "/") {
        while (i < n && text[i] !== "\n") i++;
        continue;
      }
      if (c === "/" && d === "*") {
        const end = text.indexOf("*/", i + 2);
        const stop = end < 0 ? n : end + 2;
        out += " " + "\n".repeat(text.slice(i, stop).split("\n").length - 1);
        i = stop;
        continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < n && text[j] !== c && text[j] !== "\n") j += text[j] === "\\" ? 2 : 1;
        i = j + 1;
        out += '""';
        last = '"';
        continue;
      }
      if (c === "`") {
        i++;
        out += '"';
        template();
        out += '"';
        last = '"';
        continue;
      }
      if (c === "/" && regexMayStart()) {
        let j = i + 1;
        let inClass = false;
        while (j < n && text[j] !== "\n") {
          if (text[j] === "\\") j++;
          else if (text[j] === "[") inClass = true;
          else if (text[j] === "]") inClass = false;
          else if (text[j] === "/" && !inClass) break;
          j++;
        }
        j++;
        while (j < n && /[a-z]/i.test(text[j])) j++;
        i = j;
        out += '""';
        last = '"';
        continue;
      }
      if (untilBrace) {
        if (c === "{") depth++;
        else if (c === "}") {
          if (depth === 0) {
            i++;
            return;
          }
          depth--;
        }
      }
      out += c;
      if (!/\s/.test(c)) last = c;
      i++;
    }
  }
  // A template's text is blanked but keeps its line breaks, so line numbers stay true.
  function template() {
    while (i < n) {
      const c = text[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === "`") {
        i++;
        return;
      }
      if (c === "$" && text[i + 1] === "{") {
        i += 2;
        out += '" + (';
        code(true);
        out += ') + "';
        continue;
      }
      if (c === "\n") out += "\n";
      i++;
    }
  }
  code(false);
  return out;
}

const ID = /[A-Za-z_$][\w$]*/g;
const names = (s) => s.match(ID) || [];

// What a module exports, read from its code.
function exportsOf(code) {
  const out = new Set();
  for (const m of code.matchAll(/\bexport\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  for (const m of code.matchAll(/\bexport\s*\{([^}]*)\}/g))
    for (const part of m[1].split(",")) {
      const p = part.trim().split(/\s+as\s+/);
      if (p[0]) out.add((p[1] || p[0]).trim());
    }
  return out;
}

// The static imports in a module's own text: local names and where from.
function importsOf(text) {
  const out = [];
  for (const m of text.matchAll(/^\s*import\s+([^"';]*?)\s+from\s+["']([^"']+)["']/gm)) {
    const [, what, from] = m;
    const local = [];
    const wanted = [];
    const braces = /\{([^}]*)\}/.exec(what);
    if (braces)
      for (const part of braces[1].split(",")) {
        const p = part.trim().split(/\s+as\s+/);
        if (!p[0]) continue;
        wanted.push(p[0].trim());
        local.push((p[1] || p[0]).trim());
      }
    const star = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(what);
    if (star) local.push(star[1]);
    const def = /^([A-Za-z_$][\w$]*)/.exec(what.trim());
    if (def) local.push(def[1]);
    out.push({ from, local, wanted, line: text.slice(0, m.index).split("\n").length });
  }
  return out;
}

// Names the module itself declares anywhere: functions, classes, variables
// and destructured variables, parameters, and caught errors. Generous on
// purpose, so a local that shares a sibling's export name never counts as a
// missing import.
function declaredIn(code) {
  const out = new Set();
  for (const m of code.matchAll(/\b(?:function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  for (const m of code.matchAll(/\b(?:const|let|var)\b/g)) for (const x of bindings(code, m.index + m[0].length)) out.add(x);
  // Parameters: any parenthesised list followed by an arrow or a body.
  for (const m of code.matchAll(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*(?:=>|\{)/g)) for (const x of names(m[1])) out.add(x);
  for (const m of code.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)) out.add(m[1]);
  for (const m of code.matchAll(/\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g)) out.add(m[1]);
  return out;
}

// The names one const, let or var statement binds, every declarator of it
// (const a = 1, b = [c, d]), destructuring patterns included.
function bindings(code, i) {
  const parts = [];
  let depth = 0;
  let part = "";
  for (; i < code.length; i++) {
    const c = code[i];
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) {
      if (--depth < 0) break;
    } else if (depth === 0 && c === ";") break;
    else if (depth === 0 && c === ",") {
      parts.push(part);
      part = "";
      continue;
    } else if (depth === 0 && c === "\n") {
      const before = part.trimEnd().slice(-1);
      const after = code.slice(i + 1).trimStart()[0] || "";
      if (!",=+-*/?:&|(".includes(before) && !".?:+-*/&|,)".includes(after)) break;
    }
    part += c;
  }
  parts.push(part);
  const out = [];
  for (const p of parts) {
    // The binding is what comes before the first = (or of / in) outside brackets.
    let d = 0;
    let end = p.length;
    for (let j = 0; j < p.length; j++) {
      if ("([{".includes(p[j])) d++;
      else if (")]}".includes(p[j])) d--;
      else if (d === 0 && p[j] === "=" && p[j + 1] !== ">" && p[j + 1] !== "=") {
        end = j;
        break;
      }
    }
    out.push(...names(p.slice(0, end).replace(/\s(of|in)\s[\s\S]*$/, "")));
  }
  return out;
}

// Bare uses of a name: not a property (a.name, a?.name), not an object key,
// and not a method being defined (name(...) { ... }, as in an object or class).
function usesOf(code, name) {
  const lines = [];
  const re = new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}(?![\\w$])`, "g");
  for (const m of code.matchAll(re)) {
    const before = code.slice(0, m.index).trimEnd();
    const after = code.slice(m.index + name.length).trimStart();
    if (after.startsWith(":") && !after.startsWith("::") && /[{,]$/.test(before)) continue;
    if (after.startsWith("(")) {
      let d = 0;
      let j = m.index + name.length;
      for (; j < code.length; j++) {
        if (code[j] === "(") d++;
        else if (code[j] === ")" && --d === 0) break;
      }
      if (code.slice(j + 1).trimStart().startsWith("{") && (/(^|[{},;]|\b(?:get|set|async|static))$/.test(before) || /\n\s*$/.test(code.slice(0, m.index)))) continue;
    }
    lines.push(code.slice(0, m.index).split("\n").length);
  }
  return lines;
}

const modules = new Map(
  files.map((f) => {
    const text = read(f);
    const code = codeOnly(text);
    return [f, { text, code, exports: exportsOf(code), imports: importsOf(text) }];
  }),
);

test("the reader sees code, not comments, strings or patterns", () => {
  const code = codeOnly('a(); // b()\n/* c() */ const s = "d()" + `e ${f()} g` + /h()/.source; i(\'j\');');
  for (const x of ["a", "f", "i", "s"]) assert.ok(usesOf(code, x).length, x);
  for (const x of ["b", "c", "d", "e", "g", "h", "j"]) assert.equal(usesOf(code, x).length, 0, x);
  // The very mistake this guards against: a call with its import gone.
  const text = 'import { loadOverrides, dispose } from "./models.js?v=1";\nexport async function boot() {\n  setDetail("phone");\n}\n';
  assert.ok(!importsOf(text)[0].local.includes("setDetail"));
  assert.ok(!declaredIn(codeOnly(text)).has("setDetail"));
  assert.deepEqual(usesOf(codeOnly(text), "setDetail"), [3]);
  // Locals that share a sibling's export name are not imports to miss.
  const locals = codeOnly("const c = ctx, t = c.now + 1;\nlet open = false, price = shop(k)?.price;\nfor (const [k, move] of list) go(k, move);\nconst o = { dispose() {}, flag(r) {\n}, get place() { return 1; } };");
  const own = declaredIn(locals);
  for (const x of ["c", "t", "open", "price", "k", "move"]) assert.ok(own.has(x), x + " is declared");
  for (const x of ["dispose", "flag", "place"]) assert.equal(usesOf(locals, x).length, 0, x + " is a method being defined");
  assert.equal(usesOf(locals, "shop").length, 1, "a call is a use");
});

test("every module imports what it uses from its siblings", () => {
  // Who exports each name.
  const owners = new Map();
  for (const [f, m] of modules) for (const x of m.exports) owners.set(x, [...(owners.get(x) || []), f]);
  assert.ok(owners.get("setDetail")?.includes("models.js"), "models.js exports setDetail");
  const missing = [];
  for (const [f, m] of modules) {
    const own = declaredIn(m.code);
    const imported = new Set(m.imports.flatMap((i) => i.local));
    const body = m.code.replace(/^\s*import\s[^;]*;/gm, (x) => "\n".repeat(x.split("\n").length - 1));
    for (const [name, from] of owners) {
      if (m.exports.has(name) || own.has(name) || imported.has(name) || from.includes(f)) continue;
      const at = usesOf(body, name);
      if (at.length) missing.push(`${f}:${at[0]} uses ${name} from ${from.join(" or ")} without importing it`);
    }
  }
  assert.deepEqual(missing, [], "a merge may have dropped an import");
});

test("every import names a file that exists and something it exports", () => {
  const wrong = [];
  for (const [f, m] of modules)
    for (const imp of m.imports) {
      if (!imp.from.startsWith(".")) continue;
      const path = new URL(imp.from.replace(/\?.*$/, ""), new URL(f, src));
      if (!existsSync(path)) {
        wrong.push(`${f}:${imp.line} imports ${imp.from}, which does not exist`);
        continue;
      }
      const rel = path.href.slice(src.href.length);
      const target = modules.get(rel)?.exports ?? exportsOf(codeOnly(readFileSync(path, "utf8")));
      if (/\bexport\s*\*/.test(readFileSync(path, "utf8"))) continue;
      for (const x of imp.wanted) if (x !== "default" && !target.has(x)) wrong.push(`${f}:${imp.line} imports ${x} from ${imp.from.replace(/\?.*$/, "")}, which does not export it`);
    }
  assert.deepEqual(wrong, []);
});
