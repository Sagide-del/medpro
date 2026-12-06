import { query } from '../config/database.js';

const asArray = (value) => Array.isArray(value) ? value : [];

export function verifyCapsule(capsule) {
  const errors = [];
  const vignette = capsule.vignette || {};
  const facts = vignette.facts && typeof vignette.facts === 'object' ? vignette.facts : {};
  const actions = asArray(capsule.actions);
  const rubric = asArray(capsule.rubric);
  const sources = asArray(capsule.sources);
  const actionIds = new Set(actions.map((action) => action.id));
  const sourceIds = new Set(sources.map((source) => source.id));
  if (!vignette.setting || !vignette.chief_complaint) errors.push('Vignette needs a setting and chief complaint.');
  if (!Object.keys(facts).length) errors.push('Vignette needs declared patient facts.');
  if (!actions.length) errors.push('Capsule needs at least one scoped action.');
  rubric.forEach((item, index) => {
    if (!item.criterion || !Number(item.weight)) errors.push(`Rubric item ${index + 1} needs criterion and weight.`);
    asArray(item.action_ids).forEach((id) => { if (!actionIds.has(id)) errors.push(`Rubric item ${item.id || index + 1} references unknown action ${id}.`); });
    asArray(item.source_ids).forEach((id) => { if (!sourceIds.has(id)) errors.push(`Rubric item ${item.id || index + 1} has no approved source for ${id}.`); });
  });
  sources.forEach((source, index) => { if (!source.id || !source.citation) errors.push(`Source ${index + 1} needs an id and citation.`); });
  return { verified: errors.length === 0, errors, checked_at: new Date().toISOString(), rule_based: true };
}

export async function listStudentCapsules(program) {
  const { rows } = await query(
    `SELECT capsule_id, slug, title, program, module, version, vignette, actions, sources, verification
     FROM simulation_capsules WHERE status = 'published' AND program = $1 ORDER BY module, title`, [program]
  );
  return rows;
}

export async function listCapsules() {
  const { rows } = await query(`SELECT * FROM simulation_capsules ORDER BY updated_at DESC`);
  return rows;
}

export async function getCapsule(id) {
  const { rows } = await query(`SELECT * FROM simulation_capsules WHERE capsule_id::text = $1 OR slug = $1 LIMIT 1`, [String(id)]);
  return rows[0] || null;
}

export async function saveCapsule(input, userId) {
  const verification = verifyCapsule(input);
  const status = input.status === 'published' && verification.verified ? 'verified' : (input.status || 'draft');
  const { rows } = await query(
    `INSERT INTO simulation_capsules (slug,title,program,module,version,status,vignette,actions,rubric,sources,verification,created_by)
     VALUES ($1,$2,$3,$4,COALESCE($5,1),$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, program=EXCLUDED.program, module=EXCLUDED.module,
       version=simulation_capsules.version + 1, status='draft', vignette=EXCLUDED.vignette, actions=EXCLUDED.actions,
       rubric=EXCLUDED.rubric, sources=EXCLUDED.sources, verification=EXCLUDED.verification, updated_at=now()
     RETURNING *`,
    [input.slug, input.title, input.program, input.module, input.version, status, JSON.stringify(input.vignette || {}), JSON.stringify(asArray(input.actions)), JSON.stringify(asArray(input.rubric)), JSON.stringify(asArray(input.sources)), JSON.stringify(verification), userId]
  );
  return rows[0];
}

export async function verifyAndPublish(id, userId) {
  const capsule = await getCapsule(id);
  if (!capsule) return null;
  const verification = verifyCapsule(capsule);
  const status = verification.verified ? 'published' : 'draft';
  const { rows } = await query(
    `UPDATE simulation_capsules SET status=$2, verification=$3, verified_by=$4, verified_at=CASE WHEN $5 THEN now() ELSE NULL END,
     published_at=CASE WHEN $5 THEN now() ELSE NULL END, updated_at=now() WHERE capsule_id=$1 RETURNING *`,
    [capsule.capsule_id, status, JSON.stringify(verification), userId, verification.verified]
  );
  return rows[0];
}

export async function startSession(capsule, userId, program) {
  const defaultOpening = capsule.slug === 'emt-motorcyclist-trauma-v1'
    ? 'Help me... please. My leg... I cannot feel my foot. It hurts so much.'
    : capsule.vignette?.chief_complaint || 'I need help.';
  const opening = {
    role: 'patient',
    text: capsule.vignette?.patient_opening || defaultOpening,
    at: new Date().toISOString()
  };
  const { rows } = await query(
    `INSERT INTO simulation_capsule_sessions (capsule_id,student_id,program,transcript) VALUES ($1,$2,$3,$4) RETURNING *`,
    [capsule.capsule_id, userId, program, JSON.stringify([opening])]
  );
  return rows[0];
}

