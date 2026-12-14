// backend/src/routes/admin.js
// Super Admin only. Every route sits behind requireAuth + requireRole('SUPER_ADMIN').
//
//   GET    /api/admin/departments
//   GET    /api/admin/semesters
//   GET    /api/admin/students?q=&departmentId=&status=&limit=&offset=
//   GET    /api/admin/students/:id | /:id/activity | /:id/results
//   PUT    /api/admin/students/:id/results/:level, POST .../finalize     (adminResults.js)
//   POST   /api/admin/students/bulk, /results/bulk (+ GET ...-template)  (adminBulk.js)
//   POST   /api/admin/students                    (multipart: fields + optional photo, signature)
//   PATCH  /api/admin/students/:id                (multipart, same fields, all optional)
//   POST   /api/admin/students/:id/reset-password
//   GET    /api/admin/students/:id/photo | /signature
//   GET    /api/admin/notices
//   POST   /api/admin/notices
//   PATCH  /api/admin/notices/:id
//   DELETE /api/admin/notices/:id
//
// Students read notices through the existing GET /api/notices.
import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { UPLOAD_DIR, handleProfileImageUpload, removeFiles } from '../middleware/upload.js';
import {
  studentFields, passwordField, bool_, generatePassword, STUDENT_SELECT, shapeStudent,
  validateRefs, insertStudent, unlinkUpload,
} from '../services/adminStudents.js';
import bulkRouter from './adminBulk.js';
import resultsRouter from './adminResults.js';
import usersRouter from './adminUsers.js';
import requestsRouter from './adminRequests.js';

const router = Router();
router.use(requireAuth, requireRole('SUPER_ADMIN'));
// Static paths (/students/bulk-template) must be registered before /students/:id.
router.use(bulkRouter);
router.use(resultsRouter);
router.use(usersRouter);
router.use(requestsRouter);

const bad = (res, message, field = null) => res.status(400).json({ message, field });
const parseId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const firstIssue = (parsed) => {
  const i = parsed.error.issues[0];
  return { message: i.message, field: i.path[0] ?? null };
};

// ---------------------------------------------------------------------
// Lookups for the forms
// ---------------------------------------------------------------------
router.get('/departments', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, code, name FROM departments ORDER BY name');
    res.json(rows);
  } catch (e) { next(e); }
});

router.get('/semesters', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, level, name FROM semesters ORDER BY level');
    res.json(rows);
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------
const createSchema = z.strictObject({
  ...studentFields,
  isResidential: bool_.default(false),
  password: passwordField.optional().or(z.literal('').transform(() => undefined)),
});
// PATCH: every field optional, registration number can never change (it is the login id).
const { registrationNo: _drop, ...editable } = studentFields;
const updateSchema = z.strictObject({
  ...Object.fromEntries(Object.entries(editable).map(([k, v]) => [k, v.optional()])),
  isActive: bool_.optional(),
});

router.get('/students', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 100);
    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
    const where = [];
    const params = [];
    const q = String(req.query.q ?? '').trim();
    if (q) {
      where.push('(u.login_id LIKE ? OR u.name LIKE ? OR u.email LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const deptId = parseId(req.query.departmentId);
    if (deptId) { where.push('s.department_id = ?'); params.push(deptId); }
    const sess = String(req.query.session ?? '').trim();
    if (sess) { where.push('s.session_year = ?'); params.push(sess); }
    const sem = String(req.query.semester ?? '').trim();
    if (sem) { where.push('s.current_semester = ?'); params.push(sem); }
    if (req.query.images === 'missing') where.push('(s.photo_path IS NULL OR s.signature_path IS NULL)');
    if (req.query.status === 'active') where.push('u.is_active = 1');
    if (req.query.status === 'inactive') where.push('u.is_active = 0');
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u JOIN students s ON s.user_id = u.id ${clause}`, params);
    const [rows] = await pool.query(
      `${STUDENT_SELECT} ${clause} ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]);
    res.json({ total, students: rows.map(shapeStudent) });
  } catch (e) { next(e); }
});

router.get('/students/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Student not found' });
    const [rows] = await pool.query(`${STUDENT_SELECT} WHERE u.id = ?`, [id]);
    if (!rows[0]) return res.status(404).json({ message: 'Student not found' });
    res.json(shapeStudent(rows[0]));
  } catch (e) { next(e); }
});

