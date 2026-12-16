// Serve the pinned, opt-in Jupiter terminal on a separate origin. The game
// never passes credentials, wallet handles or order instructions to the frame.
// `ancestors` are the game origins allowed to frame it (site.js).
export function terminal(ancestors = ["https://aiyhwhai.github.io"]) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>WallSheep · Jupiter swap</title>
<style>html,body{margin:0;color:#fff;background:#13152b;font:15px system-ui}#jup{width:min(100%,470px);margin:auto}p{text-align:center;padding:1rem;color:#c0e8fa}a{color:#7dfade}</style>
</head><body>
<div id="jup"></div>
<p id="status" role="status">Connecting to Jupiter…</p>
<script nonce="${nonce}">
const msg=document.getElementById("status"),target=document.getElementById("jup")
const fail=()=>{msg.textContent="Jupiter could not start here. Open jup.ag from the game instead."}
// Jupiter renders under a shadow root. Its host size reflects real layout.
const poll=setInterval(()=>{if(target.getBoundingClientRect().height>175){clearInterval(poll);clearTimeout(timer);msg.hidden=true}},350)
const timer=setTimeout(()=>{if(!msg.hidden)fail()},34000)
const script=document.createElement("script")
script.crossOrigin="anonymous"
script.integrity="sha384-aPExK0yy7w5DZjkLRMWvSKhuEz9kvz/9vESgWrctox51YnSfx6WWIWrsZBHqVJSy"
script.onerror=fail
script.onload=()=>{
 try{
 window.Jupiter.init({displayMode:"integrated",integratedTargetId:"jup",autoConnect:false,formProps:{initialInputMint:"So11111111111111111111111111111111111111112",initialOutputMint:"2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump"}})
 }catch{fail()}
}
script.src="https://plugin.jup.ag/plugin-1.0.18.js"
document.head.appendChild(script)
</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}' https://plugin.jup.ag; style-src 'unsafe-inline' https:; connect-src https: wss:; img-src https: blob: data:; font-src https: data:; worker-src blob:; frame-src https:; frame-ancestors ${ancestors.join(" ")}; base-uri 'none'; object-src 'none'; form-action 'none'`,
    },
  });
}
