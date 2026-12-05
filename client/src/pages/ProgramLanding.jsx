import { Link, useLocation } from 'react-router-dom';
import Footer from '../components/shared/Footer';
import PageSeo from '../components/shared/PageSeo';
import { PROGRAMS } from '../config/programs';

const COPY = {
  nursing: {
    title: 'KMTC Diploma Nursing revision, organised by the care you deliver.',
    description: 'MedPro gives Diploma Nursing students a programme-specific workspace for nursing foundations, medical-surgical care, maternal and child health, mental health, community health and clinical skills.',
    highlights: ['Foundations and professional practice', 'Medical-surgical and clinical nursing', 'Maternal, newborn and child health', 'Community health, leadership and research'],
  },
  emt: {
    title: 'EMT revision that stays close to field decisions.',
    description: 'MedPro helps EMT learners practise assessment, airway care, trauma, medical emergencies, paediatrics, pharmacology and operations in one focused workspace.',
    highlights: ['Airway, breathing and patient assessment', 'Trauma and medical emergencies', 'Paediatrics, OB/GYN and pharmacology', 'Kenya EMS case review and progress tracking'],
  },
  paramedic: {
    title: 'Paramedic learning for advanced clinical reasoning.',
    description: 'MedPro supports Paramedic learners with programme-specific modules covering advanced airway care, pharmacology, assessment, cardiovascular care, trauma and operations.',
    highlights: ['Advanced assessment and clinical decisions', 'Pharmacology and medication administration', 'Cardiovascular, medical and trauma care', 'Special populations and operations'],
  },
};

export default function ProgramLanding() {
  const { pathname } = useLocation();
  const programme = pathname.split('/').filter(Boolean).at(-1)?.toLowerCase();
  const details = COPY[programme] || COPY.nursing;
  const program = PROGRAMS.find((item) => item.id.toLowerCase() === programme) || PROGRAMS[2];
  const path = `/${programme}`;
  return <div className="programme-page">
    <PageSeo title={`${program.publicLabel} Learning | MedPro Kenya`} description={details.description} path={path} />
    <header className="home-navbar"><Link to="/" className="public-brand" aria-label="MedPro home"><img className="home-brand-logo" src="/medpro-logo.png" alt="MedPro" /></Link><div className="nav-actions"><Link to="/login" className="home-nav-link">Sign in</Link><Link to="/register" className="btn-solid">Create account</Link></div></header>
    <main>
      <section className="programme-hero"><span>{program.publicLabel}</span><h1>{details.title}</h1><p>{details.description}</p><Link to="/register" className="btn-solid">Choose {program.label}</Link></section>
      <section className="programme-content"><div><span>Inside the pathway</span><h2>Study what belongs to your programme.</h2><p>Content is published into a separate programme library. Your Question Bank, resources and revision workspace remain aligned with the pathway you select.</p></div><ul>{details.highlights.map((item) => <li key={item}>{item}</li>)}</ul></section>
      <section className="programme-cta"><h2>Ready to begin?</h2><p>Create your MedPro student account and choose your learning pathway.</p><Link to="/register" className="btn-solid">Create an account</Link></section>
    </main>
    <Footer />
  </div>;
}
