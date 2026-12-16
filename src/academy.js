export const specialties = ["Footwork", "Placement", "Power"];
export function student(data = {}) {
  const safe = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
  const p = {
    drill: safe(data?.drill, 10),
    wins: [1, 2, 3, 4].filter(
      (i) => Array.isArray(data?.wins) && data.wins.includes(i),
    ),
    ranks: [0, 0, 0],
  };
  for (let i = 0; i < 3; i++)
    p.ranks[i] = Math.min(available(p), safe(data?.ranks?.[i], 3));
  return p;
}
export function available(p) {
  return (
    p.wins.length + Math.floor(p.drill / 3) - p.ranks.reduce((a, b) => a + b, 0)
  );
}
export function train(p, i) {
  if (!(
    i >= 0 &&
    i < 3 &&
    Number.isInteger(i) &&
    available(p) > 0 &&
    p.ranks[i] < 3
  ))
    return false;
  p.ranks[i]++;
  return true;
}
export function recordTennis(p, run, won) {
  if (run.drill === true) p.drill = Math.max(p.drill, run.score);
  else if (run.drill) return;
  else if (won && run.venue && !p.wins.includes(run.venue))
    p.wins.push(run.venue);
}
export function targetFor(n) {
  const short = n === 4 || n === 7 || n === 9;
  return {
    x: [-1, 1, 1, -1, 1, -1, -1, 1, 1, -1][n] * 3.05,
    z: short ? -1.7 : -4.6,
    r: short ? 1.18 : 1.55,
    short,
  };
}
