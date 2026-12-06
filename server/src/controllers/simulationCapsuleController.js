import { asyncHandler } from '../utils/helpers.js';
import * as Capsules from '../services/simulationCapsuleService.js';

export const studentCatalog = asyncHandler(async (req, res) => {
  res.json({ capsules: await Capsules.listStudentCapsules(req.user.program) });
});

export const adminList = asyncHandler(async (_req, res) => {
  res.json({ capsules: await Capsules.listCapsules() });
});

export const adminSave = asyncHandler(async (req, res) => {
  const required = ['slug', 'title', 'program', 'module'];
  const missing = required.filter((key) => !req.body?.[key]);
  if (missing.length) return res.status(400).json({ error: `Missing capsule fields: ${missing.join(', ')}` });
  res.status(201).json({ capsule: await Capsules.saveCapsule(req.body, req.user.sub) });
});

export const adminVerifyPublish = asyncHandler(async (req, res) => {
  const capsule = await Capsules.verifyAndPublish(req.params.id, req.user.sub);
  if (!capsule) return res.status(404).json({ error: 'Capsule not found.' });
  if (capsule.status !== 'published') return res.status(422).json({ capsule, error: 'Capsule verification failed. Resolve the recorded findings before publishing.' });
  res.json({ capsule });
});

export const openSession = asyncHandler(async (req, res) => {
  const capsule = await Capsules.getCapsule(req.params.id);
  if (!capsule || capsule.status !== 'published' || capsule.program !== req.user.program) return res.status(404).json({ error: 'Published capsule not found for your programme.' });
  res.status(201).json({ session: await Capsules.startSession(capsule, req.user.sub, req.user.program), capsule });
});

export const sendPatientMessage = asyncHandler(async (req, res) => {
  const reply = await Capsules.patientReply(req.params.sessionId, req.user.sub, req.body?.message);
  if (!reply) return res.status(404).json({ error: 'Simulation session not found.' });
  res.json({ reply });
});

export const recordAction = asyncHandler(async (req, res) => {
  const action = await Capsules.recordSessionAction(req.params.sessionId, req.user.sub, req.body?.actionId);
  if (!action) return res.status(404).json({ error: 'Simulation session not found.' });
  res.status(201).json({ action });
});

export const completeCapsuleSession = asyncHandler(async (req, res) => {
  const report = await Capsules.scoreSession(req.params.sessionId, req.user.sub, req.body?.actionIds || []);
  if (!report) return res.status(404).json({ error: 'Simulation session not found.' });
  res.json({ report });
});

function pdfEscape(value) { return String(value || '').replace(/[()\\]/g, '\\$&').replace(/[\r\n]+/g, ' '); }
function reportPdf(report, studentName) {
  const lines = [
    'MedPro Clinical Simulation Report',
    `Student: ${studentName}`, `Scenario: ${report.capsule_title}`, `Score: ${report.score}%`,
    `Critical errors: ${report.critical_errors?.length ? report.critical_errors.join('; ') : 'None recorded'}`,
    'Evidence trail:', ...(report.evidence || []).map((item) => `${item.met ? 'Met' : 'Missed'} - ${item.criterion}`),
    'Approved sources:', ...(report.sources || []).map((source) => source.citation),
  ].slice(0, 24);
  const content = ['BT', '/F1 12 Tf', '50 760 Td', ...lines.flatMap((line, index) => [index ? '0 -22 Td' : '', `(${pdfEscape(line)}) Tj`]).filter(Boolean), 'ET'].join('\n');
  const objects = [`<< /Type /Catalog /Pages 2 0 R >>`, `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`, `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf); pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

export const downloadSessionReport = asyncHandler(async (req, res) => {
  const session = await Capsules.getSessionReport(req.params.sessionId, req.user.sub);
  if (!session?.score_report) return res.status(404).json({ error: 'Completed simulation report not found.' });
  res.type('application/pdf').attachment('medpro-simulation-report.pdf').send(reportPdf(session.score_report, req.user.name || 'Student'));
});

export const sessionReport = asyncHandler(async (req, res) => {
  const report = await Capsules.scoreSession(req.params.sessionId, req.user.sub, req.body?.actionIds || []);
  if (!report) return res.status(404).json({ error: 'Simulation session not found.' });
  res.json({ report });
});
