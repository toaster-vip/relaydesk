import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { classify, draftReply } from './classifier.js';
import { SEED_LEADS, TEMPLATES } from './seed.js';
import './style.css';

// RelayDesk / Relais — bilingual (EN/FR) lead follow-up inbox for small
// businesses in Quebec and Atlantic Canada. Demo data is seeded locally and
// persisted in localStorage; the production path swaps this store for the
// Amplify backend (Postgres + auth + Data API) without changing the UI.

const STORE_KEY = 'relaydesk-v2';

function seedState(now = Date.now()) {
  return {
    leads: SEED_LEADS.map(l => ({
      ...l,
      ...classify(l.message),
      status: 'new',
      receivedAt: now - l.minutesAgo * 60000,
    })),
    templates: TEMPLATES.map(t => ({ ...t })),
    activity: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.leads) && Array.isArray(parsed.templates)) return parsed;
    }
  } catch { /* fall through to seed */ }
  return seedState();
}

function waitMinutes(lead, now) {
  return Math.max(0, Math.floor((now - lead.receivedAt) / 60000));
}
function slaClass(min) { return min < 60 ? 'green' : min < 240 ? 'yellow' : 'red'; }
function fmtWait(min) {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h}h ${min % 60}m` : `${h}h`;
}

const FILTERS = [
  ['all', 'All / Tous'],
  ['fr', 'Français'],
  ['en', 'English'],
  ['urgent', 'Urgent'],
  ['approval', 'Awaiting approval'],
  ['replied', 'Replied'],
];

function App() {
  const [state, setState] = useState(loadState);
  const [selId, setSelId] = useState(() => state.leads[0]?.id);
  const [draft, setDraft] = useState('');
  const [input, setInput] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
  }, [state]);

  // SLA clocks tick live so a lead visibly ages from green to red.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const sel = state.leads.find(l => l.id === selId) || state.leads[0];

  useEffect(() => {
    if (sel) setDraft(sel.sentReply || draftReply(sel, sel));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selId]);

  const stats = useMemo(() => ({
    total: state.leads.length,
    fr: state.leads.filter(l => l.language === 'fr').length,
    urgent: state.leads.filter(l => l.urgency === 'high' && l.status === 'new').length,
    pending: state.leads.filter(l => l.needsApproval && l.status === 'new').length,
    replied: state.leads.filter(l => l.status === 'replied').length,
  }), [state.leads]);

  const visible = state.leads.filter(l => {
    if (filter === 'fr' && l.language !== 'fr') return false;
    if (filter === 'en' && l.language !== 'en') return false;
    if (filter === 'urgent' && !(l.urgency === 'high' && l.status === 'new')) return false;
    if (filter === 'approval' && !(l.needsApproval && l.status === 'new')) return false;
    if (filter === 'replied' && l.status !== 'replied') return false;
    if (query && !`${l.name} ${l.message} ${l.channel}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const send = () => {
    if (!sel || sel.status === 'replied' || !draft.trim()) return;
    const at = Date.now();
    setState(s => ({
      ...s,
      leads: s.leads.map(l => l.id === sel.id
        ? { ...l, status: 'replied', sentReply: draft, repliedAt: at }
        : l),
      activity: [
        { at, text: `Replied to ${sel.name} in ${sel.language.toUpperCase()} after ${fmtWait(waitMinutes(sel, at))} (${sel.intent})` },
        ...s.activity,
      ].slice(0, 30),
    }));
  };

  const simulate = () => {
    if (!input.trim()) return;
    const lead = {
      id: Date.now(),
      name: 'New Lead',
      channel: 'Simulated webhook',
      message: input.trim(),
      ...classify(input),
      status: 'new',
      receivedAt: Date.now(),
    };
    setState(s => ({ ...s, leads: [lead, ...s.leads] }));
    setSelId(lead.id);
    setFilter('all');
    setInput('');
  };

  const editTemplate = (key, lang, value) => {
    setState(s => ({
      ...s,
      templates: s.templates.map(t => t.key === key ? { ...t, [lang]: value || null } : t),
    }));
  };

  const insertTemplate = (t) => {
    // Missing-translation guard: never send a template in the wrong language.
    const text = t[sel.language];
    if (!text) return;
    setDraft(d => (d.trim() ? `${d.trim()} ${text}` : text));
  };

  const exportCsv = () => {
    const rows = [['name', 'channel', 'language', 'urgency', 'intent', 'status', 'wait_minutes', 'message']];
    for (const l of state.leads) {
      rows.push([l.name, l.channel, l.language, l.urgency, l.intent, l.status, waitMinutes(l, now), l.message]);
    }
    const csv = rows.map(r => r.map(c => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'relaydesk-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetDemo = () => {
    const fresh = seedState();
    setState(fresh);
    setSelId(fresh.leads[0].id);
    setFilter('all');
    setQuery('');
  };

  return (
    <div className="app">
      <header>
        <h1>RelayDesk <span>/ Relais</span></h1>
        <p>Every lead gets a reply in their own language, within minutes.
          Chaque demande reçoit une réponse dans sa langue, en quelques minutes.</p>
      </header>

      <section className="stats">
        <div>{stats.total}<small>leads today</small></div>
        <div>{stats.fr}<small>en français</small></div>
        <div>{stats.urgent}<small>urgent, unreplied</small></div>
        <div>{stats.pending}<small>awaiting approval</small></div>
        <div>{stats.replied}<small>replied</small></div>
      </section>

      <div className="toolbar">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={filter === key ? 'chip on' : 'chip'} onClick={() => setFilter(key)}>{label}</button>
        ))}
        <input className="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Search name, message, channel…" />
        <button className="chip" onClick={exportCsv}>Export CSV</button>
        <button className="chip" onClick={resetDemo}>Reset demo</button>
      </div>

      <main>
        <ul className="inbox">
          {visible.map(l => {
            const wait = waitMinutes(l, now);
            return (
              <li key={l.id} className={sel?.id === l.id ? 'sel' : ''} onClick={() => setSelId(l.id)}>
                <b>{l.name}</b>
                <span className="badge">{l.language.toUpperCase()}</span>
                <span className={'badge ' + l.urgency}>{l.urgency}</span>
                {l.needsApproval && l.status === 'new' && <span className="badge approval">approval</span>}
                <span className={'sla ' + (l.status === 'replied' ? 'green' : slaClass(wait))}>
                  {l.status === 'replied' ? '✓' : fmtWait(wait)}
                </span>
                <p>{l.message}</p>
                <small>{l.channel} · {l.intent} · {l.status}</small>
              </li>
            );
          })}
          {visible.length === 0 && <li className="empty">No leads match this filter.</li>}
        </ul>

        {sel && (
          <section className="detail">
            <h2>{sel.name}</h2>
            <p>{sel.message}</p>
            <p className="meta">
              Language: {sel.language === 'fr' ? 'Français' : 'English'} · Intent: {sel.intent}
              {' '}· Urgency: {sel.urgency}
              {sel.needsApproval ? ' · needs owner approval (quote)' : ''}
              {' '}· Waiting {fmtWait(waitMinutes(sel, now))}
            </p>
            {sel.signals?.length > 0 && (
              <p className="signals" title="Why the classifier triaged it this way">
                {sel.signals.map(s => <span key={s} className="badge">{s}</span>)}
              </p>
            )}
            <label>Reply draft ({sel.language.toUpperCase()})
              <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={5}
                disabled={sel.status === 'replied'} />
            </label>
            <button onClick={send} disabled={sel.status === 'replied' || !draft.trim()}>
              {sel.status === 'replied' ? 'Sent ✓' : 'Approve & Send'}
            </button>

            <div className="sim">
              <h3>Simulate a new lead (webhook)</h3>
              <input value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && simulate()}
                placeholder="Bonjour, fuite urgente… / Hi, need a quote…" />
              <button onClick={simulate}>Inject webhook</button>
            </div>

            <div className="tpl">
              <h3>Bilingual templates</h3>
              <p className="meta">A template missing the lead's language is blocked, never sent in the wrong language.</p>
              {state.templates.map(t => (
                <div key={t.key} className="tplrow">
                  <input value={t.en || ''} placeholder="English text"
                    onChange={e => editTemplate(t.key, 'en', e.target.value)} />
                  <input value={t.fr || ''} placeholder="Texte français"
                    className={t.fr ? '' : 'missing-input'}
                    onChange={e => editTemplate(t.key, 'fr', e.target.value)} />
                  <button className="chip" onClick={() => insertTemplate(t)} disabled={!t[sel.language]}>
                    {t[sel.language] ? `Insert ${sel.language.toUpperCase()}` : `⚠ ${sel.language.toUpperCase()} missing`}
                  </button>
                </div>
              ))}
            </div>

            {state.activity.length > 0 && (
              <div className="activity">
                <h3>Activity</h3>
                {state.activity.map((a, i) => (
                  <p key={i}><small>{new Date(a.at).toLocaleTimeString()}</small> {a.text}</p>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer>
        <small>Demo with seeded leads, stored only in your browser. Built with an AI coding agent
          using the AWS Agent Toolkit Amplify skill, hosted on AWS Amplify (Basic free tier).</small>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
