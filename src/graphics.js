// Ask the actual game canvas for a context. Browser support alone does not
// guarantee the requested GPU or anti-aliased drawing buffer is available.
export function graphics(canvas, eco) {
  const attempts = eco
    ? []
    : [{ alpha: true, antialias: true, powerPreference: "default" }];
  attempts.push({ alpha: true, antialias: false }, undefined);
  let cause;
  for (const options of attempts) {
    try {
      const gl = canvas.getContext("webgl2", options);
      if (gl && !gl.isContextLost())
        return { gl, lightweight: !options?.antialias };
    } catch (error) {
      cause = error;
    }
  }
  throw cause || new Error("No WebGL 2 drawing context was returned");
}
