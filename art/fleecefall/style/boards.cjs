// Style guide boards (docs/fleecefall/style-guide.md): a render from board.py with
// labels in the game's own fonts and colours on top.
//   node art/fleecefall/style/boards.cjs <folder with materials.png and shapes.png> <out folder>
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const REPO = path.resolve(__dirname, '../../..');
const [renders, out] = process.argv.slice(2).map((p) => path.resolve(p));
const xs = [133, 400, 667, 934, 1200, 1467];
const boards = {
  materials: {
    title: 'Six material classes',
    sub: 'Every model uses only these. Colour lives in the vertex colours, so there are no textures. Lit like the game: sky and ground hemisphere, warm sun, pink rim light, ACES.',
    items: [
      ['Matte', 'roughness 0.68', 'Wool, grass, rock, cloth'],
      ['Satin', 'roughness 0.42', 'Painted wood, plastic, faces'],
      ['Paint', 'roughness 0.30', 'The rocket hull the garage paints'],
      ['Gloss', 'roughness 0.18', 'Hulls, helmets, candy, eyes'],
      ['Metal', 'roughness 0.25, metallic', 'Chains, bolts, coins, hinges'],
      ['Emit', 'glows at full colour', 'Lights, flames, screens'],
    ],
  },
  shapes: {
    title: 'Shapes: soft, chunky, rounded',
    sub: 'Round every outside edge and every point, so models read cleanly from across the sky and on a phone.',
    items: [
      ['No bevel', 'avoid', 'Edges flicker and read as a glitch'],
      ['Hairline bevel', 'avoid', 'Still reads sharp on a phone'],
      ['House bevel', 'house style', 'About a tenth of the shortest side'],
      ['Sharp point', 'avoid', 'Aliases and reads as a spike'],
      ['Rounded point', 'house style', 'Ends in a ball, a quarter of the base'],
      ['Wool puff', 'house style', 'Overlapping balls in three sizes'],
    ],
  },
};
const css = `
@font-face { font-family: "Lilita One"; src: url("file://${REPO}/assets/display.woff2") format("woff2"); }
@font-face { font-family: "Nunito"; src: url("file://${REPO}/assets/text.woff2") format("woff2"); font-weight: 400 900; }
html, body { margin: 0; width: 1600px; height: 900px; overflow: hidden; }
body { position: relative; color: #fff8ec; font: 600 18px/1.35 "Nunito", sans-serif; }
img { position: absolute; inset: 0; width: 1600px; height: 900px; }
header { position: absolute; left: 56px; top: 40px; width: 1100px; }
h1 { margin: 0; font: 400 52px/1.05 "Lilita One", sans-serif; text-shadow: 0 2px 12px #0b063099; }
header p { margin: 10px 0 0; font-size: 20px; color: #d9cff7; text-shadow: 0 1px 6px #0b0630aa; max-width: 1000px; }
.lab { position: absolute; top: 676px; width: 256px; margin-left: -128px; text-align: center; }
.lab b { display: block; font: 400 30px/1.1 "Lilita One", sans-serif; text-shadow: 0 2px 8px #0b063088; }
.lab i { display: inline-block; margin: 8px 0 6px; padding: 3px 12px; border-radius: 999px; font: 800 15px/1.4 "Nunito", sans-serif; font-style: normal;
         background: #1a0b4ae6; color: #ffcc33; }
.lab i.avoid { color: #1a0b4a; background: #ff8fd0; }
.lab i.house { color: #1a0b4a; background: #7cf0c2; }
.lab span { display: block; font-size: 18px; color: #fff8ec; text-shadow: 0 1px 6px #1a0b4a; }
footer { position: absolute; right: 40px; bottom: 26px; font: 700 14px "Nunito", sans-serif; color: #fff8eccc; }
`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  for (const [name, b] of Object.entries(boards)) {
    const labs = b.items.map(([t, tag, line], i) => {
      const cls = tag === 'avoid' ? 'avoid' : tag === 'house style' ? 'house' : '';
      return `<div class="lab" style="left:${xs[i]}px"><b>${t}</b><i class="${cls}">${tag}</i><span>${line}</span></div>`;
    }).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
      <img src="file://${renders}/${name}.png"><header><h1>${b.title}</h1><p>${b.sub}</p></header>${labs}
      <footer>RocketSheep Fleecefall style guide · rendered in Blender by art/fleecefall/style/board.py</footer></body></html>`;
    const page_ = path.join(out, `${name}.html`);
    fs.writeFileSync(page_, html);
    await page.goto(`file://${page_}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 86 });
    fs.unlinkSync(page_);
  }
  await browser.close();
})();
