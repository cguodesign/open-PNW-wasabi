const models={},pending={}
function loadModel(key){
 return pending[key]??=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='cad/'+key+'.js'
  script.onload=()=>resolve(models[key])
  script.onerror=reject
  document.head.append(script)
 })
}
const colors={cedar:'c58e5c',edge:'955e40',dark:'264940',mesh:'96ae91',rain:'a7cdd2',wet:'42969e',clay:'ce6846',milk:'e1e7db',brass:'dfa23f',soil:'503329',stone:'9d9e94'}
// Orthographic projection of Z-up meshes. Rasterize with a depth buffer for offline use.
async function viewer(canvas,key,interactive=false,isolate){
 let [points,faces]=await loadModel(key)
 if(isolate){
  faces=faces.filter(face=>face[1]===isolate)
  if(!faces.length)throw Error('Missing part')
  const indices=[...new Set(faces.flatMap(f=>f.slice(2)))]
  const index=new Map(indices.map((v,i)=>[v,i]))
  points=indices.map(i=>points[i])
  faces=faces.map(([m,id,...vs])=>[m,id,...vs.map(i=>index.get(i))])
 }
 if(!canvas.isConnected)return
 const axes=[0,1,2].map(i=>points.map(p=>p[i]))
 const center=axes.map(a=>(Math.min(...a)+Math.max(...a))/2)
 const xyz=points.map(p=>p.map((n,i)=>n-center[i]))
 let yaw=.60,pitch=.32,zoom=1,focus='',frame
 const ctx=canvas.getContext('2d')
 function draw(){
  const ratio=Math.min(2,devicePixelRatio*1.6)
  const w=canvas.width=Math.round(canvas.clientWidth*ratio),h=canvas.height=Math.round(canvas.clientHeight*ratio)
  if(!w||!h)return
  const img=ctx.createImageData(w,h),pixels=new Uint32Array(img.data.buffer),depth=new Float32Array(w*h).fill(-Infinity)
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch)
  let maxX=0,maxY=0
  const pts=xyz.map(([x,y,z])=>{
   const a=c*x+s*y,b=u*z+v*(c*y-s*x)
   maxX=Math.max(maxX,Math.abs(a));maxY=Math.max(maxY,Math.abs(b))
   return [a,-b,v*z-u*(c*y-s*x)]
  })
  const k=.46*zoom*Math.min(w/maxX,h/maxY)
  for(const p of pts){p[0]=w/2+p[0]*k;p[1]=h/2+p[1]*k;p[2]*=k}
  function triangle([x,y,z],[X,Y,Z],[i,j,l],color){
   const a=X-x,b=Y-y,d=i-x,e=j-y,f=Z-z,g=l-z,D=a*e-b*d
   if(Math.abs(D)<.001)return
   const nx=b*g-f*e,ny=f*d-a*g
   const light=.69+.39*Math.abs((D*.55-ny*.77-nx*.32)/Math.hypot(nx,ny,D))
   const rgb=0xff000000|(Math.min(255,(color&255)*light)<<16)|(Math.min(255,((color>>8)&255)*light)<<8)|Math.min(255,(color>>16)*light)
   const right=Math.min(w,Math.ceil(Math.max(x,X,i))),bottom=Math.min(h,Math.ceil(Math.max(y,Y,j)))
   for(let r=Math.max(0,Math.floor(Math.min(y,Y,j)));r<bottom;r++){
    for(let q=Math.max(0,Math.floor(Math.min(x,X,i)));q<right;q++){
     const t=((q-x)*e-(r-y)*d)/D,m=((r-y)*a-(q-x)*b)/D
     if(t<0||m<0||t+m>1)continue
     const index=r*w+q,height=z+t*f+m*g
     if(height>depth[index]){depth[index]=height;pixels[index]=rgb}
    }
   }
  }
  for(const face of faces){
   const color=parseInt(focus&&face[1]===focus?'ff6019':colors[face[0]],16)
   for(let i=4;i<face.length;i++)triangle(pts[face[2]],pts[face[i-1]],pts[face[i]],color)
  }
  ctx.putImageData(img,0,0)
 }
 function update(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 const observer=new ResizeObserver(()=>canvas.isConnected?update():observer.disconnect())
 observer.observe(canvas)
 const dispose=()=>{observer.disconnect();cancelAnimationFrame(frame)}
 if(!interactive)return {dispose}
 let start
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,yaw,pitch]}
 canvas.onlostpointercapture=()=>start=null
 canvas.onpointermove=e=>{
  if(!start)return
  yaw=start[2]+(e.clientX-start[0])*.012
  pitch=Math.max(-1.55,Math.min(1.55,start[3]+(e.clientY-start[1])*.01));update()
 }
 function change(action){
  if(action==='reset'){yaw=.60;pitch=.32;zoom=1;focus=''}
  if(action==='plus')zoom=Math.min(4,zoom*1.2)
  if(action==='minus')zoom=Math.max(.5,zoom/1.2)
  if(action==='left')yaw-=.4
  if(action==='right')yaw+=.4
  update()
 }
 canvas.onkeydown=e=>{const a={ArrowLeft:'left',ArrowRight:'right','+':'plus','-':'minus','0':'reset'}[e.key];if(a){e.preventDefault();change(a)}}
 canvas.parentNode.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>change(b.dataset.action))
 return {dispose,mark(id){focus=id;update()}}
}
