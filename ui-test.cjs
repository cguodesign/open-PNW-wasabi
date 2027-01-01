const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs')
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const dom=new JSDOM(read('index.html'),{runScripts:'outside-only',url:'https://cguodesign.github.io/open-PNW-wasabi/',pretendToBeVisual:true})
const w=dom.window,doc=w.document,$=s=>doc.querySelector(s),all=s=>[...doc.querySelectorAll(s)]
w.scrollTo=()=>{}
w.HTMLElement.prototype.scrollIntoView=()=>{}
w.HTMLElement.prototype.hasPointerCapture=()=>false
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
w.ResizeObserver=class{observe(){}disconnect(){}}
w.HTMLCanvasElement.prototype.getContext=()=>({})
function run(src){
 const el=doc.createElement('script')
 el.textContent=src
 // Run classic scripts in one shared global lexical environment.
 require('node:vm').runInContext(src,dom.getInternalVMContext())
}
doc.head.append=script=>{
 const file=new URL(script.src).pathname.split('/open-PNW-wasabi/')[1]
 run(read(file))
 script.onload()
}
for(const s of all('script[src]'))run(read(s.getAttribute('src')))
const wait=()=>new Promise(r=>setTimeout(r,45))
async function click(s){assert($(s),s);$(s).click();await wait()}
async function choose(selector,value){
 const trigger=$(selector)
 trigger.focus()
 trigger.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}))
 await wait()
 const item=$('[role=option][data-choice="'+value+'"]')
 assert(item,value)
 item.focus()
 item.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
 await wait()
 assert.equal(trigger.getAttribute('aria-expanded'),'false')
}
async function input(s,value){
 const el=$(s)
 Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,value)
 el.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()
}
;(async()=>{
 await wait()
 assert.equal(doc.documentElement.lang,'en')
 assert.match($('.intro h1').textContent,/wasabi garden/i)
 assert.equal($('.language').textContent.trim(),'English')
 assert.equal(w.localStorage.getItem('wasabi-lang'),null)
 await choose('.language','zh')
 assert.equal(all('.partCard').length,12)
 assert.equal(all('.galleryTools button[role=combobox]').length,4)
 assert.equal(all('header button.language svg').length,1)
 assert.equal(all('select:not([aria-hidden=true])').length,0)
 assert.equal($('#gallery sup').textContent,'95')
 await choose('.galleryTools .picker','框架')
 assert(+$('#gallery sup').textContent<95)
 await choose('.galleryTools .picker','__all__')
 await click('.commons button')
 assert.equal(all('.partCard').length,9)
 await click('.commons div:last-child button')
 assert.equal(all('.partCard').length,9)
 await click('.partCard')
 await choose('dialog .picker','nest')
 assert.equal(all('dialog a[download]').length,2)
 await click('dialog .black')
 assert.equal(all('tbody tr').length,1)
 await click('nav [data-tab=iot]')
 await click('.scenario button:last-child')
 assert.match($('.alarm').textContent,/48/)
 await click('nav [data-tab=pod]')
 assert.equal(all('tbody tr').length,39)
 await choose('.config .picker','监测')
 assert(all('tbody tr').length<39)
 await choose('.config .picker','__all__')
 await click('td input')
 assert(w.localStorage.getItem('wasabi-shopping-nest'))
 await click('#soilChoice')
 assert.equal(all('#versions button').length,3)
 await input('.config input','FIT0563')
 assert.match($('h1').textContent,/水培/)
 assert.equal(all('tbody tr').length,1)
 await input('.config input','')
 await click('#groups button')
 assert(all('tbody tr').length<39)
 await click('#groups button')
 await click('nav [data-tab=compare]')
 assert(!$('aside'))
 await choose('.pair section:first-child .picker','dry')
 await choose('.pair section:last-child .picker','lean')
 assert.equal($('.pair section:first-child a').download,'dry.step')
 assert.equal($('.pair section:last-child a').download,'lean.step')
 assert.equal(all('.pair canvas').length,2)
 assert.equal(all('tbody tr').length,7)
 await click('nav [data-tab=research]')
 assert(!$('aside'))
 assert.equal(all('article').length,28)
 await choose('main .picker','原始论文')
 assert(all('article').length<28)
 await choose('main .picker','__all__')
 await input('main input','J10')
 assert.equal(all('article').length,1)
 await click('nav [data-tab=plants]')
 assert(!$('aside'))
 assert.equal(all('article a').length,2)
 assert.match($('article a').href,/wasabi-plantlet/)
 await click('nav [data-tab=feedback]')
 assert(!$('aside'))
 assert.match($('main a[target]').href,/cguodesign\/open-PNW-wasabi\/issues\/new/)
 assert.match($('main a').href,/^mailto:/)
 await click('nav [data-tab=pod]')
 for(const k of ['nest','shopS','shopH','lean','garden','twin','dry']){
  w.location.hash='#pod/'+k;await wait()
  assert.equal(all('a[download]').length,5)
  for(const a of all('a[download]')){
   assert.equal(a.download,a.getAttribute('href').split('/').pop())
   if(a.download==='LICENSE')continue
   const path=new URL(a.href).pathname
   assert(path.startsWith('/open-PNW-wasabi/'))
   assert(fs.existsSync('dist/'+path.slice('/open-PNW-wasabi/'.length)))
   assert(path.includes('/'+k+'.'))
  }
 }
 for(const lang of ['ja','en','zh']){
  await choose('.language',lang)
  assert.equal(w.localStorage.getItem('wasabi-lang'),lang)
  assert.equal($('h1').textContent.split(' v')[0],{ja:'防湿木製二鉢ラック',en:'Moisture-resistant timber rack',zh:'防潮木架双盆'}[lang])
  if(lang==='en') assert(!/[一-龥]/.test($('main').textContent),$('main').textContent.slice(0,550))
  await click('nav [data-tab=home]')
  assert.equal($('#gallery sup').textContent,'95')
  assert.match($('.intro h1').textContent,{zh:/山葵庭院/,ja:/わさび/,en:/wasabi garden/}[lang])
  await input('#gallery input','SHT40')
  assert.equal(all('.partCard').length,1)
  await click('nav [data-tab=research]')
 assert(!$('aside'))
  assert.equal(all('article').length,28)
  await input('main input','遮光')
  assert(all('article').length>0)
  await click('nav [data-tab=plants]')
 assert(!$('aside'))
  assert.equal(all('article a').length,2)
  await click('nav [data-tab=pod]')
 }
 console.log('React pages, storage, cross-version search, downloads and subpath OK')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close())
