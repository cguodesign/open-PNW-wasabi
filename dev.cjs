const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const port=Number(process.env.PORT||8766)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.csv':'text/csv; charset=utf-8','.step':'application/step'}
let files,timeout
function build(){
 files=new Map()
 for(const script of ['bundle.cjs','audit.cjs'])execFileSync(process.execPath,[script],{stdio:'inherit'})
 for(const name of fs.readdirSync('dist',{recursive:true})){
  const file=path.join('dist',name)
  if(fs.lstatSync(file).isFile())files.set(name,fs.readFileSync(file))
 }
}
build()
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html'
 if(!files.has(name)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(name)]||'text/plain','Cache-Control':'no-store'})
 res.end(files.get(name))
})
server.on('error',e=>{console.error(e.message);process.exit(1)})
server.listen(port,'127.0.0.1',()=>console.log('Open Wasabi PNW http://127.0.0.1:'+port+'/'))
if(process.argv.includes('--watch')){
 const skip=new Set(['app.js','NOTICES.txt','dist','node_modules','.git'])
 fs.watch('.',{recursive:true},(_,file)=>{
  if(!file||skip.has(file.split(path.sep)[0]))return
  clearTimeout(timeout)
  timeout=setTimeout(()=>{try{build();console.log('Rebuilt. Refresh the browser.')}catch{console.error('Build failed. Fix the source and save again.')}},220)
 })
}
