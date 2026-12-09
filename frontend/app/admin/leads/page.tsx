'use client';
import { useState, useEffect, type FormEvent } from 'react';
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { Columns3, Download, GripVertical, Table2 } from 'lucide-react';
import { apiBase, dateTime, items, message, request, type Page } from '@/components/admin/api';
import { LeadDetail } from '@/components/admin/lead-detail';
import { allowedStages, ownerName, stages, stageLabels, type Lead, type Stage, type TeamUser } from '@/components/admin/lead-types';
import { Feedback, PageHeading, useSession } from '@/components/admin/shell';
import { StageForm } from '@/components/admin/stage-form';

function Card({lead,onOpen}:{lead:Lead;onOpen:()=>void}) {
  const drag = useDraggable({id:lead._id, disabled: !allowedStages(lead.stage).length});
  return <div ref={drag.setNodeRef} className={'ad-lead-card'+(drag.isDragging?' is-dragging':'')} style={drag.transform?{transform:'translate('+drag.transform.x+'px,'+drag.transform.y+'px)'}:undefined}>
    <button className="ad-row-button" onClick={onOpen}>{lead.name}</button>{allowedStages(lead.stage).length>0 && <button className="ad-grip" {...drag.attributes} {...drag.listeners} aria-label={'Move '+lead.name}><GripVertical size={16}/></button>}
    <span className="ad-muted">{lead.city || 'City unspecified'}</span><span className="ad-muted">{dateTime(lead.createdAt)}</span></div>
}
function Lane({stage,leads,open}:{stage:Stage;leads:Lead[];open:(id:string)=>void}) {
  const {setNodeRef,isOver} = useDroppable({id:stage});
  return <section ref={setNodeRef} className={'ad-lane'+(isOver?' is-over':'')}><header><span className="ad-tag" data-stage={stage}>{stageLabels[stage]}</span><span>{leads.length}</span></header>{leads.map(lead=><Card key={lead._id} lead={lead} onOpen={()=>open(lead._id)}/>)}</section>
}
export default function Leads() {
  const {token,user} = useSession();
  const [records,setRecords] = useState<Page<Lead>>();
  const [people,setPeople] = useState<TeamUser[]>([]);
  const [board,setBoard] = useState(false);
  const [filters,setFilters] = useState('');
  const [page,setPage] = useState(1);
  const [rev,refresh] = useState(0);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [detail,setDetail] = useState('');
  const [transition,setTransition] = useState<{lead:Lead;stage:Stage}>();
  useEffect(()=>{
    const abort = new AbortController();
    setLoading(true);setError('');
    request<Page<Lead>>('/admin/leads?limit=30&page='+page+'&'+filters,{signal:abort.signal},token).then(setRecords)
      .catch(e=>{if(!abort.signal.aborted)setError(message(e))}).finally(()=>{if(!abort.signal.aborted)setLoading(false)});
    return ()=>abort.abort();
  },[token,filters,page,rev]);
  useEffect(()=>{
    if(user.role!=='ADMIN')return;
    const abort=new AbortController();
    request<Page<TeamUser>>('/admin/users?limit=100',{signal:abort.signal},token).then(r=>setPeople(items(r))).catch(e=>{if(!abort.signal.aborted)setError(message(e))});
    return ()=>abort.abort();
  },[token,user.role]);
  function apply(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for(const [key,value] of new FormData(event.currentTarget))if(value)params.set(key,String(value));
    setFilters(params.toString());setPage(1);
  }
  function setLocal(lead:Lead){setRecords(current=>current && {...current,items:current.items.map(row=>row._id===lead._id?lead:row)})}
  function drop(event:DragEndEvent){
    const lead=records?.items.find(row=>row._id===event.active.id);
    const target=event.over?.id as Stage | undefined;
    if(!lead || !target || target===lead.stage)return;
    if(allowedStages(lead.stage).includes(target)){setTransition({lead,stage:target});setError('')}
    else setError('Choose the next stage in the pipeline or mark the lead lost.');
  }
  async function exportCsv(){
    try{
      const response=await fetch(apiBase+'/admin/leads/export.csv?'+filters,{headers:{Authorization:'Bearer '+token}});
      if(!response.ok)throw new Error('Export failed. Try again.');
      const href=URL.createObjectURL(await response.blob());
      const link=document.createElement('a');link.href=href;link.download='solar-leads.csv';link.click();setTimeout(()=>URL.revokeObjectURL(href),5000);
    }catch(e){setError(message(e))}
  }
  return <><PageHeading title="Lead pipeline" description="Review enquiries, record follow-ups and track each site visit.">
    <button className="ad-button" onClick={()=>setBoard(!board)}>{board?<Table2 size={16}/>:<Columns3 size={16}/>} {board?'Table view':'Board view'}</button>
    {user.role==='ADMIN' && <button className="ad-button" onClick={exportCsv}><Download size={16}/> Export CSV</button>}</PageHeading>
    <form className="ad-panel ad-filter" onSubmit={apply}><label>Search<input name="search" placeholder="Name or phone"/></label><label>City<input name="city" placeholder="All cities"/></label>
      <label>Stage<select name="stage"><option value="">All stages</option>{stages.map(s=><option key={s} value={s}>{stageLabels[s]}</option>)}</select></label>
      {user.role==='ADMIN' && <label>Owner<select name="assignedTo"><option value="">All owners</option>{people.filter(p=>p.role==='SALES').map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></label>}
      <label>From<input type="date" name="from"/></label><label>Through<input type="date" name="to"/></label><button className="ad-button ad-primary">Apply filters</button>
    </form><Feedback loading={loading} error={error}/>
    {!loading && (records?.items.length ? board ? <DndContext onDragEnd={drop}><div className="ad-kanban">{stages.map(s=><Lane key={s} stage={s} leads={records.items.filter(l=>l.stage===s)} open={setDetail}/>)}</div></DndContext> :
      <div className="ad-table-wrap"><table className="ad-table"><thead><tr>{['Lead','City','Stage','Owner','Follow-up'].map(s=><th key={s}>{s}</th>)}</tr></thead>
      <tbody>{records.items.map(l=><tr key={l._id}><td><button className="ad-row-button" onClick={()=>setDetail(l._id)}>{l.name}</button><small className="ad-muted">{l.phone}</small></td><td>{l.city || '—'}</td><td><span className="ad-tag" data-stage={l.stage}>{stageLabels[l.stage]}</span></td><td>{ownerName(l.assignedTo,people)}</td><td>{l.nextFollowUpAt?dateTime(l.nextFollowUpAt):'—'} {l.nextFollowUpAt && Date.parse(l.nextFollowUpAt)<Date.now() && allowedStages(l.stage).length>0 && <span className="ad-tag is-overdue">Overdue</span>}</td></tr>)}</tbody></table></div> :
      !error && <div className="ad-empty"><h2>No matching leads</h2><p>New enquiries will appear here when they match your filters.</p></div>)}
    {records && <div className="ad-paging"><span>{records.total} leads · page {page} of {Math.max(1,records.totalPages)}</span><div className="ad-actions"><button className="ad-button" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button><button className="ad-button" disabled={page>=records.totalPages} onClick={()=>setPage(page+1)}>Next</button></div></div>}
    {detail && !transition && <LeadDetail key={detail} id={detail} people={people} onClose={()=>setDetail('')} onLeadChanged={setLocal} onStage={(lead,stage)=>setTransition({lead,stage})}/>}
    {transition && <StageForm {...transition} onClose={()=>setTransition(undefined)} onPending={()=>setLocal({...transition.lead,stage:transition.stage})} onRollback={()=>setLocal(transition.lead)} onComplete={()=>{setTransition(undefined);refresh(n=>n+1)}}/>}
  </>
}
