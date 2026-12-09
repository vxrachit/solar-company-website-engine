'use client';

import Link from 'next/link';
import { Activity, Banknote, BadgeCheck, ClipboardList, PanelsTopLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { message, request, rupees } from '../../components/admin/api';
import { Feedback, PageHeading, useSession } from '../../components/admin/shell';
import { stageColors, stageLabels, type Stage } from '../../components/admin/lead-types';

type Count = { name: string; count: number };
type Analytics = {
  totalLeads: number; wonLeads: number; conversionRate: number; averageSystemKw: number;
  pipelineValuePaise: number; byStage: Count[]; byCity: Count[]; bySource: Count[];
};

function Counts({ title, rows }: { title: string; rows: Count[] }) {
  return <section className="ad-panel"><h2>{title}</h2>
    {rows.length ? <ul className="ad-list">{rows.slice(0, 8).map(({ name, count }) => (
      <li key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{name || 'Unknown'}</span><strong>{count}</strong></li>
    ))}</ul> : <p className="ad-muted">No enquiries recorded.</p>}
  </section>;
}

export default function Overview() {
  const { token, user } = useSession();
  const [data, setData] = useState<Analytics>();
  const [error, setError] = useState('');

  useEffect(() => {
    if (user.role !== 'ADMIN') return;
    const controller = new AbortController();
    request<Analytics>('/admin/analytics', { signal: controller.signal }, token)
      .then(setData).catch((failure: unknown) => { if (!controller.signal.aborted) setError(message(failure)); });
    return () => controller.abort();
  }, [token, user.role]);

  return <>
    <PageHeading title="Operations overview" description={user.role === 'ADMIN' ? 'Track enquiries, pipeline value, and closed sales.' : 'Review the enquiries assigned to you.'}>
      <Link className="ad-button ad-primary" href="/admin/leads"><ClipboardList size={16} /> Open leads</Link>
    </PageHeading>
    {user.role === 'SALES' ? <div className="ad-empty"><ClipboardList size={24} /><h2>Your leads and site visits</h2><p>Open your leads to record calls, follow-ups, quotes, and sale outcomes.</p></div> : <Feedback error={error} loading={!data && !error} />}
    {data && <div className="ad-stack">
      <div className="ad-grid">
        {[
          { label: 'Total leads', value: data.totalLeads, icon: ClipboardList },
          { label: 'Won', value: data.wonLeads, icon: BadgeCheck },
          { label: 'Conversion', value: new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 }).format(data.conversionRate), detail: 'Won ÷ total leads', icon: Activity },
          { label: 'Average system size', value: data.averageSystemKw.toFixed(1) + ' kW', icon: PanelsTopLeft },
          { label: 'Pipeline value', value: rupees(data.pipelineValuePaise), icon: Banknote },
        ].map(({ label, value, detail, icon: Icon }) => <div className="ad-panel ad-metric" key={label}><span><Icon size={16} /> {label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>)}
      </div>
      <div className="ad-columns">
        <section className="ad-panel"><h2>Leads by stage</h2>
          {data.byStage.length ? <div className="ad-chart" role="img" aria-label={data.byStage.map(({ name, count }) => (stageLabels[name as Stage] ?? name) + ': ' + count).join(', ')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byStage.map(({ name, count }) => ({ stage: name, label: stageLabels[name as Stage] ?? name, count }))} margin={{ left: -20, right: 4, top: 8 }}>
                <CartesianGrid vertical={false} stroke="#e2ebe4" /><XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f2f6f2' }} /><Bar name="Leads" dataKey="count" radius={[4, 4, 0, 0]}>
                  {data.byStage.map(({ name }) => <Cell key={name} fill={stageColors[name as Stage] ?? '#417859'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div> : <div className="ad-empty">Lead activity will appear here.</div>}
        </section>
        <div className="ad-stack"><Counts title="Lead sources" rows={data.bySource} /><Counts title="Enquiries by city" rows={data.byCity} /></div>
      </div>
    </div>}
  </>;
}
