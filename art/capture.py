"""Create a local exchange file for master.py. Does not connect to a player session."""
import argparse, os, json, re, threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
os.chdir(base)
args=argparse.ArgumentParser()
args.add_argument('destination',type=Path)
output=args.parse_args().destination
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
src=(base/'src/models.js').read_text()
atelier=re.search(r'atelier.js\?v=[0-9a-f]+',src).group()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
    page=browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/art/')
    page.on('console',lambda msg:print(msg.text[:240]) if msg.type in ['error','warning'] else None)
    data=page.evaluate("""async moduleName=>{
    const A=await import('/src/'+moduleName)
    await A.artReady
    if(!A.available('Shell0')||!A.available('SkyTruss'))throw Error("Missing geometry")
    const {T,group,sheep}=await import('/src/models.js')
    const {grandstand}=await import('/src/stadium.js'),{match}=await import('/src/tennis.js')
    const {pitIsland}=await import('/src/motor-view.js'),{frontier}=await import('/src/frontier.js')
    const {vehicle}=await import('/src/motor-model.js'),{fleet,buildSpec}=await import('/src/paddock.js')
    const out={geo:{},scenes:{},images:{}}
    function assemble(name,root){
      const list=out.scenes[name]=[]
      root.updateMatrixWorld(true)
      root.traverseVisible(o=>{
       if(!o.isMesh||o.material.transparent||Array.isArray(o.material))return
       const mat=o.material,g=o.geometry,geo=g.uuid
       const pos=g.attributes.position
       if(!pos||!mat.color)return
       const arr=a=>Array.from({length:pos.count},(_,i)=>a(i))
       if(!out.geo[geo]){
        const v=g.attributes.color,uv=g.attributes.uv
        out.geo[geo]={name:g.name||g.type,p:arr(i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]),tri:g.index?Array.from(g.index.array):arr(i=>i),
        uv:uv?arr(i=>[uv.getX(i),uv.getY(i)]):null,
        colors:v&&mat.vertexColors?arr(i=>[v.getX(i),v.getY(i),v.getZ(i),1]):null}
       }
       const tex=mat.map?.image?.toDataURL ? mat.map.uuid : null
       if(tex&&!out.images[tex]){
          const c=mat.map.image
          if(name==='WallSheep' && c.width===1024 && c.height===512){
            const ctx=c.getContext('2d')
            ctx.fillStyle="#101333";ctx.fillRect(0,193,1024,280)
            ctx.textAlign='center';ctx.fillStyle="#eaf9fa";ctx.font="900 64px sans-serif"
            ctx.fillText("WALLSHEEP",512,294)
            ctx.font="bold 32px sans-serif";ctx.fillStyle="#70ffd1"
            ctx.fillText("EXCHANGE   /   ODYSSEY",512,380)
          }
          out.images[tex]=c.toDataURL()
       }
       let exhaust=false
       o.traverseAncestors(node=>{if(node.name==='Jet exhaust')exhaust=true})
       for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
          const color=mat.color.clone(),mx=o.matrixWorld.clone()
          if(o.isInstancedMesh){
            if(o.instanceColor)o.getColorAt(i,color)
            const a=new T.Matrix4();o.getMatrixAt(i,a);mx.multiply(a)
          }
          list.push([geo,mx.toArray(),color.toArray(),mat.isMeshBasicMaterial,mat.roughness,mat.metalness,tex,exhaust])
       }
      })
    }
    for(const v of fleet){
       const g=new T.Group();vehicle(g,buildSpec(v.id));assemble('Vehicle · '+v.name,g)
    }
    const arena=new T.Group();grandstand(arena)(match(0,0,0),1,true);assemble('Centre Court',arena)
    const port=new T.Group();pitIsland(port,{x:0,z:0}).tick({x:0,z:0},1);assemble('Sheep for Speed',port)
    const world=new T.Group()
    frontier(world,[],[],()=>{},()=>{})
    const wall=world.children.find(o=>o.position.z===25&&o.position.x===0&&o.children.length>5)
    world.remove(wall);wall.position.set(0,0,3.75);wall.rotation.y=Math.PI
    assemble('WallSheep',wall)
    const pilot=new T.Group();sheep(pilot,'god',true).fly(1,1,0);assemble('Rocket recovery',pilot)
    return JSON.stringify(out,(_,x)=>typeof x==='number'?Math.round(x*1e6)/1e6:x)
    }""",atelier)
    browser.close()
    with output.open('x') as stream:stream.write(data)
    for k,v in json.loads(data)['scenes'].items():print(k,len(v))
server.shutdown()
