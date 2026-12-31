const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const load=file=>vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file})
global.devicePixelRatio=1
global.cancelAnimationFrame=()=>{}
global.requestAnimationFrame=f=>f()
global.ResizeObserver=class{constructor(f){this.observe=f}}
load('catalog.js');load('viewer.js')
assert.equal(refs.length,28)
assert.equal(new Set(refs.map(r=>r.id)).size,28)
;(async()=>{
 for(const d of designs){
  load('cad/'+d.key+'.js')
  pending[d.key]=Promise.resolve(models[d.key])
  const [vertices,faces]=models[d.key]
  for(const [mat,id,...face] of faces){
   assert(colors[mat]&&id&&face.length>=3)
   assert(face.every(i=>vertices[i]))
  }
  assert(fs.readFileSync('cad/'+d.key+'.step','utf8').includes('END-ISO-10303-21'))
  assert(fs.existsSync('bom/'+d.key+'.csv'))
  assert(d.rows.every(r=>+r.qty>0&&Number.isFinite(+r.USD)))
  let data
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>data=img.data}
  const canvas={getContext:()=>ctx,isConnected:true,clientWidth:340,clientHeight:280,parentNode:{querySelectorAll:()=>[]}}
  await viewer(canvas,d.key,true)
  assert(data.filter(x=>x===255).length>3000)
  if(process.env.PREVIEW){
   const {PNG}=require('pngjs')
   fs.writeFileSync('/tmp/'+d.key+'-check.png',PNG.sync.write({width:canvas.width,height:canvas.height,data}))
  }
  const before=data
  canvas.onkeydown({key:'ArrowRight',preventDefault(){}})
  assert(!Buffer.from(before).equals(Buffer.from(data)))
  for(const id of require('./parts.json').mesh[d.key]){
   assert(d.rows.some(r=>r.id===id))
   await viewer(canvas,d.key,false,id)
   assert(data.some(x=>x===255),d.key+' '+id)
  }
  console.log(d.key,d.rows.length,faces.length)
 }
})()
