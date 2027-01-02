import Timeline from './Timeline.jsx'
import CsvPreview from './CsvPreview.jsx'
import Picker from './Select.jsx'
import parts from './parts.json'
import strings from "./translations.json"
import {useContext,createContext,useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'

const tabs={home:'首页',iot:'IoT',pod:'设计与物料',compare:'版本对比',research:'研究资料',plants:'种苗采购',feedback:'参与反馈'}
const Language=createContext('en')
const translate=lang=>key=>strings[key]?.[lang]||key
const useT=()=>translate(useContext(Language))
const words=(...xs)=>xs.flat().flatMap(x=>[x,strings[x]?.en,strings[x]?.ja]).join(' ')
const modes=['土培','水培']
const grades={Q:'网页标价',T:'阶梯价',S:'检索摘要',E:'工程预留'}
const groups=[...new Set(designs.flatMap(d=>d.rows.map(r=>r.category)))]
const palette=['#366a50','#bc874f','#739a65','#488993','#a3b978','#6c8298']
const total=rows=>rows.reduce((sum,r)=>sum+Math.round(+r.USD*100),0)/100
const usd=n=>'$'+n.toFixed(2)
const matches=(q,...fields)=>q.trim().toLowerCase().split(/\s+/).every(w=>words(...fields).toLowerCase().includes(w))
const link=(view,d)=>'#'+view+'/'+d.key
function getRoute(){
 const [page,key]=location.hash.slice(1).split('?')[0].split('/')
 return [(page==='updates'||Object.hasOwn(tabs,page))?page:'home',designs.find(d=>d.key===key)||designs[0]]
}
function Model({d,mini=false,focus,isolate}){
 const t=useT()
 const ref=useRef(),controller=useRef()
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  let live=true
  viewer(ref.current,d.key,!mini,isolate).then(api=>{
   if(!live)return api?.dispose()
   controller.current=api
   api?.mark?.(focus)
  }).catch(()=>live&&setFailed(true))
  return ()=>{live=false;controller.current?.dispose()}
 },[d.key,mini,isolate])
 useEffect(()=>controller.current?.mark?.(focus),[focus])
 return <div className={mini?'mini':'stage'}>
  <canvas ref={ref} aria-label={t(d.name)+' 3D '+t('模型')} tabIndex={mini?-1:0}/>
  {failed&&<span>{t('预览不可用')}</span>}
  {!mini&&<><small>{t('拖动旋转')} · 3D</small><div className="tools">
   {['minus','plus','reset'].map((a,i)=><button key={a} data-action={a} aria-label={t(['缩小','放大','复位'][i])}>{['−','＋','↺'][i]}</button>)}
  </div></>}
 </div>
}
function Download({file,design,format,children,focusId,...props}){
 const t=useT()
 const name=design?design.key+'-v'+design.v+'.'+format:file
 if(design)file=(format==='step'?'cad/':'bom/')+design.key+'.'+format
 const url=typeof embeddedFile==='function'?embeddedFile(file):file
 if(format==='csv')return <CsvPreview key={file} {...{file,name,url,focusId,t}}/>
 return <a key={file} {...props} href={url} download={name} title={name}>{children}</a>
}
function DesignSwitch({d,choose,shown,clear}){
 const t=useT()
 return <div className="designSwitch">
  <div id="familySwitch" role="group" aria-label={t('种植方式')}>{modes.map((mode,i)=><button key={mode} id={i?'hydroChoice':'soilChoice'} aria-pressed={mode===d.mode} onClick={()=>choose(shown.find(x=>x.mode===mode)||designs.find(x=>x.mode===mode))}>
   <svg viewBox="0 0 24 24"><path d={i?'M12 2c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z M9 14q0 3 3 3':'M12 14v-2C12 7 15 4 21 4c0 5-3 8-9 8M12 13C12 9 9 6 3 6c0 5 3 7 9 7M5 16h14l-2 5H7z'}/></svg>{t(mode)}
  </button>)}</div>
  <div id="versions" role="group" aria-label={t('设计版本')}>{shown.filter(x=>x.mode===d.mode).sort((a,b)=>+b.v- +a.v).map(x=><button key={x.key} aria-pressed={x===d} onClick={()=>choose(x)}>
   <Model d={x} mini/><span><b>{t(x.name)}</b><small>v{x.v} · {x.rows.length} {t('项')}</small></span>
  </button>)}</div>
  {shown.length!==designs.length&&<button className="clear" onClick={clear}>{t('清除筛选')}</button>}
 </div>
}
function Summary({d,part,setPart,focus}){
 const t=useT()
 const sums=groups.map(g=>total(d.rows.filter(r=>r.category===g)))
 return <section className="summary">
  <Model key={d.key} d={d} focus={focus}/>
  <div className="figures"><div className="row"><div><small>{t('材料估算 / 台 · USD')}</small><strong>{usd(total(d.rows))}</strong></div>
   <div className="asideprice"><small>{t('待询价 · 工程预留')}</small><b>{usd(total(d.rows.filter(r=>r.basis==='E')))}</b></div></div>
   <div id="strip">{sums.map((n,i)=>n>0?<span key={i} style={{flex:n,background:palette[i]}}/>:null)}</div>
   <div id="groups">{groups.map((g,i)=>sums[i]>0?<button key={g} aria-pressed={part===g} onClick={()=>setPart(part===g?'':g)}><i style={{background:palette[i]}}/>{t(g)}<b>{usd(sums[i])}</b></button>:null)}</div>
   <p>{t(d.note)}</p>
  </div>
 </section>
}
function Materials({d,rows}){
 const t=useT()
 const storage='wasabi-shopping-'+d.key
 const [bought,setBought]=useState(()=>{try{return new Set(JSON.parse(localStorage.getItem(storage)||'[]'))}catch{return new Set()}})
 function toggle(id){
  const next=new Set(bought)
  if(next.has(id))next.delete(id);else next.add(id)
  setBought(next)
  try{localStorage.setItem(storage,JSON.stringify([...next]))}catch{}
 }
 return <>
 <div className="row toolbar"><h2>{t('物料清单')}</h2><small>{t('已购')} {rows.filter(r=>bought.has(r.id)).length} / {rows.length} {t('项')} · {t('筛选合计')} {usd(total(rows))}</small></div>
 <div className="scroll materials"><table><thead><tr>{['已购','编号','部件','用量','小计 USD','价格依据','采购'].map(k=><th key={k}>{t(k)}</th>)}</tr></thead>
 <tbody>{rows.map(r=><tr key={r.id}><td><input type="checkbox" checked={bought.has(r.id)} aria-label={t('已购')+' '+r.id} onChange={()=>toggle(r.id)}/></td><td>{r.id}<small>{t(r.category)}</small></td>
 <td><b>{t(r.item)}</b></td><td>{r.qty} {r.unit==='条'?t('根'):t(r.unit)}</td><td>{usd(+r.USD)}</td><td className={r.basis==='E'?'est':''}>{t(grades[r.basis])}<small>{r.as_of}</small></td>
 <td><a href={r.url||'https://www.google.com/search?q='+encodeURIComponent(t(r.item))} target="_blank" rel="noreferrer">{t(!r.url?'搜索材料':r.basis==='E'?'询价参考':'供应商')} ↗</a></td></tr>)}</tbody></table></div>
 <p>{t('按各版本原采购批量折算，含已购项。价格为历史记录，税运、最低起购量与库存需复核。勾选仅保存在此浏览器。')}</p>
 </>
}
function Compare({d}){
 const t=useT()
 const [key,setKey]=useState(designs.find(x=>x!==d&&x.mode===d.mode).key)
 const base=key===d.key?designs.find(x=>x!==d):byKey[key]
 return <>
 <h1>{t('版本对比')}</h1>
 <div className="pair">{[base,d].map((x,i)=><section key={i}>
  <div className="row"><small>{t(i?'当前':'对比基准')} · {t(x.mode)}</small><b>{usd(total(x.rows))}</b></div>
  <Picker aria-label={t(i?'当前':'对比基准')} value={x.key} onValueChange={next=>i?location.hash=link('compare',byKey[next]):setKey(next)}>
   {designs.filter(other=>other!==(i?base:d)).map(other=><option key={other.key} value={other.key}>{t(other.name)} · v{other.v}</option>)}
  </Picker>
  <Model key={x.key} d={x}/><p>{t(x.note)}</p>
  <div className="fileLinks"><Download design={x} format="step">{t('整机')} STEP ↓</Download><Download design={x} format="csv"/></div>
 </section>)}</div>
 <div className="scroll"><table><thead><tr><th>{t('部件')}</th><th>{t('基准')} USD</th><th>{t('当前')} USD</th><th>{t('当前')} − {t('基准')}</th></tr></thead><tbody>
 {[...groups,'合计'].map(g=>{
 const [a,b]=[base,d].map(x=>total(x.rows.filter(r=>g==='合计'||r.category===g)))
 return <tr key={g}><td>{t(g)}</td><td>{usd(a)}</td><td>{usd(b)}</td><td>{b>a?'+':''}{(b-a).toFixed(2)}</td></tr>
 })}</tbody></table></div><p>{t('按原清单材料分组对照，采购规模和核价日期可能不同。未列部件按零计。')}</p></>
}
function Research(){
 const t=useT()
 const [q,search]=useState(''),[topic,pick]=useState(''),[type,filter]=useState('')
 const rows=refs.filter(r=>(!topic||r.topics.includes(topic))&&(!type||r.type===type)&&matches(q,...Object.values(r)))
 return <>
 <div className="titlebar"><h1>{t('研究资料')}</h1><small>{rows.length} / {refs.length} {t('条')}</small></div>
 <p id="notes">{t('仅收录书目信息和项目阅读提示。点击题名访问来源，本站不存储原文。')}</p>
 <div className="tools"><input type="search" placeholder={t('搜索标题、作者或编号')} aria-label={t('搜索研究')} value={q} onChange={e=>search(e.target.value)}/>
 <Picker aria-label={t('来源类型')} value={type} onValueChange={next=>filter(next)}><option value="">{t('全部来源类型')}</option>{[...new Set(refs.map(r=>r.type))].map(k=><option key={k} value={k}>{t(k)}</option>)}</Picker></div>
 <div className="tools toolbar">{['',...new Set(refs.flatMap(r=>r.topics))].map(k=><button key={k} className={topic===k?'action':''} onClick={()=>pick(k)}>{t(k||'全部主题')}</button>)}</div>
 {!rows.length&&<p>{t('没有匹配的资料，请放宽筛选条件。')}</p>}
 {rows.map(r=><article key={r.id}><small>{r.id}　/　{t(r.type)}　/　{r.published}</small><h2><a href={r.url} target="_blank" rel="noreferrer">{r.title} ↗</a></h2><p>{r.author}</p><div>{t(r.evidence)}</div></article>)}
 </>
}
function Feedback({d}){
 const t=useT()
 const [draft,edit]=useState(null)
 const body=draft??['['+t(d.name)+' v'+d.v+']','',t('部件或研究编号：'),t('问题与建议：'),t('参考链接：')].join('\n')
 const [status,update]=useState('')
 const field=useRef()
 const title=encodeURIComponent(body.split('\n')[0]),text=encodeURIComponent(body)
 async function copy(){
  try{await navigator.clipboard.writeText(body);update('已复制')}catch{field.current.select();update('请手动复制选中的内容')}
 }
 return <><h1>{t('参与反馈')}</h1><p id="notes">{t('欢迎补充研究、报告设计问题或分享试种记录。提交前请移除个人信息。')}</p>
 <textarea ref={field} rows="10" aria-label={t('反馈内容')} value={body} onChange={e=>edit(e.target.value)}/>
 <div className="tools toolbar"><button className="action" onClick={copy}>{t('复制反馈')}</button>
 <a href={'mailto:'+contact.email+'?subject='+title+'&body='+text}>{t('邮件草稿')} ↗</a>
 {contact.repo&&<a target="_blank" rel="noreferrer" href={contact.repo+'/issues/new?title='+title+'&body='+text}>GitHub Issue ↗</a>}</div>
 <p role="status">{t(status)}</p>{!contact.email&&<p>{t('公开邮箱待配置，邮件草稿需自行填写收件人。')}</p>}</>
}
function Plants(){
 const t=useT()
 return <><h1>{t('种苗采购')}</h1><p id="notes">{t('选择活苗，不要误购食用根茎或粉末。种苗不计入设备预算。购买前请核对库存、配送范围和发货季节。')}</p>
 {[
  ['Oregon Coast Wasabi','俄勒冈州 · 山葵种苗','https://www.thewasabistore.com/shop/wasabi-plantlet'],
  ['Half Moon Bay Wasabi','加利福尼亚州 · 山葵活苗','https://hmbwasabi.com/products/wasabi-plant-starts']
 ].map(([name,region,url])=><article key={url}><small>{t(region)}</small><h2>{name}</h2><a href={url} target="_blank" rel="noreferrer">{t('查看种苗')} ↗</a></article>)}</>
}
const byKey=Object.fromEntries(designs.map(d=>[d.key,d]))
const inventory=new Map()
for(const d of designs)for(const r of d.rows){
 const k=r.id+'·'+r.item
 if(!inventory.has(k))inventory.set(k,{...r,k,entries:[]})
 inventory.get(k).entries.push({d,r,mesh:parts.mesh[d.key].includes(r.id)})
}
const allParts=[...inventory.values()]
for(const p of allParts){
 p.preview=p.entries.find(e=>e.mesh)
 p.pairs=parts.pairs.filter(([a,b,ids])=>ids.includes(p.id)&&[a,b].every(k=>p.entries.some(e=>e.d.key===k)))
 p.status=p.preview?'待验证':'设计中'
}
const featured=['S02','M06','W01','H07','R03','M01','S06','F15','H01','M02','S01','R02']
const rank=p=>p.preview?(featured.includes(p.id)?featured.indexOf(p.id):20):30
allParts.sort((a,b)=>rank(a)-rank(b)||b.entries.length-a.entries.length)
const every=allParts.filter(p=>p.entries.length===designs.length)
function Badge({state}){
 const t=useT()
 return <span className="state" data-state={['设计中','待验证','已完成','未开始'].indexOf(state)}>{t(state)}</span>
}
function PartImage({p,entry,mini}){
 const t=useT()
 return entry?.mesh?<Model key={entry.d.key+p.k} d={entry.d} mini={mini} isolate={p.id}/>:
 <div className="symbol"><svg viewBox="0 0 100 80" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d={[
 'M16 72V20L55 6L85 19V70M16 20L46 34L85 19M46 34V78M16 48L46 62L85 48',
 'M7 39L47 12L93 29L54 56ZM7 39V46L54 64L93 37V29M54 56V64',
 'M50 5L82 16V39Q82 59 50 76Q18 59 18 39V16ZM34 38L47 51L67 27',
 'M24 15H76V65H24ZM37 28H63V52H37ZM14 26H24M14 40H24M14 54H24M76 26H86M76 40H86M76 54H86M39 5V15M60 5V15M39 65V75M60 65V75',
 'M14 18H86V30H14ZM20 30L28 68H72L80 30M35 40L39 59M65 40L61 59',
 'M49 5Q20 40 24 53A26 26 0 0 0 75 53Q79 40 49 5ZM34 48Q34 60 46 63'
 ][groups.indexOf(p.category)]}/></svg><small>{t('分类示意')}</small></div>
}
function PartDetail({p,close,openRow,entry:initial}){
 const t=useT(),ref=useRef()
 const [entry,pick]=useState(initial||p.preview||p.entries[0])
 const {d,r,mesh}=entry
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
 return <dialog className="partDetail" ref={ref} onCancel={close} aria-labelledby="partTitle">
 <div className="row"><small>{p.id}　/　{t(p.category)}</small><button className="close" aria-label={t('关闭')} onClick={close}>×</button></div>
 <h2 id="partTitle">{t(p.item)}</h2>
 <div className="detailCols"><div className="partVisual"><PartImage p={p} entry={entry}/></div>
 <div><Picker aria-label={t('设计版本')} value={d.key} onValueChange={next=>pick(p.entries.find(x=>x.d.key===next))}>{p.entries.map(({d})=><option key={d.key} value={d.key}>v{d.v} · {t(d.name)}</option>)}</Picker>
 <p><Badge state={mesh?'待验证':'设计中'}/> {t(mesh?'模型为装配示意，尺寸与安装仍待验证。':'清单已列出，暂无独立几何。')}</p>
 <div className="row"><b>{r.qty} {r.unit==='条'?t('根'):t(r.unit)}</b><b>{usd(+r.USD)} · {t(grades[r.basis])}</b></div>
 <p>{t('价格依据')} · {r.as_of}</p>
 <div className="fileLinks"><Download design={d} format="step">{t('整机')} STEP ↓</Download><Download design={d} format="csv" focusId={p.id}/></div>
 <button className="black" onClick={()=>openRow(d,r)}>{t('在整机中查看')} ↗</button>
 <a href={r.url||'https://www.google.com/search?q='+encodeURIComponent(t(r.item))} target="_blank" rel="noreferrer">{t(r.url?(r.basis==='E'?'询价参考':'供应商'):'搜索材料')} ↗</a></div></div>
 <h3>{t('移装候选')}</h3>
 {p.pairs.map(([a,b])=><p key={b}>{t(byKey[a].name)} v{byKey[a].v} → {t(byKey[b].name)} v{byKey[b].v}</p>)}
 <p>{t(p.pairs.length?'仅为设计对照，未实装验证。':'暂无直接移装依据。')}</p></dialog>
}
const functionsById={
 "M01": "保护控制板和接线，减少雨水侵入。",
 "M02": "测量叶片附近的空气温度和湿度。",
 "M03": "读取传感器数据，在本地处理告警。",
 "M04": "分盆记录根区温度，比较两盆的变化。",
 "M05": "为读数加上时间，保存记录并提示巡检。",
 "M06": "为探头遮挡水花，同时保持通风。",
 "M07": "为监测装置提供低压电源和电路保护。",
 "H08": "让水从水箱循环到种植盆。",
 "H09": "为水中的根系补充氧气。",
 "H10": "检测水箱低水位，防止水泵空转。",
 "H11": "检测水位过高，提示溢水风险。",
 "H12": "检查回水是否正常，并检测漏水。",
 "H13": "为水泵供电，在故障时保护回路。",
 "H14": "保护水路接口，具体配置因版本而异。",
 "temp": "测量循环水温，保护水温探头。"
}
const purpose=p=>functionsById[p.id==='H14'&&p.item.includes('水温')?'temp':p.id]
const iotParts=allParts.filter(p=>purpose(p)).sort((a,b)=>b.id[0].localeCompare(a.id[0])||a.id.localeCompare(b.id))
function Gallery({openRow,iot=false}){
 const inventoryList=iot?iotParts:allParts
 const t=useT()
 const [q,setQ]=useState(''),[cat,setCat]=useState(''),[scope,setScope]=useState(''),[status,setStatus]=useState(''),[version,setVersion]=useState('')
 const [selected,pick]=useState(null),[limit,more]=useState(12)
 const current=iot&&(!version||version==='monitor27')&&(!cat||cat==='监测')&&(!status||status==='设计中')
  ?monitorParts.filter(([id,name,soil])=>(!scope||(['multi','both'].includes(scope)&&soil))&&matches(q,id,name,'v0.27','监测','水培',soil?'土培':''))
  :[]
 const found=inventoryList.filter(p=>{
  const entry=version?p.entries.find(e=>e.d.key===version):null
  return (!cat||p.category===cat)&&(!version||entry)&&(!status||status===(entry?(entry.mesh?'待验证':'设计中'):p.status))&&
   (!scope||(scope==='all'?p.entries.length===designs.length:scope==='multi'?p.entries.length>1:scope==='both'?new Set(p.entries.map(x=>x.d.mode)).size===2:p.pairs.some(([a,b])=>b===scope)))&&
   matches(q,p.id,p.item,p.category,iot?purpose(p):"",...p.entries.map(x=>x.d.name))
 })
 function reset(){setQ('');setCat('');setScope('');setVersion('');setStatus('');more(12)}
 const chooseScope=s=>{reset();setScope(s);document.getElementById('gallery')?.scrollIntoView?.()}
 return <>
 {!iot&&<section className="commons"><div><small>01　/　COMPATIBILITY</small><h2>{t('哪些部件可以共用？')}</h2></div>
 <div><p>{t('七套清单里有九项编号和名称都相同，包括顶板、网料和控制板。移装前仍要核对尺寸、接头与密封。')}</p>
 <button onClick={()=>chooseScope('all')}>{t('查看七版同名件')} ↘</button></div>
 <div><p>{t('从 v0.17 土培改为 v0.24 水培，45 项非承重配件中有 9 项列为直接移装候选。两份名单并不相同。')}</p>
 <button onClick={()=>chooseScope('nest')}>{t('查看移装候选')} ↘</button></div></section>}
 <section id="gallery">{!iot&&<small>02　/　COMPONENTS</small>}
 <div className="row"><h2>{t(iot?'监测与水路部件':'部件图廊')} <sup>{found.length+current.length}</sup></h2><input type="search" placeholder={t('搜索设计、部件、型号')} aria-label={t('搜索全部设计')} value={q} onChange={e=>setQ(e.target.value)}/></div>
 <div className="tools galleryTools">
 <Picker aria-label={t('部件分类')} value={cat} onValueChange={next=>setCat(next)}><option value="">{t('全部部件')}</option>{groups.filter(g=>!iot||iotParts.some(p=>p.category===g)).map(g=><option key={g} value={g}>{t(g)}</option>)}</Picker>
 <Picker aria-label={t('设计版本')} value={version} onValueChange={next=>setVersion(next)}><option value="">{t('全部版本')}</option>{iot&&<option value="monitor27">v0.27 · {t('监测')}</option>}{designs.map(d=><option key={d.key} value={d.key}>v{d.v} · {t(d.mode)}</option>)}</Picker>
 <Picker aria-label={t('共用范围')} value={scope} onValueChange={next=>setScope(next)}><option value="">{t('共用范围')}</option><option value="all">{t('七版同名')}</option><option value="both">{t('土培和水培')}</option><option value="multi">{t('多个版本')}</option>
 {parts.pairs.map(([a,b])=><option key={b} value={b}>{t('移装候选')} · {byKey[a].v} → {byKey[b].v}{a==='shopS'?' S/H':''}</option>)}</Picker>
 <Picker aria-label={t('状态')} value={status} onValueChange={next=>setStatus(next)}><option value="">{t('全部状态')}</option>{['设计中','待验证'].map(s=><option value={s} key={s}>{t(s)}</option>)}</Picker>
 <button onClick={reset}>{t('清除筛选')}</button></div>
 {current.length>0&&<MonitorList key={q+version} items={current} expanded={!!(q||version||cat||scope||status)}/>}
 {current.length>0&&found.length>0&&<p className="legacyNote">{t('以下为已公开的 7 套整机设计中的部件。v0.27 的监测配置另列于上方。')}</p>}
 {found.length>0&&<p>{t('状态按公开资料推定。有对应模型的部件待验证，仅有清单的部件标为设计中。选择版本可查看该版进度。')}</p>}
 {iot&&found.length>0&&<p>{t('以下是设计用途。选择部件可查看模型、适用版本和采购清单。')}</p>}
 <div className={iot?'iotList':'partGrid'}>{found.slice(0,iot?found.length:limit).map(p=>{
  const entry=version?p.entries.find(e=>e.d.key===version):p.preview
  if(iot)return <button className="iotPart" key={p.k} onClick={()=>pick({p,entry})}>
   <code>{p.id}</code><b>{t(p.item)}</b><span>{t(purpose(p))}</span>
   <Badge state={entry?.mesh?'待验证':'设计中'}/><span aria-hidden="true">↗</span>
  </button>
  return <button className="partCard" key={p.k} onClick={()=>pick({p,entry})}>
   <div className="partVisual"><PartImage p={p} entry={entry} mini/><code>{p.id}</code><Badge state={entry?.mesh?'待验证':'设计中'}/></div>
   <div className="partName">{t(p.item)} <span>↗</span></div>
   <small>{t(p.category)} · {p.entries.length} / 7　{p.pairs.length?t('移装候选'):''}</small>
  </button>
 })}</div>
 {!found.length&&!current.length&&<p>{t('当前筛选没有匹配物料。')}</p>}
 {!iot&&found.length>limit&&<button className="black more" onClick={()=>more(n=>n+12)}>{t('显示更多')}　＋</button>}
 {selected&&<PartDetail {...selected} close={()=>pick(null)} openRow={openRow}/>}</section></>
}
const sharedBoard=['current','2027-01-01','设计评审','共用监测板设计','两套固件编译通过']
const milestones={
 home:[
  ['done','2026-12-31','已发布','整机设计公开','7 套模型和物料清单'],
  sharedBoard,
  ['next',null,'待验证','实物装配与排水','架体与水路'],
  ['future',null,'未开始','实机联网测试','仍需现场验证']
 ],
 iot:[
  ['done','2026-12-31','v0.25','折弯水培架','双路循环方案'],
  ['done','2027-01-01','v0.26','双盆离线回放','合成数据与故障场景'],
  ['current',sharedBoard[1],'v0.27',sharedBoard[3],sharedBoard[4]],
  ['next',null,'下一步','台架测试','供电、探头与本地记录']
 ]
}
function Progress({project='home'}){
 const t=useT()
 const steps=milestones[project].map(([phase,day,status,title,description])=>({
  phase,date:day&&<UpdateDate day={day}/>,status:t(status),
  title:t(title),description:t(description)
 }))
 return <Timeline label={t(project==='home'?'项目里程碑':'监测系统进度')} steps={steps}/>
}
// Newest first. Dates refer to the public release or test in Pacific time.
const updates=[
 ['2027-01-01','home','首页与 IoT 页新增进度时间线。CSV 可先搜索、排序，再选择下载原件。'],
 ['2027-01-01','iot','IoT 页新增可切换的土培和水培架构图，展示监测、记录与独立水泵保护的关系。'],
 ['2027-01-01','iot','v0.27 共用监测板新增土培和水培配置对照及部件清单。两套固件已编译，尚未上板。'],
 ['2027-01-01','iot','v0.26 统一双盆离线回放记录，覆盖土培巡检和双路水培故障。回放使用合成数据。'],
 ['2027-01-01','home','首页和各页页脚新增更新记录入口，方便按日期查看全站变化。'],
 ['2026-12-31','iot','v0.25 折弯水培架为 v0.27 水培版提供机械基础，保留双路独立循环和备用增氧。'],
 ['2026-12-31','iot','新增 31 条监测与水路部件的用途说明，可按用途搜索并查看对应模型。'],
 ['2026-12-31','pod','STEP 和 CSV 下载文件名加入设计版本号，方便区分不同版本。'],
 ['2026-12-31','iot','灌溉与告警软件通过 37 项离线测试，实机联网尚未验证。'],
 ['2026-12-31','research','整理了 28 条研究资料，支持按分类和关键词查找，并提供原文链接。'],
 ['2026-12-31','compare','首批公开 7 套土培和水培设计，支持对比版本、查看 3D 模型和下载物料清单。'],
 ['2026-12-31','plants','汇总两家山葵种苗供应商的采购链接。'],
 ['2026-12-31','home','网站首次访问默认显示英文，可随时切换中文或日文。']
]
function UpdateDate({day}){
 const lang=useContext(Language)
 return <time dateTime={day}>{new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(day))}</time>
}
function Updates({d,preview=false}){
 const t=useT()
 const items=preview?updates.slice(0,2):updates
 return <section className="changeLog">
 {preview?<div className="row"><h2>{t('近期更新')}</h2><a href={link('updates',d)}>{t('查看全部更新')} →</a></div>:<h1>{t('更新记录')}</h1>}
 {[...new Set(items.map(([day])=>day))].map(day=><div className="changeDay" key={day}>
  <UpdateDate day={day}/>
  <ul>{items.filter(([date])=>date===day).map(([,target,message])=><li key={message}>
   <a href={link(target,d)}>{t(target==='home'?'网站':tabs[target])} ↗</a><span>{t(message)}</span>
  </li>)}</ul>
 </div>)}
 </section>
}
function SiteFooter({d}){
 const t=useT()
 return <footer><a className="logLink" href={link('updates',d)}>{t('更新记录')} →</a><span><Download file="LICENSE">MIT License ↓</Download> · {t('本站代码及原创设计采用 MIT 许可，第三方资料归原权利人所有。')}</span></footer>
}
function Home({openRow,d}){
 const t=useT()
 return <><img className="valley" src="valley.webp" alt={t('太平洋西北地区')}/>
 <section className="intro"><h1>{t('山葵庭院。')}<br/>{t('从一个部件开始。')}</h1>
 <div><p>{t('我们为太平洋西北地区的庭院设计了双盆种植架。这里整理了 7 套设计、95 个部件条目和 28 条研究资料，供你按庭院条件挑选和改造。')}</p>
 <button className="black" onClick={()=>document.getElementById('gallery').scrollIntoView({behavior:'smooth'})}>{t('浏览部件')} ↓</button> <a href={link('iot',d)}>IoT ↗</a></div></section>
 <Progress/><Updates d={d} preview/><Gallery openRow={openRow}/></>
}
const monitorParts=[
 ["M01","防护盒与信号线",1,1],
 ["M02","SHT40 冠层温湿度传感器",1,1],
 ["M03","XIAO ESP32C3",1,1],
 ["M04","MSE18B20D 温度探头与接头",2,6],
 ["M05","共用监测底板与时钟",1,1],
 ["M06","通风防溅罩",1,1],
 ["M07","监测电源模块与 3 节 AA 电池",1,1],
 ["H15","独立 5 V 适配器与进线",0,1]
]
function MonitorList({items,expanded}){
 const t=useT()
 const allRows=[[t('编号'),t('部件'),t('土培'),t('水培')],...monitorParts.map(([id,name,a,b])=>[id,t(name),a,b])]
 const rows=[allRows[0],...allRows.slice(1).filter(([id])=>items.some(r=>r[0]===id))]
 const csv=allRows.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')

 return <div className="monitorList">
   <CsvPreview name="monitor-v0.27.csv" rows={allRows} t={t} url={'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(csv)}/>
   <details open={expanded}><summary>v0.27 · {t('监测部件清单')} · {items.length}</summary><table>
    <thead><tr>{rows[0].map(x=><th key={x}>{x}</th>)}</tr></thead>
    <tbody>{rows.slice(1).map(([id,name,a,b])=><tr key={id}><td>{id}</td><td>{name}</td><td>{a}</td><td>{b}</td></tr>)}</tbody>
   </table></details>
  </div>
}
function FlowArrow(){
 return <svg className="flowArrow" viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M0 8H38M31 1L38 8L31 15"/></svg>
}
function Architecture({d}){
 const t=useT()
 const [mode,setMode]=useState(d.mode)
 const hydro=mode===modes[1]
 return <>
  <figure className="architecture">
   <figcaption><h2>v0.27 · {t('监测架构')}</h2>
    <div role="group" aria-label={t('切换图中的种植方式')}>{modes.map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{t(m)}</button>)}</div>
   </figcaption>
   <div aria-live="polite" aria-atomic="true">
    <div className="dataFlow">
     <div><small>01　/　{t('测量')}</small>
      <span><code>M02</code> SHT40 · {t('冠层温湿度')}</span>
      <span><code>M04</code> {t('两盆根温')}</span>
      {hydro&&<span><code>M04</code> {t('四处管壁温度')}</span>}
     </div>
     <FlowArrow/>
     <div className="monitorNode"><small>02　/　{t('共用监测板')}</small><b>XIAO ESP32C3</b>
      <span>{hydro?t('约每 5 秒采样'):t('每 5 分钟左右唤醒采样')}</span><code>M03 + M05</code>
     </div>
     <FlowArrow/>
     <div><small>03　/　{t('本地记录')}</small><b>1 MiB · {t('板载存储')}</b><span>{t('记录采样时间与读数，无需联网。')}</span>
      {hydro&&<span>{t('启动、状态变化及每 5 分钟写入一次。')}</span>}
     </div>
    </div>
    {hydro?<div className="protection">
     <div><b>H13 · {t('独立水泵保护')}</b><FlowArrow/><b>H14 · {t('只读状态摘要')}</b><FlowArrow/><b>M03 · {t('监测板输入')}</b></div>
     <p>{t('监测板无权启动或复位水泵。H14 状态解析尚未验证，默认关闭。')}</p>
    </div>:<p className="manualCare">{t('人工检查和浇水。系统不测土壤湿度，也不控制水泵。')}</p>}
   </div>
  </figure>
  <table className="monitorCompare" aria-label={t('配置对照')}>
   <thead><tr><th scope="col">{t('配置对照')}</th>{modes.map(m=><th key={m} scope="col">{t(m)}</th>)}</tr></thead>
   <tbody>{[[t('采样间隔'),t('约 5 分钟'),t('约 5 秒')],[t('供电'),t('3 节 AA 电池'),t('独立 5 V 电源，3 节 AA 电池仅为监测备电')],[t('温度探头'),t('2 支根温探头'),t('2 支根温探头和 4 支管壁探头，无法直接测量水温或流量')]].map(([label,soil,water])=>
    <tr key={label}><th scope="row">{label}</th><td>{soil}</td><td>{water}</td></tr>)}</tbody>
  </table>
 </>
}
function IoT({d}){
 const t=useT()
 return <div className="iotStatus">
  <div className="row"><h1>{t('IoT 项目进度')}</h1><small>{t('最近更新')} <UpdateDate day="2027-01-01"/></small></div>
  <p>{t('两套固件已编译，61 项离线软件测试通过。尚未上板，供电和传感器待实测。')}</p>
  <Progress project="iot"/>
  <Architecture d={d}/>
  <section><h2>{t('下一步')}</h2><ol>
   <li>{t('核对外部电源的电压范围，测试主备供电切换。')}</li>
   <li>{t('用模拟信号核对 H14 只读接口，确认它与 H13 水泵保护相互独立。')}</li>
   <li>{t('逐支确认探头位置，检查断电后能否恢复本地记录。')}</li>
  </ol></section>

 </div>
}

