// The Fleecefall style guide (build list A9 and I4), docs/fleecefall/style-guide.md,
// kept true by the game itself. The island HUD, the screen the guide is applied
// to, uses only the guide's design tokens; its text and icons stay readable
// over any background the 3D world can put behind them; its type follows the
// text-size setting and its buttons are big enough to tap. Every token is in
// the guide and the guide names no token the game lacks. Every Blender model
// uses only the six material classes. The palette and icon sheets the guide
// shows are drawn from the game's own CSS and data, so they are current.
// Run node tests/fleecefall-style.test.mjs --write after changing a token, a
// district colour, a light or an icon.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const write = process.argv.includes("--write");
const css = read("fleecefall/fleecefall.css");
const guide = read("docs/fleecefall/style-guide.md");

// ---- Tokens ---------------------------------------------------------------
const rootBlock = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")));
const tokens = Object.fromEntries([...rootBlock.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const colourTokens = Object.fromEntries(Object.entries(tokens).filter(([, v]) => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)));

// The controls and the HUD: from the chips to the touch controls.
const hudStart = css.indexOf("/* Chips and round buttons.");
const hudEnd = css.indexOf("/* Touch */");
const hud = css.slice(hudStart, hudEnd);
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\("[^"]*"\)/g, "url()");

test("the island HUD uses only the style guide's tokens", () => {
  assert.ok(hudStart > 0 && hudEnd > hudStart, "the HUD section markers are in fleecefall.css");
  const raw = [];
  strip(hud)
    .split("\n")
    .forEach((line, i) => {
      const bad = line.match(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(|:\s*(white|black|red|green|blue|yellow|pink|orange|purple)\b/i);
      if (bad && !/^\s*(#[\w-]+|[.#][\w.#\s,:>[\]="-]+)\s*[,{]\s*$/.test(line)) raw.push(`${i + 1}: ${line.trim()}`);
    });
  assert.deepEqual(raw, [], "raw colours in the HUD section; use a token from :root instead");
  // Every var() the HUD uses exists.
  const used = new Set([...hud.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
  for (const t of used) assert.ok(t in tokens || t === "--i", `${t} is not a token`);
  // ui.js colours nothing itself.
  assert.doesNotMatch(read("fleecefall/src/ui.js"), /style\.color\s*=\s*["']#/, "ui.js sets a raw colour");
});

// ---- Contrast (WCAG 2.2) --------------------------------------------------
const rgba = (hex) => {
  const h = hex.replace("#", "");
  const n = h.length <= 4 ? [...h].map((c) => parseInt(c + c, 16)) : h.match(/../g).map((c) => parseInt(c, 16));
  return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] / 255 : 1 };
};
const over = (top, under) => ({
  r: top.r * top.a + under.r * (1 - top.a),
  g: top.g * top.a + under.g * (1 - top.a),
  b: top.b * top.a + under.b * (1 - top.a),
  a: 1,
});
const lum = ({ r, g, b }) => {
  const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// The worst backdrops the 3D world can give: white (a bright sky or the meadow
// in the sun), black, and the meadow's own green.
const backdrops = ["#ffffff", "#000000", "#8fdc7a"].map(rgba);
const tok = (name) => rgba(colourTokens[name] ?? assert.fail(`${name} is not a colour token`));
// [what, text token, background token(s), minimum]. Several backgrounds: a gradient's stops.
export const pairs = [
  ["Wool and medal counts on the HUD glass", "--text", ["--hud-glass"], 4.5],
  ["The goal line on the HUD glass", "--soft", ["--hud-glass"], 4.5],
  ["A Wool gain on the HUD glass", "--mint", ["--hud-glass"], 4.5],
  ["A Wool spend on the HUD glass", "--coral", ["--hud-glass"], 4.5],
  ["The medal icon on the HUD glass", "--gold", ["--hud-glass"], 3],
  ["The Wool icon on the HUD glass", "--wool", ["--hud-glass"], 3],
  ["Lessons", "--text", ["--scrim"], 4.5],
  ["A finished lesson", "--text", ["--done"], 4.5],
  ["Toasts", "--text", ["--scrim-strong"], 4.5],
  ["A big toast, ink on the pink to violet gradient", "--ink", ["--pink", "--violet"], 4.5],
  ["The action prompt", "--ink", ["--paper"], 4.5],
  ["Keys on the prompt", "--text", ["--ink"], 4.5],
  ["Primary buttons, ink on the gold gradient", "--ink", ["--primary-top", "--primary-bottom"], 4.5],
  ["Panel text", "--text", ["--panel"], 4.5],
  ["Panel small print", "--soft", ["--panel"], 4.5],
  ["Gold on a panel", "--gold", ["--panel"], 4.5],
  ["Mint on a panel", "--mint", ["--panel"], 4.5],
  ["The focus ring against the night", "--gold", ["--ink"], 3],
];

test("HUD and panel text stays readable over any background the world can put behind it", () => {
  const low = [];
  for (const [what, fg, bgs, min] of pairs)
    for (const bg of bgs)
      for (const back of backdrops) {
        const b = over(tok(bg), back);
        const r = ratio(over(tok(fg), b), b);
        if (r < min) low.push(`${what}: ${fg} on ${bg} over rgb(${back.r},${back.g},${back.b}) is ${r.toFixed(2)}:1, needs ${min}:1`);
      }
  assert.deepEqual(low, []);
});

test("HUD type follows the text-size setting and its buttons are big enough to tap", () => {
  const sizes = [...strip(hud).matchAll(/font(?:-size)?:\s*([^;]+);/g)].map((m) => m[1]);
  for (const s of sizes) {
    if (/^(inherit|\d*\.?\d+em)$/.test(s.trim()) || /^\d{3}$/.test(s.trim()) || /^(400|600|700|800|900)$/.test(s.trim())) continue;
    const px = s.match(/calc\((\d+)px \* var\(--scale\)\)/);
    assert.ok(px, `"${s}" must be calc(<n>px * var(--scale)) so the text-size setting scales it`);
    assert.ok(+px[1] >= 13, `"${s}" is under 13 px`);
  }
  assert.ok(parseInt(tokens["--tap"]) >= 44, "--tap is at least 44 px");
  assert.match(hud, /\.round \{[^}]*width: var\(--tap\);[^}]*height: var\(--tap\);/);
});

test("every token is in the style guide, and the guide names no token the game lacks", () => {
  const documented = new Set([...guide.matchAll(/^\| `(--[\w-]+)`/gm)].map((m) => m[1]));
  const missing = Object.keys(tokens).filter((t) => !documented.has(t));
  assert.deepEqual(missing, [], "tokens missing from the guide's token tables");
  const stale = [...documented].filter((t) => !(t in tokens));
  assert.deepEqual(stale, [], "the guide lists tokens fleecefall.css does not have");
  // The values the guide prints are the values the game uses.
  for (const m of guide.matchAll(/^\| `(--[\w-]+)` \| `([^`]+)` \|/gm))
    assert.equal(m[2], tokens[m[1]], `${m[1]} in the guide`);
});

// ---- Materials ------------------------------------------------------------
// art/fleecefall/sheep/cast.py, g_class_mat: roughness and metalness per class
// (glass: art/fleecefall/sheep/gallery.py, for the clear parts over a pilot's
// face; gloss fleece: gallery_b4.py, a fleece of glass, named so that the
// fleece dye and the phone copies know it is wool).
export const classes = {
  matte: { roughness: 0.68, metallic: 0 },
  satin: { roughness: 0.42, metallic: 0 },
  paint: { roughness: 0.3, metallic: 0 },
  gloss: { roughness: 0.18, metallic: 0 },
  "gloss fleece": { roughness: 0.12, metallic: 0 },
  metal: { roughness: 0.25, metallic: 1 },
  emit: { roughness: 0.2, metallic: 0 },
  glass: { roughness: 0.06, metallic: 0 },
};
function glbJson(path) {
  const b = readFileSync(path);
  assert.equal(b.readUInt32LE(0), 0x46546c67, path + " is not a glTF binary");
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
}

test("every Blender model uses only the eight material classes, with no textures", () => {
  const map = JSON.parse(read("fleecefall/models.json"));
  const seen = new Set();
  let files = 0;
  for (const e of Object.values(map))
    for (const url of [e.url, e.phone].filter(Boolean)) {
      const path = fileURLToPath(new URL(url.replace(/\?.*$/, ""), new URL("fleecefall/models.json", root)));
      const json = glbJson(path);
      files++;
      assert.ok(!json.images?.length && !json.textures?.length, `${url} has textures`);
      for (const m of json.materials || []) {
        const k = m.name.match(/^FFH GLB (matte|satin|paint|gloss fleece|gloss|metal|emit|glass)\b/)?.[1];
        assert.ok(k, `${url}: material "${m.name}" is not one of the eight classes`);
        // Nothing but emit carries a part's name: a class is its whole name.
        if (k !== "emit") assert.equal(m.name, "FFH GLB " + k, `${url}: material "${m.name}"`);
        const pbr = m.pbrMetallicRoughness || {};
        // Blender writes 32-bit floats: 0.3 comes back as 0.30000001.
        const near = (a, b) => Math.abs(a - b) < 1e-4;
        assert.ok(near(pbr.roughnessFactor ?? 1, classes[k].roughness), `${url}: ${m.name} roughness ${pbr.roughnessFactor}`);
        assert.ok(near(pbr.metallicFactor ?? 1, classes[k].metallic), `${url}: ${m.name} metalness ${pbr.metallicFactor}`);
        // Only glass is see-through: blended, faint and one-sided, so a dome
        // over a face shows two thin layers at most.
        if (k === "glass") {
          assert.equal(m.alphaMode, "BLEND", `${url}: ${m.name} is blended`);
          assert.ok((pbr.baseColorFactor?.[3] ?? 1) <= 0.2, `${url}: ${m.name} is faint`);
          assert.ok(!m.doubleSided, `${url}: ${m.name} is one-sided`);
        } else assert.ok(!m.alphaMode || m.alphaMode === "OPAQUE", `${url}: ${m.name} is opaque`);
        if (k === "emit") assert.ok(Math.max(...(m.emissiveFactor || [0])) > 0, `${url}: ${m.name} glows`);
        else assert.ok(!m.emissiveFactor || Math.max(...m.emissiveFactor) === 0, `${url}: ${m.name} does not glow`);
        seen.add(k);
      }
    }
  assert.ok(files >= 50, "full and phone models were checked");
  assert.deepEqual([...seen].sort(), Object.keys(classes).sort());
});

// ---- The sheets in the guide ----------------------------------------------
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const FONT = "font-family='Nunito, Segoe UI, sans-serif'";
function swatch(x, y, name, value, w = 170) {
  const c = rgba(value);
  const hex = (v) => `#${[v.r, v.g, v.b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
  const box = (fill, extra = "") => `<rect x='${x}' y='${y}' width='${w}' height='64' rx='14' fill='${fill}'${extra}/>`;
  // A translucent token shows over the night on the left and the meadow on the
  // right, the two backdrops it meets in the game.
  let art = box(hex(c), " stroke='#ffffff26'");
  let face = c;
  if (c.a < 1) {
    const m = Math.round(w * 0.66);
    art = `${box("#20105b")}<path d='M${x + m} ${y}h${w - m - 14}a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14h-${w - m - 14}z' fill='#8fdc7a'/>${box(hex(c), ` fill-opacity='${c.a.toFixed(2)}' stroke='#ffffff26'`)}`;
    face = over(c, rgba("#20105b"));
  }
  const label = lum(face) > 0.35 ? "#1a0b4a" : "#fff8ec";
  return `${art}<text x='${x + 12}' y='${y + 27}' ${FONT} font-weight='800' font-size='15' fill='${label}'>${esc(name)}</text><text x='${x + 12}' y='${y + 49}' ${FONT} font-weight='600' font-size='13' fill='${label}' fill-opacity='0.85'>${esc(value)}</text>`;
}
async function paletteSvg() {
  const { districts } = await import("../fleecefall/src/data.js");
  const engine = read("fleecefall/src/engine.js");
  const pick = (re, what) => engine.match(re)?.slice(1) ?? assert.fail(`engine.js: ${what}`);
  const [fog] = pick(/new T\.Fog\("(#\w+)"/, "fog");
  const [hemiSky, hemiGround] = pick(/HemisphereLight\("(#\w+)", "(#\w+)"/, "hemisphere");
  const [sun] = pick(/const sun = new T\.DirectionalLight\("(#\w+)"/, "sun");
  const [rim] = pick(/const rim = new T\.DirectionalLight\("(#\w+)"/, "rim");
  const [top, mid, bottom] = pick(/top: \{ value: new T\.Color\("(#\w+)"\) \},\s*mid: \{ value: new T\.Color\("(#\w+)"\) \},\s*bottom: \{ value: new T\.Color\("(#\w+)"\) \}/, "sky dome");
  const groups = [
    ["The night and the text", ["--ink", "--night", "--panel", "--text", "--soft", "--line", "--line-strong"].map((t) => [t, tokens[t]])],
    ["Pastel accents", ["--gold", "--pink", "--mint", "--sky", "--violet", "--coral", "--wool"].map((t) => [t, tokens[t]])],
    ["Rewards, flames and buttons", ["--bronze", "--silver", "--flame", "--flame-tip", "--primary-top", "--primary-bottom", "--gold-glow"].map((t) => [t, tokens[t]])],
    ["Surfaces over the world", ["--glass", "--hud-glass", "--scrim", "--scrim-strong", "--paper", "--done", "--track"].map((t) => [t, tokens[t]])],
    ["Districts (data.js)", [["Home", "#ffcc33"], ...Object.values(districts).map((d) => [d.name, d.color])]],
    ["Sky and light (engine.js)", [["Sky top", top], ["Sky middle", mid], ["Sky bottom", bottom], ["Fog", fog], ["Hemisphere sky", hemiSky], ["Hemisphere ground", hemiGround], ["Sun", sun], ["Rim light", rim]]],
  ];
  let y = 96;
  let body = "";
  for (const [title, items] of groups) {
    body += `<text x='40' y='${y}' font-family='Lilita One, Nunito, sans-serif' font-size='22' fill='#fff8ec'>${esc(title)}</text>`;
    y += 14;
    items.forEach(([n, v], i) => (body += swatch(40 + (i % 8) * 182, y + Math.floor(i / 8) * 76, n, v)));
    y += Math.ceil(items.length / 8) * 76 + 34;
  }
  const h = y;
  return `<svg xmlns='http://www.w3.org/2000/svg' width='1520' height='${h}' viewBox='0 0 1520 ${h}'>\n<!-- Written by tests/fleecefall-style.test.mjs from fleecefall.css, data.js and engine.js. -->\n<rect width='1520' height='${h}' rx='24' fill='#1a0b4a'/><text x='40' y='54' font-family='Lilita One, Nunito, sans-serif' font-size='32' fill='#fff8ec'>RocketSheep Fleecefall palette</text>\n${body}\n</svg>\n`;
}
function iconsSvg() {
  const icons = [...css.matchAll(/\.ico\.(\w+)\s*\{([^}]*)\}/g)]
    .map(([, name, rule]) => ({ name, rule, svg: rule.match(/url\("data:image\/svg\+xml,([^"]+)"\)/)?.[1] }))
    .filter((i, k, all) => i.svg && all.findIndex((j) => j.name === i.name) === k);
  const meaning = { wool: "Wool", medal: "Medals", sound: "Sound", map: "Star map", build: "Build", menu: "Pause menu", home: "Home", rotate: "Rotate", sync: "Account and backup", camera: "Photo mode" };
  let body = "";
  icons.forEach((ic, i) => {
    const x = 40 + i * 150;
    const colour = /background:\s*var\((--[\w-]+)\)/.exec(ic.rule)?.[1];
    const fill = colour ? tokens[colour] : tokens["--text"];
    const inner = decodeURIComponent(ic.svg)
      .replace(/^<svg[^>]*>/, "")
      .replace(/<\/svg>$/, "")
      .replace(/'black'/g, `'${fill}'`);
    const attrs = decodeURIComponent(ic.svg).match(/^<svg([^>]*)>/)[1].replace(/xmlns='[^']*'/, "").replace(/viewBox='[^']*'/, "").replace(/'black'/g, `'${fill}'`);
    body += `<rect x='${x}' y='70' width='120' height='120' rx='28' fill='${tokens["--hud-glass"].slice(0, 7)}'/>`;
    const own = /\bfill=/.test(attrs) ? "" : `fill='${fill}' `;
    body += `<svg x='${x + 30}' y='100' width='60' height='60' viewBox='0 0 24 24' ${own}${attrs.trim()}>${inner}</svg>`;
    body += `<text x='${x + 60}' y='218' text-anchor='middle' ${FONT} font-weight='800' font-size='15' fill='#fff8ec'>${esc(meaning[ic.name] || ic.name)}</text>`;
    body += `<text x='${x + 60}' y='238' text-anchor='middle' ${FONT} font-weight='600' font-size='12' fill='#d9cff7'>.ico.${ic.name}</text>`;
  });
  const w = 80 + icons.length * 150 - 30;
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='270' viewBox='0 0 ${w} 270'>\n<!-- Written by tests/fleecefall-style.test.mjs from the icon masks in fleecefall.css. -->\n<rect width='${w}' height='270' rx='24' fill='#20105b'/><text x='40' y='48' font-family='Lilita One, Nunito, sans-serif' font-size='26' fill='#fff8ec'>Icons: one colour, a 24-unit grid, filled shapes</text>\n${body}\n</svg>\n`;
}

test("every icon is a one-colour mask on a 24-unit grid, named in the guide", () => {
  const icons = [...css.matchAll(/\.ico\.(\w+)\s*\{[^}]*url\("data:image\/svg\+xml,([^"]+)"\)/g)];
  assert.ok(icons.length >= 9, "the icon set");
  for (const [, name, data] of icons) {
    const svg = decodeURIComponent(data);
    assert.match(svg, /viewBox='0 0 24 24'/, `${name} is on the 24-unit grid`);
    assert.doesNotMatch(svg, /<(text|image)\b/, `${name} has no text or pictures`);
    const colours = new Set([...svg.matchAll(/(?:fill|stroke)='([^']+)'/g)].map((m) => m[1]).filter((c) => c !== "none"));
    assert.ok([...colours].every((c) => c === "black"), `${name} is one colour (a mask): ${[...colours]}`);
    assert.ok(guide.includes("`.ico." + name + "`"), `.ico.${name} is in the guide`);
  }
});

test("the palette and icon sheets in the style guide are current", async () => {
  const sheets = { "docs/fleecefall/style/palette.svg": await paletteSvg(), "docs/fleecefall/style/icons.svg": iconsSvg() };
  for (const [path, svg] of Object.entries(sheets)) {
    if (write) writeFileSync(new URL(path, root), svg);
    assert.equal(read(path), svg, `${path} is stale: run node tests/fleecefall-style.test.mjs --write`);
    assert.ok(guide.includes(path.replace("docs/fleecefall/", "")), `the guide shows ${path}`);
  }
});
