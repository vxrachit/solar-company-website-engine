'use client';
import { useEffect,useState,type FormEvent } from 'react';
import type { CalculatorSettings } from '@solar/core';
import { Plus, Save } from 'lucide-react';
import { change,dateTime,message,request } from '@/components/admin/api';
import { AdminOnly, Feedback, PageHeading, useSession } from '@/components/admin/shell';

type Version = {version:number;updatedAt?:string;values:CalculatorSettings};
type SettingsResponse = {current:CalculatorSettings;history:Version[]};
const physical = [
  ['panelWatt','Panel output (W)'],['panelWidthM','Panel width (m)'],['panelLengthM','Panel length (m)'],
  ['panelFootprintM2','Panel footprint (m²)'],['panelSpacingM','Panel spacing (m)'],['edgeClearanceM','Roof edge clearance (m)'],
  ['obstacleClearanceM','Obstacle clearance (m)'],['usableFactor','Usable area (%)']
] as const;
const financial = [
  ['exportRatePaise','Export tariff (₹/kWh)'],['highBillThresholdPaise','High-bill threshold (₹)'],['degradation','Annual degradation (%)'],
  ['escalation','Annual tariff increase (%)'],['co2KgPerUnit','Avoided CO₂ (kg/kWh)'],['budgetFactor','Budget sizing (%)']
] as const;
function clean(record:CalculatorSettings){const copy={...record} as CalculatorSettings & {updatedBy?:unknown;updatedAt?:unknown};delete copy.updatedAt;delete copy.updatedBy;return copy}
function SettingsForm(){
  const {token}=useSession();
  const [record,setRecord]=useState<CalculatorSettings>();
  const [history,setHistory]=useState<Version[]>([]);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const [rev,setRev]=useState(0);
  useEffect(()=>{
    const abort=new AbortController();
    request<SettingsResponse>('/admin/settings',{signal:abort.signal},token).then(r=>{setRecord(clean(r.current));setHistory(r.history);setError('')}).catch(e=>{if(!abort.signal.aborted)setError(message(e))});
    return ()=>abort.abort();
  },[token,rev]);
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    setBusy(true);setError('');setNotice('');
    try{await request('/admin/settings',change('PUT',record),token);setRev(n=>n+1);setNotice('New settings version published.')}catch(e){setError(message(e))}finally{setBusy(false)}
  }
  if(!record)return <><PageHeading title="Calculator settings"/><Feedback error={error} loading={!error}/><button className="ad-button" onClick={()=>setRev(n=>n+1)}>Reload settings</button></>
  function update<K extends keyof CalculatorSettings>(key:K,value:CalculatorSettings[K]){setRecord(old=>old && {...old,[key]:value})}
  function scalar(fields:ReadonlyArray<readonly [typeof physical[number][0] | typeof financial[number][0],string]>){
    return fields.map(([key,label])=>{
      const scale=key.endsWith('Paise')?0.01:label.endsWith('(%)')?100:1;
      const value=record?.[key];
      return <label key={key}>{label}<input required={key!=='budgetFactor'} type="number" step="any" min="0" value={value===undefined?'':Number((value*scale).toFixed(8))} onChange={e=>update(key,e.target.value==='' && key==='budgetFactor'?undefined:key.endsWith('Paise')?Math.round(Number(e.target.value)/scale):Number(e.target.value)/scale)}/></label>;
    })
  }
  return <><PageHeading title="Calculator settings" description={'Active version '+record.version+' · Changes apply to new estimates.'}><button className="ad-button" onClick={()=>{if(window.confirm('Reload saved settings and discard your edits?'))setRev(n=>n+1)}}>Reload saved values</button></PageHeading><Feedback error={error} success={notice}/>
    <form onSubmit={save} className="ad-stack ad-form">
      <section className="ad-panel ad-stack"><h2>City rates</h2><label>Default city<select value={record.defaultCity} onChange={e=>update('defaultCity',e.target.value)}>{record.cities.filter(c=>c.active).map((c,i)=><option key={i}>{c.name}</option>)}</select></label>
        {record.cities.map((c,i)=>{
          const updateCity=(patch:Partial<typeof c>)=>update('cities',record.cities.map((v,j)=>j===i?{...v,...patch}:v));
          return <fieldset key={i}><legend>{c.name||'New city'}</legend><div className="ad-form-columns"><label>Name<input required value={c.name} onChange={e=>updateCity({name:e.target.value})}/></label>
            <label>Tariff (₹/kWh)<input type="number" step=".01" min=".01" required value={c.tariffPaise/100} onChange={e=>updateCity({tariffPaise:Math.round(Number(e.target.value)*100)})}/></label>
            <label>Generation (kWh/kW/day)<input type="number" step="any" required min=".1" value={c.genPerKwPerDay} onChange={e=>updateCity({genPerKwPerDay:Number(e.target.value)})}/></label>
            <label className="ad-check"><input type="checkbox" checked={c.active} onChange={e=>updateCity({active:e.target.checked})}/>Active</label></div></fieldset>
        })}
        <div><button type="button" className="ad-button" onClick={()=>update('cities',[...record.cities,{...record.cities[0],name:'',active:true}])}><Plus size={15}/>Add city</button></div>
      </section>
      <section className="ad-panel"><h2>Panel dimensions and clearances</h2><div className="ad-form-columns">{scalar(physical)}</div></section>
      <section className="ad-panel"><h2>Savings and projections</h2><div className="ad-form-columns">{scalar(financial)}</div></section>
      <section className="ad-panel ad-stack"><h2>Installation cost slabs</h2><p className="ad-muted">Upper limits are inclusive. The last row covers every larger system.</p>
        {record.costSlabs.map((s,i)=><div className="ad-form-columns" key={i}><label>Up to (kW)<input type="number" step="any" min=".001" disabled={s.upToKw===null} value={s.upToKw??''} placeholder="No limit" onChange={e=>update('costSlabs',record.costSlabs.map((v,j)=>i===j?{...v,upToKw:Number(e.target.value)}:v))}/></label>
          <label>Cost (₹/kW)<input required type="number" step=".01" min=".01" value={s.costPerKwPaise/100} onChange={e=>update('costSlabs',record.costSlabs.map((v,j)=>i===j?{...v,costPerKwPaise:Math.round(Number(e.target.value)*100)}:v))}/></label>
          {s.upToKw!==null && <button type="button" className="ad-button" onClick={()=>update('costSlabs',record.costSlabs.filter((_,j)=>i!==j))}>Remove slab</button>}</div>)}
        <div><button type="button" className="ad-button" onClick={()=>{const prev=record.costSlabs.slice(0,-1); const last=record.costSlabs[record.costSlabs.length-1];update('costSlabs',[...prev,{...last,upToKw:(prev.at(-1)?.upToKw??0)+1},last])}}>Add cost slab</button></div></section>
      <section className="ad-panel ad-stack"><h2>Residential subsidy</h2>
        <label>Calculation method<select value={record.subsidyPerKwPaise===undefined?'slabs':'rate'} onChange={e=>setRecord({...record,subsidyPerKwPaise:e.target.value==='rate'?0:undefined,subsidySlabs:e.target.value==='rate'?[]:[{upToKw:null,amountPaise:0}]})}><option value="slabs">Fixed amount by system size</option><option value="rate">Amount per kW</option></select></label>
        {record.subsidyPerKwPaise!==undefined?<label>Subsidy (₹/kW)<input type="number" min="0" step=".01" value={record.subsidyPerKwPaise/100} onChange={e=>update('subsidyPerKwPaise',Math.round(Number(e.target.value)*100))}/></label>:
        <>{record.subsidySlabs.map((s,i)=><div key={i} className="ad-form-columns"><label>Up to (kW)<input type="number" min=".001" step="any" disabled={s.upToKw===null} placeholder="No limit" value={s.upToKw??''} onChange={e=>update('subsidySlabs',record.subsidySlabs.map((v,j)=>i===j?{...v,upToKw:Number(e.target.value)}:v))}/></label>
        <label>Subsidy (₹)<input type="number" min="0" step=".01" value={s.amountPaise/100} onChange={e=>update('subsidySlabs',record.subsidySlabs.map((v,j)=>i===j?{...v,amountPaise:Math.round(Number(e.target.value)*100)}:v))}/></label>
        {s.upToKw!==null && <button type="button" className="ad-button" onClick={()=>update('subsidySlabs',record.subsidySlabs.filter((_,j)=>i!==j))}>Remove slab</button>}</div>)}
        <div><button type="button" className="ad-button" onClick={()=>{const prev=record.subsidySlabs.slice(0,-1);const last=record.subsidySlabs.at(-1)??{upToKw:null,amountPaise:0};update('subsidySlabs',[...prev,{...last,upToKw:(prev.at(-1)?.upToKw??0)+1},last])}}>Add subsidy slab</button></div></>}
        <label>Maximum subsidy (₹, optional)<input type="number" min="0" step=".01" value={record.subsidyCapPaise===undefined?'':record.subsidyCapPaise/100} onChange={e=>update('subsidyCapPaise',e.target.value===''?undefined:Math.round(Number(e.target.value)*100))}/></label>
      </section><div><button className="ad-button ad-primary" disabled={busy}><Save size={16}/>{busy?'Publishing…':'Publish settings version'}</button></div>
    </form>
    <section className="ad-panel" style={{marginTop:20}}><h2>Version history</h2><ul className="ad-list">{history.map(h=><li key={h.version}><details><summary>Version {h.version} {h.updatedAt && ' · '+dateTime(h.updatedAt)}</summary><pre style={{overflowX:'auto',fontSize:12}}>{JSON.stringify(h.values,null,2)}</pre></details></li>)}</ul></section>
  </>
}
export default function Settings(){return <AdminOnly><SettingsForm/></AdminOnly>}