export async function patientReply(sessionId, userId, message) {
  const { rows } = await query(
    `SELECT cs.*, sc.vignette FROM simulation_capsule_sessions cs JOIN simulation_capsules sc ON sc.capsule_id=cs.capsule_id
     WHERE cs.session_id=$1 AND cs.student_id=$2`, [sessionId, userId]
  );
  const session = rows[0];
  if (!session) return null;
  const facts = session.vignette?.facts || {};
  const text = String(message || '').toLowerCase();
  const aliases = {
    airway: ['airway', 'talk', 'speaking', 'voice', 'throat'],
    breathing: ['breath', 'breathing', 'chest', 'short of breath', 'oxygen'],
    circulation: ['bleeding', 'blood', 'leg', 'dizzy', 'pulse'],
    neurology: ['head', 'neck', 'conscious', 'alert', 'feel', 'sensation'],
    scene_safety: ['scene', 'safety', 'traffic', 'ppe', 'danger']
  };
  const match = Object.entries(facts).find(([key]) => (aliases[key] || [key.replace('_', ' ')]).some((term) => text.includes(term))) || Object.entries(facts)[0];
  const reply = { role: 'patient', text: match ? String(match[1]) : 'I can only describe what I am feeling. Please continue your assessment.', at: new Date().toISOString(), grounded_fact: match?.[0] || null };
  const transcript = [...asArray(session.transcript), { role: 'student', text: String(message || '').slice(0, 1000), at: new Date().toISOString() }, reply];
  await query(`UPDATE simulation_capsule_sessions SET transcript=$2 WHERE session_id=$1`, [sessionId, JSON.stringify(transcript)]);
  return reply;
}

export async function recordSessionAction(sessionId, userId, actionId) {
  const { rows } = await query(`SELECT action_log FROM simulation_capsule_sessions WHERE session_id=$1 AND student_id=$2`, [sessionId, userId]);
  const session = rows[0];
  if (!session) return null;
  const actionLog = [...asArray(session.action_log), { action_id: String(actionId), at: new Date().toISOString() }];
  await query(`UPDATE simulation_capsule_sessions SET action_log=$2 WHERE session_id=$1`, [sessionId, JSON.stringify(actionLog)]);
  return actionLog.at(-1);
}

export async function scoreSession(sessionId, userId, actionIds) {
  const { rows } = await query(
    `SELECT cs.*, sc.title, sc.rubric, sc.sources FROM simulation_capsule_sessions cs JOIN simulation_capsules sc ON sc.capsule_id=cs.capsule_id
     WHERE cs.session_id=$1 AND cs.student_id=$2`, [sessionId, userId]
  );
  const session = rows[0];
  if (!session) return null;
  const actionLog = asArray(session.action_log).length ? asArray(session.action_log) : asArray(actionIds).map((actionId) => ({ action_id: actionId, at: new Date().toISOString() }));
  const selected = new Set(actionLog.map((entry) => entry.action_id));
  const rubric = asArray(session.rubric);
  const evidence = rubric.map((item) => {
    const met = asArray(item.action_ids).some((id) => selected.has(id));
    return { rubric_id: item.id, criterion: item.criterion, met, critical: !!item.critical, weight: Number(item.weight || 0), action_ids: item.action_ids, source_ids: item.source_ids };
  });
  const totalWeight = evidence.reduce((sum, item) => sum + item.weight, 0) || 1;
  const earned = evidence.filter((item) => item.met).reduce((sum, item) => sum + item.weight, 0);
  const criticalErrors = evidence.filter((item) => item.critical && !item.met).map((item) => item.criterion);
  const sceneSafetyAt = actionLog.findIndex((entry) => entry.action_id === 'scene-safety');
  const tourniquetAt = actionLog.findIndex((entry) => entry.action_id === 'tourniquet' || entry.action_id === 'direct-pressure');
  const airwayAt = actionLog.findIndex((entry) => entry.action_id === 'airway-check');
  if (sceneSafetyAt !== 0) criticalErrors.push('Scene safety was not the first recorded action.');
  if (tourniquetAt >= 0 && airwayAt >= 0 && tourniquetAt > airwayAt) criticalErrors.push('Catastrophic haemorrhage control was delayed until after airway assessment.');
  const pass = criticalErrors.length === 0 && earned / totalWeight >= 0.7;
  const report = { capsule_title: session.title, score: Math.round((earned / totalWeight) * 100), pass, critical_errors: [...new Set(criticalErrors)], evidence, action_timeline: actionLog, sources: asArray(session.sources), generated_at: new Date().toISOString() };
  await query(`UPDATE simulation_capsule_sessions SET action_log=$2, score_report=$3, completed_at=now() WHERE session_id=$1`, [sessionId, JSON.stringify(actionLog), JSON.stringify(report)]);
  return report;
}

export async function getSessionReport(sessionId, userId) {
  const { rows } = await query(
    `SELECT cs.score_report, cs.completed_at, sc.title, sc.program FROM simulation_capsule_sessions cs
     JOIN simulation_capsules sc ON sc.capsule_id=cs.capsule_id
     WHERE cs.session_id=$1 AND cs.student_id=$2`, [sessionId, userId]
  );
  return rows[0] || null;
}
