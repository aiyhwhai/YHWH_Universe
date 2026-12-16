// No signing keys, repository access or writable RPC methods in this service.
const MINT = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
const program = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export function eligible(payload, owner) {
  const accounts = payload?.result?.value;
  if (
    payload?.error ||
    !Array.isArray(accounts) ||
    !Number.isSafeInteger(payload.result.context?.slot)
  )
    throw Error("rpc");
  const keys = new Set();
  let total = 0n,
    scale = null;
  for (const { pubkey, account } of accounts) {
    const info = account?.data?.parsed?.info,
      value = info?.tokenAmount;
    if (
      !pubkey ||
      keys.has(pubkey) ||
      account?.owner !== program ||
      account.data.parsed?.type !== "account" ||
      info?.owner !== owner ||
      info?.mint !== MINT ||
      typeof value?.amount !== "string" ||
      !/^\d{1,20}$/.test(value.amount) ||
      !Number.isInteger(value.decimals) ||
      value.decimals !== 6 ||
      (scale !== null && scale !== value.decimals)
    )
      throw Error("token");
    keys.add(pubkey);
    scale = value.decimals;
    total += BigInt(value.amount);
  }
  return scale !== null && total >= 1000000n * 10n ** BigInt(scale);
}
// If an endpoint lacks the owner index, a client can identify candidate SPL accounts.
// Its amounts, ownership and decimals are never trusted. One bank slot per check.
// Derive the canonical Token-2022 associated account when owner indexes aren't served.
// These operations use only public addresses. Verified against Solana SDK fixtures.
const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function bytes32(id) {
  let v = 0n;
  for (const c of id) v = v * 58n + BigInt(alphabet.indexOf(c));
  return Uint8Array.from(v.toString(16).padStart(64, "0").match(/../g), (v) =>
    parseInt(v, 16),
  );
}
const field = (1n << 255n) - 19n;
function onCurve(data) {
  let y = 0n;
  for (let i = 31; i >= 0; i--) y = y * 256n + BigInt(data[i]);
  y &= (1n << 255n) - 1n;
  const yy = (y * y) % field,
    d =
      37095705934669439343138083508754565189542113879843219016388785533085940283555n;
  // x²=(y²-1)/(1+d*y²). Multiplying by the squared denominator preserves residuosity.
  let a = ((yy - 1n + field) * (1n + d * yy)) % field,
    b = 1n;
  for (let e = (field - 1n) / 2n; e; e >>= 1n) {
    if (e & 1n) b = (b * a) % field;
    a = (a * a) % field;
  }
  return b !== field - 1n;
}
export async function associated(owner) {
  const input = Uint8Array.of(
    ...bytes32(owner),
    ...bytes32(program),
    ...bytes32(MINT),
    255,
    ...bytes32("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"),
    ...new TextEncoder().encode("ProgramDerivedAddress"),
  );
  for (let bump = 255; bump > 0; bump--) {
    input[96] = bump;
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
    if (onCurve(hash)) continue;
    let v = 0n,
      id = "";
    for (const n of hash) v = v * 256n + BigInt(n);
    while (v) {
      id = alphabet[Number(v % 58n)] + id;
      v /= 58n;
    }
    for (const n of hash) {
      if (n) break;
      id = "1" + id;
    }
    return id;
  }
  throw Error("address");
}
let indexUnavailableUntil = 0;
export async function balanceGate(owner, env, hints) {
  const indexed = env.SOLANA_RPC_URL
    ? [env.SOLANA_RPC_URL]
    : Date.now() < indexUnavailableUntil
      ? []
      : ["https://api.mainnet-beta.solana.com"];
  const opts = { encoding: "jsonParsed", commitment: "confirmed" };
  const supplied =
    Array.isArray(hints) &&
    hints.length <= 40 &&
    hints.every(
      (a) => typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a),
    )
      ? hints
      : [];
  const nodes = [
    "https://solana.api.pocket.network",
    "https://solana-rpc.publicnode.com",
  ];
  let candidates;
  for (const url of [...indexed, ...nodes]) {
    const direct = nodes.includes(url);
    if (direct && !candidates)
      candidates = [...new Set([await associated(owner), ...supplied])];
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), 3400);
    try {
      const result = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "RocketSheep/1.0 (+https://aiyhwhai.github.io/HWYH/)",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: direct ? "getMultipleAccounts" : "getTokenAccountsByOwner",
          params: direct ? [candidates, opts] : [owner, { mint: MINT }, opts],
        }),
        redirect: "manual",
        signal: ctrl.signal,
      });
      if (!result.ok) {
        if (!direct && !env.SOLANA_RPC_URL)
          indexUnavailableUntil = Date.now() + 60000;
        continue;
      }
      const payload = await result.json();
      if (direct) {
        const values = payload?.result?.value;
        if (!Array.isArray(values) || values.length !== candidates.length)
          throw Error("rpc");
        payload.result.value = values
          .map((account, i) => ({ pubkey: candidates[i], account }))
          .filter((row) => row.account);
      }
      return eligible(payload, owner);
    } catch {
    } finally {
      clearTimeout(timer);
    }
  }
  throw Error("Verification unavailable");
}
const settings = {
  sky: ["cosmic", "sunrise", "sunset", "midnight", "aurora", "ocean", "rose"],
  weather: ["clear", "snow", "petals", "meteors", "fireflies", "rain"],
  garden: ["none", "crystals", "flowers", "trees", "lanterns"],
  landmark: ["none", "palace", "temple", "beacons"],
  arch: ["none", "rainbow", "gold", "ice"],
};
export function permitted(op, patch) {
  if (op === "apply") {
    if (!patch || Array.isArray(patch) || typeof patch !== "object")
      return false;
    const keys = Object.keys(patch);
    return (
      keys.length > 0 &&
      keys.every(
        (k) => Object.hasOwn(settings, k) && settings[k].includes(patch[k]),
      )
    );
  }
  return (
    ["open", "request", "guide", "share", "undo"].includes(op) &&
    patch === undefined
  );
}
