// Per-student results (single entry). Mounted by admin.js.
//   GET  /grades
//   GET  /students/:id/results
//   PUT  /students/:id/results/:level            { courses: [...], finalize? }   replaces the semester's course list
//   POST /students/:id/results/:level/finalize   { finalized: boolean }          finalize or reopen
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { GRADE_POINTS } from '../config/grades.js';
import { courseSchema, levelSchema, loadResults, saveSemester, setFinalized, ResultError } from '../services/results.js';

const router = Router();
const parseId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };

async function inTx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

const wrap = (fn) => async (req, res, next) => {
  try {
    const studentId = parseId(req.params.id);
    if (!studentId) return res.status(404).json({ message: 'Student not found' });
    const level = req.params.level === undefined ? undefined : levelSchema.safeParse(req.params.level);
    if (level && !level.success) return res.status(400).json({ message: 'Semester must be 1 to 8' });
    await fn(req, res, studentId, level?.data);
  } catch (e) {
    if (e instanceof ResultError) return res.status(e.httpStatus).json({ message: e.message });
    next(e);
  }
};

router.get('/grades', (_req, res) => res.json(Object.entries(GRADE_POINTS).map(([grade, point]) => ({ grade, point }))));

router.get('/students/:id/results', wrap(async (_req, res, studentId) => {
  const [[s]] = await pool.query('SELECT user_id FROM students WHERE user_id = ?', [studentId]);
  if (!s) return res.status(404).json({ message: 'Student not found' });
  res.json(await loadResults(pool, studentId));
}));

const saveBody = z.object({
  courses: z.array(courseSchema).max(30, 'At most 30 courses per semester'),
  finalize: z.boolean().optional(),
});

router.put('/students/:id/results/:level', wrap(async (req, res, studentId, level) => {
  const parsed = saveBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    const where = i.path[0] === 'courses' && typeof i.path[1] === 'number' ? `Course ${i.path[1] + 1}: ` : '';
    return res.status(400).json({ message: where + i.message, row: typeof i.path[1] === 'number' ? i.path[1] : null });
  }
  const { courses, finalize } = parsed.data;
  const codes = new Set();
  for (const c of courses) {
    if (codes.has(c.courseCode)) return res.status(400).json({ message: `Course code ${c.courseCode} appears twice` });
    codes.add(c.courseCode);
  }
  const out = await inTx((conn) => saveSemester(conn, { studentId, level, courses, mode: 'replace', finalize }));
  res.json({ ...out, results: await loadResults(pool, studentId) });
}));

router.post('/students/:id/results/:level/finalize', wrap(async (req, res, studentId, level) => {
  if (typeof req.body?.finalized !== 'boolean') return res.status(400).json({ message: 'finalized must be true or false' });
  await inTx((conn) => setFinalized(conn, { studentId, level, finalized: req.body.finalized }));
  res.json(await loadResults(pool, studentId));
}));

export default router;
