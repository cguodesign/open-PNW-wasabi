const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib')
const read=file=>fs.readFileSync('dist/'+file,'utf8')
const data={},models=[]
for(const file of fs.readdirSync('dist',{recursive:true})){
 if(/^cad\/.+\.js$/.test(file))models.push(read(file))
 if(/\.(step|csv)$/.test(file)||['NOTICES.txt','LICENSE'].includes(file))
  data[file]=zlib.gzipSync(fs.readFileSync('dist/'+file)).toString('base64')
}
const script=[
 read('config.js'),read('catalog.js'),
 read('viewer.js').replace('function loadModel(key){','function loadModel(key){if(models[key])return Promise.resolve(models[key]);'),
 ...models,
 'const downloads='+JSON.stringify(data),
 require('esbuild').buildSync({stdin:{contents:"export {gunzipSync} from 'fflate'",resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'archiveTools',minify:true,write:false}).outputFiles[0].text,
 `const fileUrls=new Map()
 function embeddedFile(file){
   if(!fileUrls.has(file)){
    const bytes=archiveTools.gunzipSync(Uint8Array.from(atob(downloads[file]),x=>x.charCodeAt(0)))
    const type=file.endsWith('.step')?'application/step':file.endsWith('.csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'
    const url=typeof URL.createObjectURL==='function'
     ? URL.createObjectURL(new Blob([bytes],{type}))
     : 'data:'+type+';base64,'+btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))
    fileUrls.set(file,url)
   }
   return fileUrls.get(file)
 }`,
 read('app.js').replaceAll('valley.webp','data:image/webp;base64,'+fs.readFileSync('dist/valley.webp').toString('base64')).replaceAll('leaf.svg','data:image/svg+xml;base64,'+Buffer.from(read('leaf.svg')).toString('base64'))
].join(';\n').replace(/<\/script/gi,'<\\/script').replace(/\r\n?/g,'\n')
const hash=crypto.createHash('sha256').update(script).digest('base64')
const html=read('index.html').replace(/<script defer[^>]+><\/script>/g,'')
 .replace("default-src 'self';","default-src 'none'; img-src data:; script-src 'sha256-"+hash+"';")
 .replace(/href="leaf.svg"/g,'href="data:image/svg+xml;base64,'+Buffer.from(read('leaf.svg')).toString('base64')+'"')
 .replace(/<link rel="stylesheet" href="style\.css\?v=[a-f0-9]+">/,()=>'<style>'+read('style.css')+'</style>')
 .replace('</body>',()=>'<script>'+script+'</script></body>')
fs.writeFileSync('../open-PNW-wasabi-v2.html',html)
const {JSDOM}=require('jsdom')
const assert=require('node:assert/strict')
assert(html.includes("sha256-"+hash))
const code=html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'))
assert(code===script)
const blobs=new Map()
const dom=new JSDOM('<body><div id="root"></div></body>',{runScripts:'outside-only',pretendToBeVisual:true})
const w=dom.window
w.Blob=Blob
w.atob=atob
w.scrollTo=()=>{}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
w.ResizeObserver=class{observe(){}disconnect(){}}
w.HTMLCanvasElement.prototype.getContext=()=>({})
w.URL.createObjectURL=blob=>{const url='blob:local/'+blobs.size;blobs.set(url,blob);return url}
require('node:vm').runInContext(code,dom.getInternalVMContext())
;(async()=>{
 for(const key of ['dry','garden','nest','shopS','shopH','lean','twin']){
  w.location.hash='#pod/'+key
  await new Promise(done=>setTimeout(done,180))
  w.document.querySelector('.csvOpen').click()
  await new Promise(done=>setTimeout(done,100))
  assert.equal(w.document.querySelectorAll('.csvDialog tbody tr').length,w.document.querySelectorAll('.materials tbody tr').length)
  const links=w.document.querySelectorAll('a[download]')
  
  assert.equal(links.length,3)
  for(const link of links){
   const version=w.document.querySelector('h1 em').textContent
   const ext=link.download.endsWith('.step')?'step':'csv'
   const file=link.download==='LICENSE'?'LICENSE':(ext==='step'?'cad/':'bom/')+key+'.'+ext
   if(file!=='LICENSE')assert.equal(link.download,key+'-'+version+'.'+ext)
   const blob=blobs.get(link.href)
   assert(blob)
   assert(file==='LICENSE'||file.includes('/'+key+'.'))
   assert(Buffer.from(await blob.arrayBuffer()).equals(fs.readFileSync('dist/'+file)),file)
  }
 }
 console.log("Verified 21 offline download links across 7 versions")
})().finally(()=>w.close())
