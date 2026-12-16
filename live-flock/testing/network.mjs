// A simulated network for tests: requests and replies take a random one-way
// delay and can be lost, on a virtual clock. Events run one at a time in time
// order, so a run is the same every time for the same seed. For tests only.

// A small seeded random source (mulberry32).
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `latency` is [lowest, highest] one-way delay in ms; `loss` the chance that
 * a request or a reply is lost. `clock(ms)` sets the server clock.
 */
export function network({
  seed = 1,
  latency = [20, 200],
  loss = 0.1,
  clock,
  epoch = 0,
}) {
  const random = seeded(seed);
  const queue = [];
  let now = 0,
    order = 0;
  const stats = {
    sent: 0,
    lostRequests: 0,
    lostReplies: 0,
    retries: 0,
    delivered: 0,
  };
  const delay = () => latency[0] + random() * (latency[1] - latency[0]);
  const net = {
    stats,
    random,
    get now() {
      return now;
    },
    // Run `fn` at virtual time `t`.
    at(t, fn) {
      queue.push({ t: Math.max(t, now), fn, n: order++ });
    },
    /**
     * Send a request built by `make()` with `send(payload)` at the server,
     * and call `done(body, status)` when a reply arrives. Lost requests and
     * lost replies are sent again after `timeout`, up to `tries` times, as a
     * game client would.
     */
    request(make, send, done, { timeout = 1000, tries = 10 } = {}) {
      let attempt = 0;
      const go = () => {
        attempt++;
        stats.sent++;
        if (attempt > 1) stats.retries++;
        const payload = make(attempt);
        const sentAt = now;
        const retry = () => {
          if (attempt < tries) net.at(sentAt + timeout, go);
        };
        if (random() < loss) {
          stats.lostRequests++;
          return retry();
        }
        net.at(now + delay(), async () => {
          clock(epoch + now);
          const { body, status } = await send(payload);
          if (random() < loss) {
            stats.lostReplies++;
            return retry();
          }
          net.at(now + delay(), () => {
            stats.delivered++;
            return done(body, status);
          });
        });
      };
      go();
    },
    // Process events up to virtual time `until`.
    async run(until) {
      while (queue.length) {
        queue.sort((a, b) => a.t - b.t || a.n - b.n);
        if (queue[0].t > until) break;
        const event = queue.shift();
        now = event.t;
        await event.fn();
      }
      now = until;
    },
  };
  return net;
}
