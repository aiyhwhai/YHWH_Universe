// Public-key helpers. No signing keys and no writable RPC methods here.
const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

// Base58 text of a 32-byte public key given as 64 hex characters.
export function address(key) {
  let value = BigInt("0x" + key),
    output = "";
  while (value > 0n) {
    output = alphabet[Number(value % 58n)] + output;
    value /= 58n;
  }
  return "1".repeat(key.match(/^(00)*/)[0].length / 2) + output;
}

// Bytes of a base58 string, or null when it is not base58.
export function decode58(text) {
  if (typeof text !== "string" || !text || text.length > 120) return null;
  let value = 0n;
  for (const c of text) {
    const i = alphabet.indexOf(c);
    if (i < 0) return null;
    value = value * 58n + BigInt(i);
  }
  const hex = value ? value.toString(16) : "";
  const body = (hex.length % 2 ? "0" : "") + hex;
  const lead = text.match(/^1*/)[0].length;
  return Uint8Array.from(
    [...Array(lead).fill("00"), ...(body.match(/../g) ?? [])],
    (h) => parseInt(h, 16),
  );
}
export const isAddress = (v) => decode58(v)?.length === 32;
export const isSignature = (v) => decode58(v)?.length === 64;
export const encode58 = (bytes) =>
  address(Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
