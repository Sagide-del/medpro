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

export const completeCapsuleSession = asyncHandler(async (req, res) => {
  const report = await Capsules.scoreSession(req.params.sessionId, req.user.sub, req.body?.actionIds || []);
  if (!report) return res.status(404).json({ error: 'Simulation session not found.' });
  res.json({ report });
});

export const sessionReport = asyncHandler(async (req, res) => {
  const report = await Capsules.scoreSession(req.params.sessionId, req.user.sub, req.body?.actionIds || []);
  if (!report) return res.status(404).json({ error: 'Simulation session not found.' });
  res.json({ report });
});