function App(){
 const [lang,setLang]=useState(()=>{try{return ['zh','ja','en'].find(l=>l===localStorage.getItem('wasabi-lang'))||'en'}catch{return 'en'}})
 const t=translate(lang)
 useEffect(()=>{
  document.documentElement.lang=lang==='zh'?'zh-CN':lang
  document.title='Open Wasabi PNW · '+translate(lang)('山葵种植设计库')
 },[lang])
 function chooseLanguage(next){
  setLang(next)
  try{localStorage.setItem('wasabi-lang',next)}catch{}
 }
 const [[page,d],route]=useState(getRoute)
 const [q,search]=useState(''),[part,setPart]=useState('')
 const clear=()=>{search('');setPart('')}
 useEffect(()=>{
  const change=()=>{route(getRoute());window.scrollTo(0,0)}
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 function openRow(design,row){
  setPart(row.category);search(row.id);location.hash=link('pod',design)
 }
 const filtered=(x,query=q,category=part)=>x.rows.filter(r=>(!category||r.category===category)&&(query.match(/^[A-Z]\d{2}$/i)?r.id===query.toUpperCase():matches(query,x.name,x.mode,'v'+x.v,r.id,r.item,r.category)))
 const shown=page==='pod'?designs.filter(x=>filtered(x).length):designs
 const rows=filtered(d)
 function choose(x){
  if(!shown.includes(x))clear()
  location.hash=link('pod',x)
 }
 function refine(query,category){
  search(query);setPart(category)
  const hits=designs.filter(x=>filtered(x,query,category).length)
  if(hits.length&&!hits.includes(d))location.replace(link('pod',hits.find(x=>x.mode===d.mode)||hits[0]))
 }
 return <Language.Provider value={lang}>
 <header><a href="#home" className="brand" onClick={clear}><img width="38" src="leaf.svg" alt=""/><div>Open Wasabi <i>PNW</i></div></a>
 <nav aria-label={t('工作区')}>{Object.entries(tabs).map(([id,label])=><button key={id} data-tab={id} aria-pressed={page===id} onClick={()=>{clear();location.hash=link(id,d)}}>{t(label)}</button>)}</nav>
 <Picker className="language" aria-label="Language / 语言 / 言語" value={lang} onValueChange={chooseLanguage}><option value="zh">{'中文'}</option><option value="ja">{'日本語'}</option><option value="en">English</option></Picker>
 {contact.repo&&<a className="db" href={contact.repo} target="_blank" rel="noreferrer">GitHub ↗</a>}</header>
 {page==='home'?<main className="landing"><Home {...{d,openRow}}/><SiteFooter d={d}/></main>:<div className={'reading '+page}>
 <main>{page==='pod'?<DesignSwitch {...{d,choose,shown,clear}}/>:<small id="kicker">WASABI POD　 /　 PACIFIC NORTHWEST</small>}
 {page==='updates'?<Updates d={d}/>:page==='iot'?<><IoT d={d}/><Gallery iot openRow={openRow}/></>:page==='plants'?<Plants/>:page==='research'?<Research/>:page==='feedback'?<Feedback key={d.key} d={d}/>:page==='compare'?<Compare d={d}/>:<>
 <div className="titlebar"><h1>{t(d.name)} <em>v{d.v}</em></h1><small>{t(d.mode)}　/　{t('双盆')}　/　{t('试制前设计')}</small></div>
 <div className="config"><input type="search" aria-label={t('搜索全部设计')} placeholder={t('搜索设计、部件、型号')} value={q} onChange={e=>refine(e.target.value,part)}/>
 <Picker aria-label={t('部件分类')} value={part} onValueChange={next=>refine(q,next)}><option value="">{t('全部部件')}</option>{groups.map(g=><option key={g} value={g}>{t(g)}</option>)}</Picker>
 <a href={link('plants',d)}>{t('种苗采购')} ↗</a><Download id="cad" design={d} format="step">{t('下载')} STEP ↓</Download><Download design={d} format="csv"/><a href={link('feedback',d)}>{t('反馈此设计')} ↗</a></div>
 {rows.length?<><Summary d={d} part={part} setPart={t=>refine(q,t)} focus={rows.length===1?rows[0].id:''}/><Materials key={d.key} d={d} rows={rows}/></>:
 <div className="tools">{t('当前筛选没有匹配物料。')}<button onClick={clear}>{t('清除筛选')}</button></div>}
 </>}
 <SiteFooter d={d}/>
 </main></div>}</Language.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
