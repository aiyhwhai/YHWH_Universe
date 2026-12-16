// A 3-minute, single-viewer rendezvous. No public listing and no video upload.
export async function screenSignal(db, body, now, reply) {
  const { id, owner, op, data } = body;
  const valid = (x) => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
  const writing = op === "offer" || op === "answer";
  if (
    !valid(id) ||
    !["offer", "answer", "poll", "read", "stop"].includes(op) ||
    (!["answer", "read"].includes(op) && !valid(owner)) ||
    (writing &&
      (typeof data !== "string" ||
        data.length < 40 ||
        data.length > 23000 ||
        !/^[a-zA-Z0-9+/]+=*$/.test(data)))
  )
    return reply({ error: "packet" }, 400);
  const key = valid(owner)
    ? Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode("screen/" + owner),
          ),
        ),
        (v) => v.toString(16).padStart(2, "0"),
      ).join("")
    : "";
  const q = (query, ...values) => db.prepare(query).bind(...values);
  const [_, result] = await db.batch([
    q("DELETE FROM screen_invites WHERE expires<=?", now),
    op === "offer"
      ? q(
          "INSERT OR IGNORE INTO screen_invites(id,controller,offer,expires) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM screen_invites)<256 RETURNING expires",
          id,
          key,
          data,
          now + 180000,
        )
      : op === "read"
        ? q(
            "SELECT offer FROM screen_invites WHERE id=? AND answer IS NULL",
            id,
          )
        : op === "answer"
          ? q(
              "UPDATE screen_invites SET answer=?,offer='' WHERE id=? AND answer IS NULL RETURNING expires",
              data,
              id,
            )
          : op === "poll"
            ? q(
                "SELECT answer FROM screen_invites WHERE id=? AND controller=?",
                id,
                key,
              )
            : q(
                "DELETE FROM screen_invites WHERE id=? AND controller=? RETURNING expires",
                id,
                key,
              ),
  ]);
  return result.results[0]
    ? reply(result.results[0])
    : reply({ error: "closed" }, 410);
}
