import { Link } from 'react-router-dom';
import Footer from '../components/shared/Footer';
import PageSeo from '../components/shared/PageSeo';
import { PROGRAMS } from '../config/programs';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1634025130850-1d24389e25c7?auto=format&fit=crop&w=1600&q=85';

function ArrowIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function ScenarioIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}><rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M8 8h8M8 12h5M8 16h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>;
}
function ReferenceIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21V5.5ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5A2.5 2.5 0 0 1 20 21V5.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>;
}
function PulseIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}><path d="M3 12h4l2.2-5 4 10 2.3-5H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function ShieldIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}><path d="M12 3 19 6v5c0 4.3-2.9 7.7-7 10-4.1-2.3-7-5.7-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="m8.7 12 2.1 2.1 4.6-4.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const PROGRAM_META = {
  EMT: { eyebrow: 'Emergency medical technician', focus: 'First response, BLS, trauma, medical emergencies, and Kenya EMS cases.' },
  Paramedic: { eyebrow: 'Paramedicine', focus: 'Advanced assessment, ACLS, critical care decisions, operations, and complex cases.' },
  Nursing: { eyebrow: 'KMTC diploma nursing', focus: 'Clinical nursing decisions across adult, maternal, child, mental, and community health.' },
};

const EXPERIENCE_STEPS = [
  { icon: ScenarioIcon, number: '01', title: 'Choose your syllabus module', text: 'Open the programme and topic you are currently training for.' },
  { icon: PulseIcon, number: '02', title: 'Make clinical decisions', text: 'Work through evolving scenarios with meaningful choices and consequences.' },
  { icon: ReferenceIcon, number: '03', title: 'Review the evidence', text: 'Use cited reference material during play and in your debrief.' },
  { icon: ShieldIcon, number: '04', title: 'Build readiness', text: 'Track decision accuracy and protocol adherence by syllabus topic.' },
];

export default function Home() {
  return (
    <div className="simulation-home">
      <PageSeo title="MedPro | Syllabus-Mapped Clinical Simulations for Kenya" description="MedPro is a syllabus-mapped clinical simulation platform for Kenyan EMT, Paramedic and KMTC Diploma Nursing students. Practise decisions, review cited references and build clinical readiness." path="/" />
      <header className="simulation-nav">
        <Link to="/" className="simulation-brand" aria-label="MedPro home"><img src="/medpro-logo.png" alt="MedPro" /></Link>
        <nav aria-label="Public navigation"><a href="#how-it-works">How it works</a><a href="#programmes">Programmes</a></nav>
        <div className="simulation-nav-actions"><Link to="/login" className="simulation-sign-in">Sign in</Link><Link to="/register" className="simulation-nav-cta">Create account <ArrowIcon /></Link></div>
      </header>
      <main>
        <section className="simulation-hero">
          <img src={HERO_IMAGE} alt="Emergency responders beside an ambulance at night" fetchPriority="high" />
          <div className="simulation-hero-overlay" />
          <div className="simulation-hero-copy">
            <span className="simulation-kicker">Kenyan clinical simulation platform</span>
            <h1>Practise the decisions that matter <em>before the call.</em></h1>
            <p>MedPro turns your syllabus into interactive clinical scenarios for EMT, Paramedic, and KMTC Diploma Nursing training.</p>
            <div className="simulation-hero-actions"><Link to="/register" className="simulation-primary-cta">Explore simulations <ArrowIcon /></Link><a className="simulation-text-cta" href="#how-it-works">See how it works <ArrowIcon /></a></div>
            <p className="simulation-hero-note"><ShieldIcon /> Educational simulation with cited reference support. Not clinical direction.</p>
          </div>
          <aside className="simulation-hero-card" aria-label="Scenario experience preview"><span>Scenario player</span><strong>Road traffic incident</strong><p>Adult patient with altered consciousness</p><div><b>Decision 02 of 05</b><i><span /></i></div></aside>
        </section>
        <section className="simulation-proof" aria-label="MedPro value proposition">
          <p><b>Real context</b><span>Kenyan emergency scenarios</span></p><p><b>Syllabus mapped</b><span>Built around your programme</span></p><p><b>Source traceable</b><span>References behind every scenario</span></p><p><b>Progress that matters</b><span>Decision accuracy by topic</span></p>
        </section>
        <section className="simulation-intro" id="how-it-works"><div><span className="simulation-kicker dark">The MedPro approach</span><h2>Not more notes. <em>More clinical reasoning.</em></h2></div><p>Instead of simply consuming revision material, you work through a clinical situation, choose what to do next, and see how your decisions affect the patient, scene, and outcome.</p></section>
        <section className="simulation-journey" aria-label="How MedPro works">
          {EXPERIENCE_STEPS.map(({ icon: Icon, number, title, text }) => <article key={number}><div className="simulation-step-icon"><Icon /></div><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
        </section>
        <section className="simulation-programmes" id="programmes">
          <div className="simulation-section-heading"><span className="simulation-kicker dark">Three programmes. One simulation engine.</span><h2>Your pathway stays <em>your pathway.</em></h2><p>Every dashboard, module, scenario, reference, and progress signal is filtered to the programme you select.</p></div>
          <div className="simulation-programme-grid">
            {PROGRAMS.map((program, index) => { const meta = PROGRAM_META[program.id]; return <article key={program.id} className={`simulation-programme-card simulation-programme-${program.id.toLowerCase()}`}><span>0{index + 1}</span><p className="simulation-programme-eyebrow">{meta.eyebrow}</p><h3>{program.label}</h3><p>{meta.focus}</p><Link to={`/${program.id.toLowerCase()}`}>Explore pathway <ArrowIcon /></Link></article>; })}
          </div>
        </section>
        <section className="simulation-reference"><div className="simulation-reference-visual"><ReferenceIcon /><span>Reference drawer</span><p>Approved textbook and Kenyan protocol citations, available when learners need context.</p></div><div><span className="simulation-kicker dark">Support decisions with evidence</span><h2>Reference material is there when it matters.</h2><p>MedPro keeps approved sources behind the scenario. Learners can open a focused Reference Drawer during play and see the relevant citation again in their debrief.</p><ul><li>Approved source material, not invented clinical advice</li><li>References linked to the active decision point</li><li>Clear debriefs for reflection and instructor review</li></ul></div></section>
        <section className="simulation-final-cta"><span className="simulation-kicker">Start with the programme you are studying</span><h2>Build confidence through <em>clinical decisions.</em></h2><p>Create your learner account, select your pathway, and start with the simulations mapped to it.</p><Link to="/register" className="simulation-primary-cta">Create account <ArrowIcon /></Link></section>
      </main>
      <Footer />
    </div>
  );
}
