import React,{useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {classify,draftReply} from './classifier.js';
import {SEED_LEADS,TEMPLATES} from './seed.js';
import './style.css';

function sla(min){return min<60?'green':min<240?'yellow':'red';}
function App(){
  const [leads,setLeads]=useState(()=>SEED_LEADS.map(l=>({...l,...classify(l.message),status:'new'})));
  const [sel,setSel]=useState(leads[0]);
  const [draft,setDraft]=useState(()=>draftReply(leads[0],leads[0]));
  const [input,setInput]=useState('');
  const stats=useMemo(()=>({total:leads.length,fr:leads.filter(l=>l.language==='fr').length,urgent:leads.filter(l=>l.urgency==='high').length,pending:leads.filter(l=>l.needsApproval&&l.status==='new').length}),[leads]);
  const pick=l=>{setSel(l);setDraft(draftReply(l,l));};
  const send=()=>{const u=leads.map(l=>l.id===sel.id?{...l,status:'replied'}:l);setLeads(u);setSel({...sel,status:'replied'});};
  const simulate=()=>{if(!input.trim())return;const l={id:Date.now(),name:'New Lead',channel:'Simulated webhook',minutesAgo:0,message:input,...classify(input),status:'new'};setLeads([l,...leads]);pick(l);setInput('');};
  return <div className="app">
    <header><h1>RelayDesk <span>/ Relais</span></h1><p>Every lead gets a reply in their own language, within minutes.</p></header>
    <section className="stats"><div>{stats.total}<small>leads today</small></div><div>{stats.fr}<small>en français</small></div><div>{stats.urgent}<small>urgent</small></div><div>{stats.pending}<small>awaiting approval</small></div></section>
    <main>
      <ul className="inbox">{leads.map(l=><li key={l.id} className={sel.id===l.id?'sel':''} onClick={()=>pick(l)}>
        <b>{l.name}</b><span className="badge">{l.language.toUpperCase()}</span><span className={'badge '+l.urgency}>{l.urgency}</span>
        <span className={'sla '+sla(l.minutesAgo)}>{l.minutesAgo}m</span><p>{l.message}</p><small>{l.channel} · {l.status}</small></li>)}</ul>
      <section className="detail"><h2>{sel.name}</h2><p>{sel.message}</p>
        <p className="meta">Language: {sel.language==='fr'?'Français':'English'} · Intent: {sel.intent}{sel.needsApproval?' · needs owner approval':''}</p>
        <label>Reply draft ({sel.language.toUpperCase()})<textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={5}/></label>
        <button onClick={send} disabled={sel.status==='replied'}>{sel.status==='replied'?'Sent ✓':'Approve & Send'}</button>
        <div className="sim"><h3>Simulate a new lead</h3><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Bonjour, fuite urgente… / Hi, need a quote…"/><button onClick={simulate}>Inject webhook</button></div>
        <div className="tpl"><h3>Bilingual templates</h3>{TEMPLATES.map(t=><p key={t.key}>{t.en} — {t.fr||<em className="missing">⚠ traduction manquante</em>}</p>)}</div>
      </section>
    </main></div>;
}
createRoot(document.getElementById('root')).render(<App/>);
