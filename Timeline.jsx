export default function Timeline({label,steps}){
 return <div className="milestones">
  <h2>{label}</h2>
  <ol aria-label={label}>
   {steps.map(({title,phase,date,status,description})=>
    <li key={title} data-phase={phase} aria-current={phase==='current'?'step':undefined}>
     <div className="milestoneMeta">{date}<span>{status}</span></div>
     <h3>{title}</h3>
     {description&&<p>{description}</p>}
    </li>)}
  </ol>
 </div>
}
