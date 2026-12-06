import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import SubscriptionPrompt from './SubscriptionPrompt';

const DOMAINS = [
  ['X', 'Catastrophic haemorrhage'], ['A', 'Airway'], ['B', 'Breathing'],
  ['C', 'Circulation'], ['D', 'Disability'], ['E', 'Exposure & environment'],
];

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function CaseLibrary({ capsules, loading, error, onSelect }) {
  return (
    <section className="assessment-library">
      <header className="assessment-library__hero">
        <div>
          <span className="assessment-eyebrow">MedPro assessment centre</span>
          <h1>Clinical judgment, assessed.</h1>
          <p>Complete verified, evidence-trailed EMT simulations. Your final clinical audit is available only after submission.</p>
        </div>
        <div className="assessment-library__standard"><strong>Exam standard</strong><span>Locked assessment mode · Evidence-based scoring</span></div>
      </header>
      {loading && <div className="assessment-empty">Loading verified assessment capsules...</div>}
      {error && <div className="assessment-empty assessment-empty--error">{error}</div>}
      {!loading && !error && !capsules.length && <div className="assessment-empty"><h2>No assessment available</h2><p>Your approved EMT assessment capsule will appear here after clinical verification.</p></div>}
      <div className="assessment-case-grid">
        {capsules.map((capsule) => <article className="assessment-case" key={capsule.capsule_id}>
          <div className="assessment-case__visual" aria-hidden="true"><span>+</span><small>Clinical case</small></div>
          <div className="assessment-case__body">
            <div className="assessment-case__top"><span>Verified capsule · v{capsule.version}</span><b>{capsule.program}</b></div>
            <h2>{capsule.title}</h2>
            <p>{capsule.vignette?.setting || capsule.vignette?.chief_complaint}</p>
            <div className="assessment-tags"><span>xABCDE</span><span>Hemorrhage control</span><span>Trauma assessment</span></div>
            <div className="assessment-case__meta"><span>15 min assessment</span><span>{capsule.sources?.length || 0} cited sources</span></div>
            <button className="primary" onClick={() => onSelect(capsule)}>Review clinical brief <span aria-hidden="true">→</span></button>
          </div>
        </article>)}
      </div>
    </section>
  );
}

