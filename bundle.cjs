const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const {buildSync}=require('esbuild')
const keys=vm.runInNewContext(fs.readFileSync('catalog.js','utf8')+';designs.map(d=>d.key)')
if(keys.some(k=>!/^[a-z0-9]+$/i.test(k)))throw Error('Invalid model key')
const publicCsv=Object.fromEntries(keys.map(k=>{
 const file='bom/'+k+'.csv'
 return [file,fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')]
}))
buildSync({entryPoints:['App.jsx'],bundle:true,minify:true,jsx:'automatic',outfile:'app.js',define:{PUBLIC_CSV:JSON.stringify(publicCsv),'process.env.NODE_ENV':'"production"'},legalComments:'inline'})
const notices=new Map()
for(const [dir,entry] of Object.entries(require('./package-lock.json').packages)){
 if(!dir||entry.dev)continue
 const name=dir.slice('node_modules/'.length)
 const file=fs.readdirSync(dir).find(f=>/^license/i.test(f))
 const fallback=name.startsWith('@radix-ui/')?'@radix-ui/react-select':'react-remove-scroll'
 const license=fs.readFileSync(file?dir+'/'+file:'node_modules/'+fallback+'/LICENSE','utf8')
 notices.set(license,[...(notices.get(license)||[]),name])
}
fs.writeFileSync('NOTICES.txt',[...notices].map(([text,names])=>names.join(', ')+'\n'+text).join('\n'))
// Never recursively copy the workspace, source portal or CAD directories.
const files=['index.html','app.js','config.js','catalog.js','viewer.js','leaf.svg','valley.webp','style.css','NOTICES.txt','LICENSE',
 ...keys.flatMap(k=>['cad/'+k+'.js','cad/'+k+'.step','bom/'+k+'.csv'])]
fs.rmSync('dist',{recursive:true,force:true})
for(const f of files){
 fs.mkdirSync(path.dirname('dist/'+f),{recursive:true})
 fs.copyFileSync(f,'dist/'+f)
}
const css=fs.readFileSync('style.css','utf8')+'\n'+fs.readFileSync('controls.css','utf8')
const revision=require('node:crypto').createHash('sha256').update(css).digest('hex').slice(0,12)
fs.writeFileSync('dist/style.css',css)
const appRevision=require('node:crypto').createHash('sha256').update(fs.readFileSync('dist/app.js')).digest('hex').slice(0,12)
fs.writeFileSync('dist/index.html',fs.readFileSync('index.html','utf8')
 .replace('<link rel="stylesheet" href="controls.css">','')
 .replace('src="app.js"','src="app.js?v='+appRevision+'"')
 .replace('href="style.css"','href="style.css?v='+revision+'"'))
fs.writeFileSync('dist/.nojekyll','')
console.log('dist ready:',keys.length,'models')
