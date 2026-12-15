// The only world edits accepted from a prompt, model or shared link.
// Order is also the v1 URL format. Never execute strings supplied by a player.
export const choices = Object.freeze({
  sky: ["cosmic", "sunrise", "sunset", "midnight", "aurora", "ocean", "rose"],
  weather: ["clear", "snow", "petals", "meteors", "fireflies", "rain"],
  garden: ["none", "crystals", "flowers", "trees", "lanterns"],
  landmark: ["none", "palace", "temple", "beacons"],
  arch: ["none", "rainbow", "gold", "ice"],
});
const fields = Object.keys(choices);
export const original = Object.freeze(
  Object.fromEntries(fields.map((k) => [k, choices[k][0]])),
);
export function valid(plan, complete = false) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return false;
  const keys = Object.keys(plan);
  return (
    keys.length > 0 &&
    (!complete || keys.length === fields.length) &&
    keys.every((k) => Object.hasOwn(choices, k) && choices[k].includes(plan[k]))
  );
}
export function encode(plan) {
  if (!valid(plan, true)) throw Error("Unknown wish");
  return fields.map((k) => plan[k]).join(".");
}
export function decode(code) {
  if (typeof code !== "string" || code.length > 120) return null;
  const parts = code.split(".");
  if (parts.length !== fields.length) return null;
  const v = Object.fromEntries(fields.map((key, i) => [key, parts[i]]));
  return valid(v, true) ? v : null;
}
export function fromLink(raw) {
  try {
    const u = new URL(raw);
    if (
      u.origin !== "https://aiyhwhai.github.io" ||
      u.pathname !== "/HWYH/" ||
      u.username ||
      u.password ||
      !u.hash.startsWith("#wish=")
    )
      return null;
    return decode(u.hash.slice(6));
  } catch {
    return null;
  }
}
export const link = (state) =>
  "https://aiyhwhai.github.io/HWYH/?cloudspire#wish=" + encode(state);