function Brief({ capsule, onBegin, onBack }) {
  const objectives = (capsule.rubric || []).map((item) => item.criterion).slice(0, 4);
  return (
    <section className="assessment-brief">
      <span className="assessment-eyebrow">Clinical pre-brief</span>
      <h1>{capsule.title}</h1>
      <p className="assessment-brief__lead">{capsule.vignette?.setting}</p>
      <div className="assessment-brief__grid">
        <article><span>01</span><h2>Scenario overview</h2><p>{capsule.vignette?.chief_complaint}</p></article>
        <article><span>02</span><h2>Assessment objectives</h2><ul>{objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></article>
        <article><span>03</span><h2>Role and scope</h2><p>You are assessed as an <strong>{capsule.program}</strong>. Only actions in your approved clinical scope are available.</p></article>
      </div>
      <aside className="assessment-brief__notice"><strong>Assessment conditions</strong><p>You have 15 minutes. Feedback is withheld until final submission. All patient responses and actions are recorded for the clinical audit.</p></aside>
      <div className="assessment-brief__actions"><button className="ghost" onClick={onBack}>Back to cases</button><button className="primary" onClick={onBegin}>Enter scene <span aria-hidden="true">→</span></button></div>
    </section>
  );
}

function ExamPlayer({ capsule, session, onExit, onSubmit }) {
  const [messages, setMessages] = useState(session.transcript || []);
  const [chosen, setChosen] = useState([]);
  const [activeDomain, setActiveDomain] = useState('X');
  const [seconds, setSeconds] = useState(900);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const facts = capsule.vignette?.facts || {};
  const groups = DOMAINS.map(([key, label]) => ({ key, label, actions: (capsule.actions || []).filter((action) => (action.domain || 'E') === key) })).filter((group) => group.actions.length);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = window.setInterval(() => setSeconds((current) => current - 1), 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  useEffect(() => { if (seconds === 0 && !busy) submit(); }, [seconds]);

  async function ask(event) {
    event.preventDefault();
    if (busy || !question.trim()) return;
    setBusy(true);
    const prompt = question.trim();
    setQuestion('');
    setMessages((current) => [...current, { role: 'student', text: prompt }]);
    try {
      const data = await api(`/simulation-capsules/sessions/${session.session_id}/messages`, { method: 'POST', body: { message: prompt } });
      setMessages((current) => [...current, data.reply]);
    } finally { setBusy(false); }
  }

  function choose(action) {
    if (chosen.includes(action.id)) return;
    setChosen((current) => [...current, action.id]);
    api(`/simulation-capsules/sessions/${session.session_id}/actions`, { method: 'POST', body: { actionId: action.id } }).catch(() => {});
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const data = await api(`/simulation-capsules/sessions/${session.session_id}/complete`, { method: 'POST', body: { actionIds: chosen } });
      onSubmit(data.report);
    } finally { setBusy(false); }
  }

  return (
    <section className="exam-player">
      <header className="exam-player__header"><div><span>EMT clinical assessment</span><h1>{capsule.title}</h1></div><div className={`exam-player__timer${seconds < 120 ? ' urgent' : ''}`}><small>Time remaining</small><strong>{formatTime(seconds)}</strong></div><button className="exam-handover" disabled={busy} onClick={submit}>End scenario &amp; handover</button></header>
      <div className="exam-player__monitor"><div className="monitor-patient"><span>Patient</span><strong>26y male · Trauma</strong></div><div className="monitor-critical"><span>HR</span><strong>128</strong><small>bpm</small></div><div className="monitor-warning"><span>BP</span><strong>90/60</strong><small>mmHg</small></div><div className="monitor-ok"><span>SpO2</span><strong>94</strong><small>%</small></div><div className="monitor-wave"><span>ECG</span><i /></div></div>
      <div className="exam-player__workspace">
        <main className="exam-patient-window"><div className="patient-scene"><img src="/images/motorcyclist-trauma.jpg" alt="Distressed patient after a motorcycle collision" /><span>Scene image · motorcyclist collision</span></div><div className="exam-panel-title"><span>Patient window</span><strong>{capsule.vignette?.setting}</strong></div><div className="exam-transcript">{messages.map((item, index) => <article className={`exam-message exam-message--${item.role === 'student' ? 'student' : 'patient'}`} key={index}><span>{item.role === 'student' ? 'You' : 'Patient'}</span><p>{item.text}</p></article>)}</div><form className="clinical-question" onSubmit={ask}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Type your clinical question to the patient..." /><button disabled={busy}>Ask patient</button></form></main>
        <aside className="exam-action-panel"><div className="exam-panel-title"><span>Clinical interventions</span><strong>XABCDE</strong></div>{groups.map((group) => <section className="exam-action-group" key={group.key}><button className="exam-action-group__title" onClick={() => setActiveDomain(activeDomain === group.key ? '' : group.key)}><span>{group.key}</span><strong>{group.label}</strong><b>{activeDomain === group.key ? '−' : '+'}</b></button>{activeDomain === group.key && <div>{group.actions.map((action) => <button className={`exam-action${chosen.includes(action.id) ? ' selected' : ''}`} disabled={chosen.includes(action.id)} key={action.id} onClick={() => choose(action)}>{chosen.includes(action.id) ? 'Recorded' : action.label.replace('Apply a tourniquet', 'Apply CAT Tourniquet (Left Leg)')}</button>)}</div>}</section>)}</aside>
      </div>
      <footer className="exam-player__footer"><span>Exam mode</span><p>Actions and patient prompts are recorded. Feedback is released after submission.</p><button className="ghost" onClick={onExit}>Exit without submitting</button></footer>
    </section>
  );
}

function AuditReport({ report, onReturn }) {
  return <section className="audit-report"><span>Clinical assessment audit</span><h1>{report.capsule_title}</h1><div className={`audit-report__result ${report.pass ? 'pass' : 'fail'}`}><strong>{report.score}%</strong><span>{report.pass ? 'Pass' : 'Fail'}</span></div><section className="audit-report__critical"><h2>Critical findings</h2>{report.critical_errors?.length ? report.critical_errors.map((item) => <p key={item}>{item}</p>) : <p>No critical failure recorded.</p>}</section><section><h2>Evidence trail</h2>{report.action_timeline?.map((entry, index) => <div className="audit-event" key={`${entry.action_id}-${index}`}><span>{index + 1}</span><p>{entry.action_id.replaceAll('-', ' ')}</p><time>{new Date(entry.at).toLocaleTimeString()}</time></div>)}</section><button className="primary" onClick={onReturn}>Return to assessment centre</button></section>;
}

export default function Simulations() {
  const [capsules, setCapsules] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [capsule, setCapsule] = useState(null); const [session, setSession] = useState(null); const [report, setReport] = useState(null); const [subscription, setSubscription] = useState(null);
  function load() { setLoading(true); api('/simulation-capsules/catalog').then((data) => setCapsules(data.capsules || [])).catch((err) => { if (err.code === 'SUBSCRIPTION_REQUIRED') setSubscription(err.subscription); else setError(err.message || 'Unable to load assessments.'); }).finally(() => setLoading(false)); }
  useEffect(load, []);
  async function begin() { setLoading(true); try { const data = await api(`/simulation-capsules/${capsule.capsule_id}/sessions`, { method: 'POST' }); setCapsule(data.capsule); setSession(data.session); } catch (err) { setSession(null); setCapsule(null); setError(err.message || 'No published assessment is available for your enrolled programme.'); } finally { setLoading(false); } }
  const reset = () => { setReport(null); setSession(null); setCapsule(null); load(); };
  if (subscription) return <SubscriptionPrompt subscription={subscription} title="Clinical assessment access required" />;
  if (report) return <AuditReport report={report} onReturn={reset} />;
  if (capsule && session) return <ExamPlayer capsule={capsule} session={session} onExit={reset} onSubmit={setReport} />;
  if (capsule) return <Brief capsule={capsule} onBegin={begin} onBack={() => setCapsule(null)} />;
  return <CaseLibrary capsules={capsules} loading={loading} error={error} onSelect={setCapsule} />;
}