router.post('/students', handleProfileImageUpload, async (req, res, next) => {
  const files = Object.values(req.files ?? {}).flat();
  const fail = async (status, message, field = null) => {
    await removeFiles(files);
    return res.status(status).json({ message, field });
  };
  try {
    const parsed = createSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return fail(400, i.message, i.field); }
    const v = parsed.data;
    const photo = req.files?.photo?.[0];
    const signature = req.files?.signature?.[0];
    // Students cannot upload these themselves and are blocked from applying without them.
    if (!photo) return fail(400, 'Photo is required', 'photo');
    if (!signature) return fail(400, 'Signature is required', 'signature');
    const refErr = await validateRefs(pool, v);
    if (refErr) return fail(400, refErr.message, refErr.field);

    const password = v.password || generatePassword();
    const hash = await bcrypt.hash(password, 10);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const userId = await insertStudent(conn, v, hash, photo, signature);
      await conn.commit();

      const [rows] = await pool.query(`${STUDENT_SELECT} WHERE u.id = ?`, [userId]);
      // The plain password is returned exactly once, here. It is never stored or logged.
      res.status(201).json({ student: shapeStudent(rows[0]), temporaryPassword: v.password ? null : password });
    } catch (err) {
      await conn.rollback();
      if (err.code === 'ER_DUP_ENTRY') return fail(409, 'A user with this registration number already exists', 'registrationNo');
      await removeFiles(files);
      throw err;
    } finally {
      conn.release();
    }
  } catch (e) { next(e); }
});

