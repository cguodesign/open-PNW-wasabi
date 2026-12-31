const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const {designs,refs}=JSON.parse(read('catalog.js').split('const {designs,refs}=')[1])
const keys=['dry','garden','lean','nest','shopH','shopS','twin']
const approved=['.nojekyll','LICENSE','NOTICES.txt','app.js','catalog.js','config.js','index.html','leaf.svg','valley.webp','style.css','viewer.js',...keys.flatMap(k=>['cad/'+k+'.step','cad/'+k+'.js','bom/'+k+'.csv'])]
assert.deepEqual(designs.map(d=>d.key).sort(),keys)
const files=fs.readdirSync('dist',{recursive:true}).filter(f=>!fs.statSync('dist/'+f).isDirectory())
assert.deepEqual(files.sort(),approved.sort())
const strings=require('./translations.json')
const checkKeys=(o,list)=>assert.deepEqual(Object.keys(o).sort(),list.split(' ').sort())
function checkLink(url){
 if(!url)return
 const u=new URL(url)
 assert(u.protocol==='https:'&&!u.username&&!u.password)
 for(const k of u.searchParams.keys())assert(['product','variant','recid','-action','sereArticleSearchBean.artiId'].includes(k),k)
}
const translated=s=>assert(strings[s]?.en&&strings[s]?.ja,s)
for(const r of refs){
 checkKeys(r,'id published type author title url evidence topics')
 checkLink(r.url);[r.type,r.evidence,...r.topics].forEach(translated)
}
for(const d of designs){
 checkKeys(d,'key v name mode note rows')
 translated(d.name);translated(d.note)
 for(const r of d.rows){
  checkKeys(r,'id category item qty unit USD basis url as_of')
  translated(r.item);translated(r.category);checkLink(r.url)
 }
}
const parts=require('./parts.json')
const all=new Map()
for(const d of designs)for(const r of d.rows){
 const key=r.id+' '+r.item
 all.set(key,(all.get(key)||0)+1)
}
assert.equal(all.size,95)
assert.equal([...all.values()].filter(n=>n===7).length,9)
for(const [a,b,ids] of parts.pairs)for(const id of ids){
 const names=[a,b].map(k=>designs.find(d=>d.key===k).rows.find(r=>r.id===id).item)
 assert.equal(names[0],names[1])
}
const hashes={}
for(const f of files){
 if(f==='valley.webp'){
  const image=fs.readFileSync('dist/'+f)
  assert.equal(image.toString('ascii',8,12),'WEBP')
  assert(!image.includes('EXIF')&&!image.includes('XMP '))
  hashes[f]=crypto.createHash('sha256').update(image).digest('hex')
  continue
 }
 const s=read(f)
 assert(!fs.lstatSync('dist/'+f).isSymbolicLink())
 assert(!/(?:\/Users\/|\/home\/|\/private\/|file:\/\/|localhost|127\.0\.0\.1|BEGIN [\w ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}|github_pat_|AKIA[A-Z0-9]{16}|@gmail\.com|@icloud\.com|utm_source|google_shopping|catalog\.sqlite|十台|批产)/i.test(s),f)
 if(f.startsWith('cad/')||f.startsWith('bom/')||['catalog.js','config.js','translations.json'].includes(f)){
  assert(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(s),f)
  hashes[f]=crypto.createHash('sha256').update(s).digest('hex')
 }
}
hashes['parts.json']=crypto.createHash('sha256').update(fs.readFileSync('parts.json')).digest('hex')
hashes['translations.json']=crypto.createHash('sha256').update(fs.readFileSync('translations.json')).digest('hex')
if(process.argv.includes('--record'))fs.writeFileSync('public-data.json',JSON.stringify(hashes,null,2)+'\n')
else assert.deepEqual(hashes,require('./public-data.json'),'Public data changed. Review before updating public-data.json.')
console.log('Release check passed:',files.length,'files,',refs.length,'references,',designs.reduce((n,d)=>n+d.rows.length,0),'parts')
