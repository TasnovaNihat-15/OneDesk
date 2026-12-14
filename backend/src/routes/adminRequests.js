// Super Admin: every application in one place, plus the override actions. Mounted by admin.js.
//   GET  /requests?type=&status=&stage=&q=&limit=&offset=   documents AND clearance, newest first
//   GET  /requests/summary                                  counts for the dashboard
//   POST /requests/application/:id/override                 { type, remark }
//   POST /requests/clearance/:id/override                   { type: APPROVE | REJECT, remark }
// Details come from the existing GET /api/applications/:id and GET /api/clearance/:id (both allow SUPER_ADMIN).
import { Router } from 'express';
import { pool } from '../config/db.js';
import { STAGE_RULES } from '../config/stageRules.js';
import { transition, WorkflowError } from '../services/workflow.js';
import { overrideClearance, ClearanceError } from '../services/clearance.js';

const router = Router();
const parseId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };

const TYPES = ['TRANSCRIPT', 'CERTIFICATE', 'GRADE_SHEET', 'CLEARANCE'];
const STATUSES = ['IN_PROGRESS', 'EDIT_REQUESTED', 'READY_FOR_COLLECTION', 'COLLECTED', 'REJECTED', 'CLEARED'];
const STAGES = Object.keys(STAGE_RULES);

// One row per application, from both tables. Clearance has no document stage; its progress is derived.
const UNION = `
  SELECT 'application' AS kind, a.id, a.application_no AS number, a.document_type AS documentType,
         CAST(a.status AS CHAR) AS status, CAST(a.current_stage AS CHAR) AS stage, a.submitted_at AS submittedAt,
         a.certificate_type AS certificateType, a.service_tier AS serviceTier,
         NULL AS phase1Cleared, NULL AS hasDeptTask,
         u.name AS studentName, u.login_id AS registrationNo, d.code AS departmentCode
    FROM applications a
    JOIN students s ON s.user_id = a.student_id
    JOIN users u ON u.id = a.student_id
    JOIN departments d ON d.id = s.department_id
  UNION ALL
  SELECT 'clearance', ca.id, ca.clearance_no, 'CLEARANCE',
         CAST(ca.status AS CHAR), NULL, ca.submitted_at,
         NULL, NULL,
         (SELECT COUNT(*) FROM clearance_tasks t WHERE t.clearance_application_id = ca.id AND t.office <> 'DEPARTMENT' AND t.status = 'CLEARED'),
         (SELECT COUNT(*) FROM clearance_tasks t WHERE t.clearance_application_id = ca.id AND t.office = 'DEPARTMENT'),
         u.name, u.login_id, d.code
    FROM clearance_applications ca
    JOIN students s ON s.user_id = ca.student_id
    JOIN users u ON u.id = ca.student_id
    JOIN departments d ON d.id = s.department_id`;

// What the override panel may offer. Mirrors the checks in workflow.transition / overrideClearance,
// which are the real enforcement; this only decides which buttons to draw.
function overrideActionsFor(kind, status, stage) {
  if (kind === 'clearance') return ['IN_PROGRESS', 'EDIT_REQUESTED'].includes(status) ? ['APPROVE', 'REJECT'] : [];
  const rule = STAGE_RULES[stage];
  if (!rule || ['REJECTED', 'COLLECTED'].includes(status)) return [];
  if (status === 'EDIT_REQUESTED') return ['REJECT'];
  if (status !== rule.requiredStatus) return [];
  return [...new Set([...rule.actions, 'REJECT'])];
}

const shape = (r) => ({
  overrideActions: overrideActionsFor(r.kind, r.status, r.stage),
  kind: r.kind,
  id: r.id,
  number: r.number,
  documentType: r.documentType,
  certificateType: r.certificateType,
  serviceTier: r.serviceTier,
  status: r.status,
  currentStage: r.stage,
  clearanceProgress: r.kind === 'clearance' ? { cleared: Number(r.phase1Cleared), total: 6, departmentReview: Number(r.hasDeptTask) > 0 } : null,
  submittedAt: r.submittedAt,
  studentName: r.studentName,
  registrationNo: r.registrationNo,
  departmentCode: r.departmentCode,
});

router.get('/requests', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
    const where = [], params = [];
    if (TYPES.includes(req.query.type)) { where.push('documentType = ?'); params.push(req.query.type); }
    if (STATUSES.includes(req.query.status)) { where.push('status = ?'); params.push(req.query.status); }
    if (STAGES.includes(req.query.stage)) { where.push('stage = ?'); params.push(req.query.stage); }
    const q = String(req.query.q ?? '').trim();
    if (q) {
      where.push('(number LIKE ? OR studentName LIKE ? OR registrationNo LIKE ? OR departmentCode LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM (${UNION}) t ${clause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM (${UNION}) t ${clause} ORDER BY submittedAt DESC, id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ total, requests: rows.map(shape) });
  } catch (e) { next(e); }
});

router.get('/requests/summary', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT documentType, status, COUNT(*) AS n FROM (${UNION}) t GROUP BY documentType, status`);
    const out = Object.fromEntries(TYPES.map((t) => [t, { total: 0, active: 0, completed: 0, rejected: 0 }]));
    for (const r of rows) {
      const o = out[r.documentType];
      const n = Number(r.n);
      o.total += n;
      if (r.status === 'REJECTED') o.rejected += n;
      else if (r.status === 'COLLECTED' || r.status === 'CLEARED') o.completed += n;
      else o.active += n; // IN_PROGRESS, EDIT_REQUESTED, READY_FOR_COLLECTION
    }
    res.json(out);
  } catch (e) { next(e); }
});

router.get('/requests/application/:id/actions', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const [rows] = id ? await pool.query('SELECT status, current_stage FROM applications WHERE id = ?', [id]) : [[]];
    if (!rows[0]) return res.status(404).json({ message: 'Application not found' });
    const rule = STAGE_RULES[rows[0].current_stage];
    // approveTo / sendBackTo let the screen say where the application will go, from the same stageRules the engine uses.
    res.json({
      actions: overrideActionsFor('application', rows[0].status, rows[0].current_stage),
      approveTo: rule?.approveTo ?? null,
      sendBackTo: rule?.sendBackTo ?? null,
    });
  } catch (e) { next(e); }
});

router.get('/requests/clearance/:id/actions', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const [rows] = id ? await pool.query('SELECT status FROM clearance_applications WHERE id = ?', [id]) : [[]];
    if (!rows[0]) return res.status(404).json({ message: 'Clearance application not found' });
    res.json({ actions: overrideActionsFor('clearance', rows[0].status, null) });
  } catch (e) { next(e); }
});

const run = (fn) => async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Application not found' });
    res.json(await fn(id, req));
  } catch (e) {
    if (e instanceof WorkflowError || e instanceof ClearanceError) return res.status(e.httpStatus).json({ message: e.message });
    next(e);
  }
};

router.post('/requests/application/:id/override', run((id, req) =>
  transition(id, req.user, { type: req.body?.type, remark: req.body?.remark }, { asAdmin: true })));

router.post('/requests/clearance/:id/override', run((id, req) =>
  overrideClearance(id, req.user, { type: req.body?.type, remark: req.body?.remark })));

export default router;