router.patch('/students/:id', handleProfileImageUpload, async (req, res, next) => {
  const files = Object.values(req.files ?? {}).flat();
  const fail = async (status, message, field = null) => {
    await removeFiles(files);
    return res.status(status).json({ message, field });
  };
  const oldFiles = [];
  try {
    const id = parseId(req.params.id);
    if (!id) return fail(404, 'Student not found');
    const parsed = updateSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return fail(400, i.message, i.field); }
    const v = parsed.data;
    const refErr = await validateRefs(pool, v);
    if (refErr) return fail(400, refErr.message, refErr.field);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [cur] = await conn.query(
        `SELECT u.id, s.photo_path, s.signature_path FROM users u
           JOIN students s ON s.user_id = u.id WHERE u.id = ? FOR UPDATE`, [id]);
      if (!cur[0]) { await conn.rollback(); return fail(404, 'Student not found'); }

      const userSet = {}, studentSet = {};
      if (v.name !== undefined) userSet.name = v.name;
      if (v.email !== undefined) userSet.email = v.email;
      if (v.isActive !== undefined) userSet.is_active = v.isActive ? 1 : 0;
      if (v.departmentId !== undefined) { userSet.department_id = v.departmentId; studentSet.department_id = v.departmentId; }
      const map = {
        fatherName: 'father_name', motherName: 'mother_name', sessionYear: 'session_year',
        currentSemester: 'current_semester', degree: 'degree', phone: 'phone',
        nationality: 'nationality', presentAddress: 'present_address', permanentAddress: 'permanent_address',
      };
      for (const [k, col] of Object.entries(map)) if (v[k] !== undefined) studentSet[col] = v[k];
      if (v.isResidential !== undefined) studentSet.is_residential = v.isResidential ? 1 : 0;

      const photo = req.files?.photo?.[0];
      const signature = req.files?.signature?.[0];
      if (photo) {
        if (cur[0].photo_path) oldFiles.push(cur[0].photo_path);
        studentSet.photo_path = photo.filename; studentSet.photo_mime = photo.mimetype;
      }
      if (signature) {
        if (cur[0].signature_path) oldFiles.push(cur[0].signature_path);
        studentSet.signature_path = signature.filename; studentSet.signature_mime = signature.mimetype;
      }

      if (!Object.keys(userSet).length && !Object.keys(studentSet).length) {
        await conn.rollback();
        return fail(400, 'Nothing to update');
      }
      const run = (table, key, set) => {
        const cols = Object.keys(set);
        if (!cols.length) return null;
        return conn.execute(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE ${key} = ?`, [...Object.values(set), id]);
      };
      await run('users', 'id', userSet);
      await run('students', 'user_id', studentSet);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      await removeFiles(files);
      throw err;
    } finally {
      conn.release();
    }

    // Only after commit: delete the replaced images.
    await Promise.all(oldFiles.map(unlinkUpload));
    const [rows] = await pool.query(`${STUDENT_SELECT} WHERE u.id = ?`, [id]);
    res.json(shapeStudent(rows[0]));
  } catch (e) { next(e); }
});

// What this student has submitted so far (read-only summary for the detail page).
router.get('/students/:id/activity', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Student not found' });
    const [apps] = await pool.query(
      `SELECT id, application_no, document_type, certificate_type, status, current_stage, submitted_at
         FROM applications WHERE student_id = ? ORDER BY submitted_at DESC, id DESC LIMIT 20`, [id]);
    const [clr] = await pool.query(
      `SELECT clearance_no, status, submitted_at FROM clearance_applications
        WHERE student_id = ? ORDER BY submitted_at DESC, id DESC LIMIT 1`, [id]);
    res.json({
      applications: apps.map((a) => ({
        id: a.id, applicationNo: a.application_no, documentType: a.document_type,
        certificateType: a.certificate_type, status: a.status, currentStage: a.current_stage, submittedAt: a.submitted_at,
      })),
      clearance: clr[0] ? { clearanceNo: clr[0].clearance_no, status: clr[0].status, submittedAt: clr[0].submitted_at } : null,
    });
  } catch (e) { next(e); }
});

router.post('/students/:id/reset-password', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Student not found' });
    const given = typeof req.body?.password === 'string' && req.body.password ? req.body.password : null;
    if (given && (given.length < 6 || given.length > 72)) return bad(res, 'Password must be 6-72 characters', 'password');
    const password = given ?? generatePassword();
    const [r] = await pool.execute(
      `UPDATE users SET password_hash = ? WHERE id = ? AND role = 'STUDENT'`,
      [await bcrypt.hash(password, 10), id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Student not found' });
    res.json({ temporaryPassword: given ? null : password });
  } catch (e) { next(e); }
});

for (const kind of ['photo', 'signature']) {
  router.get(`/students/:id/${kind}`, async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return res.status(404).json({ message: 'File not found' });
      const [rows] = await pool.execute(
        `SELECT ${kind}_path AS p, ${kind}_mime AS m FROM students WHERE user_id = ?`, [id]);
      if (!rows[0]?.p) return res.status(404).json({ message: 'File not found' });
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.type(rows[0].m);
      res.sendFile(path.join(UPLOAD_DIR, path.basename(rows[0].p)), (err) => {
        if (err && !res.headersSent) res.status(404).json({ message: 'File not found' });
      });
    } catch (e) { next(e); }
  });
}

// ---------------------------------------------------------------------
// Notices
// ---------------------------------------------------------------------
const noticeSchema = z.strictObject({
  title: z.string({ error: 'Title is required' }).trim().min(3, 'Title must be at least 3 characters').max(200, 'Title is too long'),
  message: z.string({ error: 'Message is required' }).trim().min(5, 'Message must be at least 5 characters').max(5000, 'Message is too long'),
});

const NOTICE_SELECT = `
  SELECT n.id, n.title, n.message, n.published_at, u.name AS created_by
    FROM notices n LEFT JOIN users u ON u.id = n.created_by_id`;
const shapeNotice = (n) => ({
  id: n.id, title: n.title, message: n.message, publishedAt: n.published_at, createdBy: n.created_by,
});

router.get('/notices', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(`${NOTICE_SELECT} ORDER BY n.published_at DESC, n.id DESC`);
    res.json(rows.map(shapeNotice));
  } catch (e) { next(e); }
});

router.post('/notices', async (req, res, next) => {
  try {
    const parsed = noticeSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return bad(res, i.message, i.field); }
    const [r] = await pool.execute(
      'INSERT INTO notices (title, message, created_by_id) VALUES (?, ?, ?)',
      [parsed.data.title, parsed.data.message, req.user.id]);
    const [rows] = await pool.query(`${NOTICE_SELECT} WHERE n.id = ?`, [r.insertId]);
    res.status(201).json(shapeNotice(rows[0]));
  } catch (e) { next(e); }
});

router.patch('/notices/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Notice not found' });
    const parsed = noticeSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return bad(res, i.message, i.field); }
    const [r] = await pool.execute('UPDATE notices SET title = ?, message = ? WHERE id = ?',
      [parsed.data.title, parsed.data.message, id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Notice not found' });
    const [rows] = await pool.query(`${NOTICE_SELECT} WHERE n.id = ?`, [id]);
    res.json(shapeNotice(rows[0]));
  } catch (e) { next(e); }
});

router.delete('/notices/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Notice not found' });
    const [r] = await pool.execute('DELETE FROM notices WHERE id = ?', [id]);
    if (!r.affectedRows) return res.status(404).json({ message: 'Notice not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
