export const PROGRAMS = [
  { id: 'EMT', label: 'EMT', publicLabel: 'Emergency Medical Technician', shortDescription: 'Pre-hospital assessment, response, and patient care.' },
  { id: 'Paramedic', label: 'Paramedic', publicLabel: 'Paramedicine', shortDescription: 'Advanced emergency assessment, interventions, and operations.' },
  { id: 'Nursing', label: 'Diploma Nursing', publicLabel: 'KMTC Diploma Nursing', shortDescription: 'Foundational nursing science, clinical care, and professional practice.' },
];

export const PROGRAM_IDS = PROGRAMS.map((program) => program.id);

export function normalizeProgram(program) {
  const value = String(program || '').trim().toLowerCase();
  if (value.includes('paramedic')) return 'Paramedic';
  if (value.includes('nurs')) return 'Nursing';
  return 'EMT';
}

export function programLabel(program) {
  return PROGRAMS.find((item) => item.id === normalizeProgram(program))?.label || 'EMT';
}