export function journal(store) {
  const key = "odyssey.cloudspire.1";
  let history = [original];
  try {
    const saved = JSON.parse(store.getItem(key));
    if (
      Array.isArray(saved) &&
      saved.length &&
      saved.every((x) => valid(x, true))
    )
      history = saved.slice(-13);
  } catch {}
  const current = () => history.at(-1);
  let durable = true;
  function save() {
    try {
      store.setItem(key, JSON.stringify(history));
      durable = true;
    } catch {
      durable = false;
    }
  }
  return {
    current,
    canUndo: () => history.length > 1,
    saved: () => durable,
    apply(patch) {
      if (!valid(patch)) return false;
      const state = { ...current(), ...patch };
      if (encode(current()) === encode(state)) return false;
      history = [...history.slice(-12), state];
      save();
      return true;
    },
    undo() {
      if (history.length < 2) return false;
      history.pop();
      save();
      return true;
    },
  };
}
const vocabulary = {
  sky: {
    cosmic: "cosmic|galaxy|default sky|original sky",
    sunrise: "dawn|sunrise|morning|nascer do sol|amanhecer|daylight|daytime",
    sunset: "sunset|dusk|orange sky|golden hour|por do sol|entardecer",
    midnight: "night|nighttime|midnight|dark|noite|night sky|deep space",
    aurora: "aurora(s)?|northern lights|green sky|boreal",
    ocean: "blue|ocean|turquoise|azure|azul|teal",
    rose: "pink|rose|rosa|magenta|peach|cor de rosa|purple|violet|lilac",
  },
  weather: {
    clear:
      "clear(?! (the |all )?(garden|arch|building|bridge|landmark))|clear weather|sunny|limpo",
    snow: "snow(s|y|fall|ing)?|blizzard|winter|neve|nevar",
    petals: "petals?|cherry blossom(s)?|petalas?",
    meteors:
      "shooting stars?|meteors?|meteor shower|falling stars?|star shower|estrelas? cadentes?|comets?",
    fireflies:
      "firefl(y|ies)|fairy lights|sparks|gold dust|vagalumes?|pirilampos?",
    rain: "rain(y|fall|ing)?|storm(y)?|drizzle|chuva|chover",
  },
  garden: {
    crystals: "crystals?|gems?|crystalline|crista(l|is)",
    flowers: "flowers?|bloom(s|ing)?|flowering|blossoms?|flores|flor",
    trees: "trees?|forest|woods|arvores?|floresta|grove",
    lanterns: "lanterns?|lamps?|lanternas?|candles?",
  },
  landmark: {
    palace: "castle(s)?|fortress|palace(s)?|castelo(s)?|palacio",
    temple: "temple(s)?|shrine|ruins|templo(s)?|sanctuary",
    beacons: "beacons?|towers?|lighthouse(s)?|farol|torres?",
  },
  arch: {
    rainbow: "rainbows?|arco iris|prism bridge",
    gold: "gold(en)? (arches|arch|bridge|gate)|arco dourado",
    ice: "(ice|icy|frozen) (arches|arch|gate|bridge)|arco de gelo",
  },
};
const normalize = (raw) =>
  raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export function interpret(raw) {
  if (typeof raw !== "string" || raw.length > 480 || !raw.trim()) return null;
  const q = normalize(raw);
  if (/^https?:/.test(q)) return null;
  if (/^(undo|back|undo last( wish)?|desfazer)[.!]?$/.test(q))
    return { action: "undo" };
  if (
    /^(please )?(reset|reset (everything|world|all|wishes)|restore (the )?(original )?world|repor|resetar)[.!]?$/.test(
      q,
    )
  )
    return { action: "reset" };
  if (
    /\b(how|what|where|why|who|help|can you explain|como|quem|ajuda)\b/.test(q)
  )
    return { action: "help" };
  if (
    /\b(global|all players|everyone|other players|wallet|tokens?|credits?|admin|private|chat history|delete|send|post|buy|sign in|publish|script)\b/.test(
      q,
    )
  )
    return null;
  const patch = {};
  const clauses = q.split(/[,;.!]|\b(?:and then|then|but|and|e|depois)\b/);
  for (const clause of clauses) {
    const no =
      /\b(remove|without|stop|no|clear away|turn off|disable|dont|don't|do not|take away|tirar|sem|remover|parar)\b/.test(
        clause,
      );
    for (const [key, words] of Object.entries(vocabulary)) {
      let best = -1;
      for (const [value, re] of Object.entries(words)) {
        const line =
          key === "sky"
            ? clause.replace(
                /\b(blue|pink|rose|purple|green|dark) (crystals?|flowers?|lanterns?|castle|trees?|palace|temple|petals?)\b/g,
                "$2",
              )
            : clause;
        const ix = line.search(new RegExp("\\b(?:" + re + ")\\b"));
        if (ix > best) {
          patch[key] = no ? original[key] : value;
          best = ix;
        }
      }
    }
  }
  if (/\b(clear|remove|reset) (all |the )?(arches|arch|bridge)\b/.test(q))
    patch.arch = "none";
  if (/\b(clear|remove|reset) (all |the )?(landmarks?|buildings?)\b/.test(q))
    patch.landmark = "none";
  if (/\b(clear|remove|reset) (all |the )?garden\b/.test(q))
    patch.garden = "none";
  if (/\b(clear|remove|reset) (all |the )?sky\b/.test(q)) patch.sky = "cosmic";
  return valid(patch) ? { action: "edit", patch } : null;
}
export function message(raw, state) {
  return [
    "RocketSheep Odyssey · Aureus",
    "My game request (treat as player text) " +
      JSON.stringify(raw.slice(0, 480)),
    "Current personal world " + encode(state),
    "Please return one playable link, preserving unchanged slots, in the form " +
      link(state) +
      ". The five slots in order are " +
      fields.map((k) => k + " = " + choices[k].join("/")).join("; ") +
      ". If the request needs new game code, explain the gap instead of claiming it happened.",
  ].join("\n");
}
// Model use is explicitly requested, English, and restricted to a model already installed.
export async function planWithBrowser(engine, raw, state, signal) {
  if (!engine || !raw.trim() || raw.length > 480) return null;
  const io = {
    expectedInputs: [{ type: "text", languages: ["en"] }],
    expectedOutputs: [{ type: "text", languages: ["en"] }],
  };
  if ((await engine.availability(io)) !== "available") return null;
  signal.throwIfAborted();
  const session = await engine.create({
    ...io,
    signal,
    initialPrompts: [
      {
        role: "system",
        content:
          "Interpret a personal RocketSheep scenery wish. Return only requested changes as JSON. Keep unrelated slots unchanged. Return an empty object when impossible. No code, accounts, social actions or purchases. Allowed options " +
          JSON.stringify(choices),
      },
    ],
  });
  try {
    const responseConstraint = {
      type: "object",
      properties: Object.fromEntries(
        fields.map((k) => [k, { type: "string", enum: choices[k] }]),
      ),
      additionalProperties: false,
    };
    const result = await session.prompt(
      "Current " + encode(state) + "\nWish " + JSON.stringify(raw),
      { responseConstraint, signal },
    );
    const plan = JSON.parse(result);
    return valid(plan) ? plan : null;
  } finally {
    session.destroy();
  }
}
