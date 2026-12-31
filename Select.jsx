import * as Select from '@radix-ui/react-select'
import {Children,useState} from 'react'

const ALL='__all__'
export default function Picker({value,onValueChange,children,className='',...props}){
 const [container,setContainer]=useState(null)
 const options=Children.toArray(children).map(({props})=>({
  id:props.value||ALL,label:Children.toArray(props.children).join('')
 }))
 const language=className==='language'
 return <Select.Root value={value||ALL} onValueChange={id=>onValueChange(id===ALL?'':id)}>
  <Select.Trigger {...props} className={'picker '+className} ref={node=>{if(node)setContainer(node.closest('dialog'))}}>
   <Select.Value/>
   <Select.Icon asChild><svg className="pickerArrow" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"><path d="M4.5 7 9 11.5 13.5 7"/></svg></Select.Icon>
  </Select.Trigger>
  <Select.Portal container={container}>
   <Select.Content className={'pickerMenu'+(language?' darkMenu':'')} position="popper" align={language?'end':'start'} sideOffset={8} collisionPadding={10}>
    <Select.Viewport className="pickerList">
     {options.map(({id,label})=><Select.Item key={id} value={id} className="pickerItem" data-choice={id}>
      <Select.ItemText>{label}</Select.ItemText>
      <Select.ItemIndicator><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m3 8 3 3 7-7"/></svg></Select.ItemIndicator>
     </Select.Item>)}
    </Select.Viewport>
   </Select.Content>
  </Select.Portal>
 </Select.Root>
}
