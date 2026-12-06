import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';
import { adminList, adminSave, adminVerifyPublish, completeCapsuleSession, downloadSessionReport, openSession, recordAction, sendPatientMessage, studentCatalog } from '../controllers/simulationCapsuleController.js';

const router = Router();
router.use(authenticate);
router.get('/catalog', requireRole('student'), studentCatalog);
router.post('/:id/sessions', requireRole('student'), openSession);
router.post('/sessions/:sessionId/messages', requireRole('student'), sendPatientMessage);
router.post('/sessions/:sessionId/actions', requireRole('student'), recordAction);
router.post('/sessions/:sessionId/complete', requireRole('student'), completeCapsuleSession);
router.get('/sessions/:sessionId/report.pdf', requireRole('student'), downloadSessionReport);
router.get('/admin/capsules', requireRole('super_admin'), adminList);
router.post('/admin/capsules', requireRole('super_admin'), adminSave);
router.post('/admin/capsules/:id/verify-publish', requireRole('super_admin'), adminVerifyPublish);
export default router;
