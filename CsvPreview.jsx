import {useState,useRef,useEffect} from 'react'
import {createPortal} from 'react-dom'
import Picker from './Select.jsx'

// Bundled public files only. Keep original column names, quoting and record order.
function parseCsv(text){
 const rows=[]
 let row=[],cell='',quoted=false
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&c===','){row.push(cell);cell=''}
  else if(!quoted&&(c==='\n'||c==='\r')){
   rows.push([...row,cell]);row=[];cell=''
   if(c==='\r'&&text[i+1]==='\n')i++
  }else cell+=c
 }
 if(row.length||cell)rows.push([...row,cell])
 return rows
}

export default function CsvPreview({name,url,file,rows,focusId,t}){
 const [data,setData]=useState(null)
 return <>
  <button type="button" className="csvOpen" title={name} onClick={()=>setData(rows||parseCsv(PUBLIC_CSV[file]))}>{t('预览 CSV')}</button>
  {data&&createPortal(<PreviewTable {...{name,url,data,focusId,t}} dismiss={()=>setData(null)}/>,document.body)}
 </>
}
function PreviewTable({name,url,data,focusId,t,dismiss}){
 const modal=useRef(),area=useRef()
 const [q,search]=useState(''),[column,select]=useState(''),[sort,order]=useState(null)
 const [headers,...rows]=data
 const needle=q.trim().toLowerCase()
 const visible=rows.map((cells,i)=>({cells,line:i+2})).filter(({cells})=>
  (column===''?cells:[cells[column]]).some(v=>String(v).toLowerCase().includes(needle)))
 if(sort){
  const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'})
  visible.sort((a,b)=>{
   const x=a.cells[sort.index],y=b.cells[sort.index]
   const cmp=x!==''&&y!==''&&Number.isFinite(+x)&&Number.isFinite(+y)?x-y:collator.compare(x,y)
   return sort.dir*cmp
  })
 }
 useEffect(()=>{
  const el=modal.current
  el.showModal()
  el.querySelector('.sourceRow')?.scrollIntoView({block:'center'})
  window.addEventListener('hashchange',dismiss)
  return ()=>{window.removeEventListener('hashchange',dismiss);el.close()}
 },[])
 useEffect(()=>{if(q||sort||column)area.current.scrollTop=0},[q,column,sort])
 function toggle(index){
  order(sort?.index!==index?{index,dir:1}:sort.dir===1?{index,dir:-1}:null)
 }
 return <dialog className="csvDialog" ref={modal} aria-label={name} onCancel={dismiss}>
  <div className="csvHead"><h2>{name}</h2><a href={url} download={name}>{t('下载原件')} ↓</a>
   <button className="close" onClick={dismiss} aria-label={t('关闭')}>×</button></div>
  <div className="csvTools">
   <input type="search" value={q} onChange={e=>search(e.target.value)} placeholder={t('搜索表中内容')} aria-label={t('搜索表中内容')}/>
   <Picker value={column} onValueChange={select} aria-label={t('搜索范围')}><option value="">{t('所有列')}</option>
    {headers.map((h,i)=><option key={i} value={String(i)}>{h}</option>)}
   </Picker>
   <button onClick={()=>{search('');select('');order(null);area.current.scrollTop=area.current.scrollLeft=0}}>{t('重置')}</button>
   <small role="status">{visible.length} / {rows.length} {t('项')}</small>
  </div>
  <div className="csvViewport" ref={area} tabIndex={0} role="region" aria-label={name}>
   <table aria-label={name}><thead><tr><th scope="col">#</th>{headers.map((h,i)=>
    <th key={i} scope="col" aria-sort={sort?.index!==i?'none':sort.dir===1?'ascending':'descending'}>
     <button onClick={()=>toggle(i)}>{h} {sort?.index!==i?'↕':sort.dir===1?'↑':'↓'}</button>
    </th>)}</tr></thead>
    <tbody>{visible.map(({cells,line})=><tr key={line} className={focusId&&cells[0]===focusId?'sourceRow':''}>
     <th scope="row">{line}</th>{cells.map((v,i)=><td key={i}>{v}</td>)}
    </tr>)}</tbody>
   </table>
   {!visible.length&&<p>{t('当前筛选没有匹配物料。')}</p>}
  </div>
 </dialog>
}
