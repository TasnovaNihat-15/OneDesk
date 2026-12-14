// Staff accounts + ban/delete for any non-admin account. Mounted by admin.js (SUPER_ADMIN only).
//   GET    /staff?q=&role=&departmentId=&office=&status=&limit=&offset=
//   GET    /staff/:id
//   POST   /staff                          create (role fixed after creation)
//   PATCH  /staff/:id                      name, email, designation, department / clearance office
//   POST   /users/:id/ban                  { banned: boolean, force? }   students and staff
//   POST   /users/:id/reset-password       { password? }                 students and staff
//   DELETE /users/:id                      only when the account has no history (otherwise ban it)
import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { generatePassword, passwordField, unlinkUpload } from '../services/adminStudents.js';

const router = Router();

export const STAFF_ROLES = [
  'CLEARANCE_OFFICER', 'CLEARANCE_HEAD', 'DEPT_CLEARANCE_OFFICER', 'DEPT_HEAD', 'SCRUTINY_OFFICER',
  'DOC_GENERATION_OFFICER', 'DOC_VERIFICATION_OFFICER', 'SIGNING_OFFICER', 'COUNTER_OFFICER',
];
const CLEARANCE_ROLES = ['CLEARANCE_OFFICER', 'CLEARANCE_HEAD'];
const DEPT_ROLES = ['DEPT_CLEARANCE_OFFICER', 'DEPT_HEAD'];
const OFFICES = ['LIBRARY', 'PROVOST_HALL', 'STUDENT_WELFARE', 'TREASURER', 'MEDICAL', 'PROCTOR']; // never DEPARTMENT

const parseId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const firstIssue = (parsed) => { const i = parsed.error.issues[0]; return { message: i.message, field: i.path[0] ?? null }; };
const optText = (max) => z.string().trim().max(max, 'Value is too long').optional().transform((v) => v || null);

const STAFF_SELECT = `
  SELECT u.id, u.login_id, u.name, u.email, u.role, u.designation, u.department_id, u.clearance_office,
         u.is_active, u.created_at, d.code AS department_code, d.name AS department_name
    FROM users u LEFT JOIN departments d ON d.id = u.department_id
   WHERE u.role IN (${STAFF_ROLES.map((r) => `'${r}'`).join(',')})`;

const shapeStaff = (r) => ({
  id: r.id, loginId: r.login_id, name: r.name, email: r.email, role: r.role, designation: r.designation,
  departmentId: r.department_id, departmentCode: r.department_code, departmentName: r.department_name,
  clearanceOffice: r.clearance_office, isActive: Boolean(r.is_active), createdAt: r.created_at,
});

const baseFields = {
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(150),
  email: z.string().trim().toLowerCase().max(150).email('Enter a valid email address').optional().or(z.literal('').transform(() => undefined)),
  designation: optText(150),
  departmentId: z.coerce.number().int().positive().optional().or(z.literal('').transform(() => undefined)),
  clearanceOffice: z.enum(OFFICES, { error: 'Choose one of the six clearance offices' }).optional().or(z.literal('').transform(() => undefined)),
};

// A role needs exactly the scope it works under, and no other (matches the rules in schema.sql).
function scopeError(role, { departmentId, clearanceOffice }) {
  if (CLEARANCE_ROLES.includes(role)) {
    if (!clearanceOffice) return { message: 'Clearance office is required for this role', field: 'clearanceOffice' };
    if (departmentId) return { message: 'This role is not tied to a department', field: 'departmentId' };
  } else if (DEPT_ROLES.includes(role)) {
    if (!departmentId) return { message: 'Department is required for this role', field: 'departmentId' };
    if (clearanceOffice) return { message: 'This role is not tied to a clearance office', field: 'clearanceOffice' };
  } else if (departmentId || clearanceOffice) {
    return { message: 'This role has no department or office', field: departmentId ? 'departmentId' : 'clearanceOffice' };
  }
  return null;
}

async function departmentExists(db, id) {
  if (!id) return true;
  const [d] = await db.query('SELECT id FROM departments WHERE id = ?', [id]);
  return Boolean(d[0]);
}

router.get('/staff', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 100);
    const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
    const where = [], params = [];
    const q = String(req.query.q ?? '').trim();
    if (q) { where.push('(u.login_id LIKE ? OR u.name LIKE ? OR u.email LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (STAFF_ROLES.includes(req.query.role)) { where.push('u.role = ?'); params.push(req.query.role); }
    if (OFFICES.includes(req.query.office)) { where.push('u.clearance_office = ?'); params.push(req.query.office); }
    const dept = parseId(req.query.departmentId);
    if (dept) { where.push('u.department_id = ?'); params.push(dept); }
    if (req.query.status === 'active') where.push('u.is_active = 1');
    if (req.query.status === 'banned') where.push('u.is_active = 0');
    const clause = where.length ? ` AND ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM (${STAFF_SELECT}${clause}) t`, params);
    const [rows] = await pool.query(`${STAFF_SELECT}${clause} ORDER BY u.role, u.login_id LIMIT ? OFFSET ?`, [...params, limit, offset]);
    res.json({ total, staff: rows.map(shapeStaff) });
  } catch (e) { next(e); }
});

router.get('/staff/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Staff member not found' });
    const [rows] = await pool.query(`${STAFF_SELECT} AND u.id = ?`, [id]);
    if (!rows[0]) return res.status(404).json({ message: 'Staff member not found' });
    res.json(shapeStaff(rows[0]));
  } catch (e) { next(e); }
});

const createSchema = z.strictObject({
  ...baseFields,
  loginId: z.string({ error: 'Login ID is required' }).trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, 'Login ID: 3-30 letters, digits, - or _'),
  role: z.enum(STAFF_ROLES, { error: 'Choose a role' }),
  password: passwordField.optional().or(z.literal('').transform(() => undefined)),
});

router.post('/staff', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return res.status(400).json(i); }
    const v = parsed.data;
    const se = scopeError(v.role, v);
    if (se) return res.status(400).json(se);
    if (!(await departmentExists(pool, v.departmentId))) return res.status(400).json({ message: 'Unknown department', field: 'departmentId' });

    const password = v.password || generatePassword();
    try {
      const [r] = await pool.execute(
        `INSERT INTO users (login_id, name, email, password_hash, role, department_id, clearance_office, designation)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [v.loginId, v.name, v.email ?? null, await bcrypt.hash(password, 10), v.role,
          v.departmentId ?? null, v.clearanceOffice ?? null, v.designation]);
      const [rows] = await pool.query(`${STAFF_SELECT} AND u.id = ?`, [r.insertId]);
      res.status(201).json({ staff: shapeStaff(rows[0]), temporaryPassword: v.password ? null : password });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This login ID is already taken', field: 'loginId' });
      throw e;
    }
  } catch (e) { next(e); }
});

const { name, email, designation, departmentId, clearanceOffice } = baseFields;
const updateSchema = z.strictObject({
  name: name.optional(), email, designation: designation, departmentId, clearanceOffice,
}).partial();

router.patch('/staff/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ message: 'Staff member not found' });
    const parsed = updateSchema.safeParse(req.body ?? {});
    if (!parsed.success) { const i = firstIssue(parsed); return res.status(400).json(i); }
    const v = parsed.data;
    const [cur] = await pool.query(`${STAFF_SELECT} AND u.id = ?`, [id]);
    if (!cur[0]) return res.status(404).json({ message: 'Staff member not found' });

    // The role never changes. Scope is validated against the existing role.
    const next_ = {
      departmentId: 'departmentId' in req.body ? v.departmentId : cur[0].department_id,
      clearanceOffice: 'clearanceOffice' in req.body ? v.clearanceOffice : cur[0].clearance_office,
    };
    const se = scopeError(cur[0].role, next_);
    if (se) return res.status(400).json(se);
    if (!(await departmentExists(pool, next_.departmentId))) return res.status(400).json({ message: 'Unknown department', field: 'departmentId' });

    const set = {};
    if (v.name !== undefined) set.name = v.name;
    if ('email' in req.body) set.email = v.email ?? null;
    if ('designation' in req.body) set.designation = v.designation;
    if (DEPT_ROLES.includes(cur[0].role)) set.department_id = next_.departmentId ?? null;
    if (CLEARANCE_ROLES.includes(cur[0].role)) set.clearance_office = next_.clearanceOffice ?? null;
    const cols = Object.keys(set);
    if (!cols.length) return res.status(400).json({ message: 'Nothing to update' });
    await pool.execute(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, [...Object.values(set), id]);
    const [rows] = await pool.query(`${STAFF_SELECT} AND u.id = ?`, [id]);
    res.json(shapeStaff(rows[0]));
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------------
// Ban, reset password, delete: students and staff. Super admins are never touched here.
// ---------------------------------------------------------------------
async function loadTarget(req, res, db = pool, lock = false) {
  const id = parseId(req.params.id);
  if (!id) { res.status(404).json({ message: 'Account not found' }); return null; }
  const [rows] = await db.query(
    `SELECT id, role, is_active, department_id, clearance_office FROM users WHERE id = ?${lock ? ' FOR UPDATE' : ''}`, [id]);
  const u = rows[0];
  if (!u) { res.status(404).json({ message: 'Account not found' }); return null; }
  if (u.role === 'SUPER_ADMIN') { res.status(403).json({ message: 'Super admin accounts cannot be changed here' }); return null; }
  if (u.id === req.user.id) { res.status(403).json({ message: 'You cannot do this to your own account' }); return null; }
  return u;
}

router.post('/users/:id/ban', async (req, res, next) => {
  try {
    if (typeof req.body?.banned !== 'boolean') return res.status(400).json({ message: 'banned must be true or false' });
    const u = await loadTarget(req, res);
    if (!u) return;

    // Warn before removing the last active person who can act on a queue.
    if (req.body.banned && u.is_active && u.role !== 'STUDENT' && req.body.force !== true) {
      const [[{ n }]] = await pool.query(
        `SELECT COUNT(*) AS n FROM users WHERE role = ? AND is_active = 1 AND id <> ?
           AND (clearance_office <=> ?) AND (department_id <=> ?)`,
        [u.role, u.id, u.clearance_office, DEPT_ROLES.includes(u.role) ? u.department_id : null]);
      if (!Number(n)) {
        return res.status(409).json({
          code: 'LAST_ACTIVE',
          message: 'This is the only active account for this role and scope. Applications waiting at its stage will stall until someone else is added.',
        });
      }
    }
    await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [req.body.banned ? 0 : 1, u.id]);
    res.json({ id: u.id, isActive: !req.body.banned });
  } catch (e) { next(e); }
});

router.post('/users/:id/reset-password', async (req, res, next) => {
  try {
    const u = await loadTarget(req, res);
    if (!u) return;
    const given = typeof req.body?.password === 'string' && req.body.password ? req.body.password : null;
    if (given && !passwordField.safeParse(given).success) return res.status(400).json({ message: 'Password must be 6-72 characters', field: 'password' });
    const password = given ?? generatePassword();
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 10), u.id]);
    res.json({ temporaryPassword: given ? null : password });
  } catch (e) { next(e); }
});

// Foreign keys are RESTRICT everywhere (the audit trail must not disappear), so an account that has
// applications, clearance records, log entries or notices cannot be deleted. Ban it instead.
router.delete('/users/:id', async (req, res, next) => {
  const conn = await pool.getConnection();
  let files = [];
  try {
    await conn.beginTransaction();
    const u = await loadTarget(req, res, conn, true);
    if (!u) { await conn.rollback(); return; }

    if (u.role === 'STUDENT') {
      const [[img]] = await conn.query('SELECT photo_path, signature_path FROM students WHERE user_id = ?', [u.id]);
      files = [img?.photo_path, img?.signature_path];
      // Result rows belong to the student record; the FK on applications/clearance blocks the next delete if any exist.
      await conn.execute('DELETE r FROM results r JOIN student_semesters ss ON ss.id = r.student_semester_id WHERE ss.student_id = ?', [u.id]);
      await conn.execute('DELETE FROM student_semesters WHERE student_id = ?', [u.id]);
      await conn.execute('DELETE FROM students WHERE user_id = ?', [u.id]);
    }
    await conn.execute('DELETE FROM users WHERE id = ?', [u.id]);
    await conn.commit();
    await Promise.all(files.map(unlinkUpload));
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback().catch(() => { });
    if (e.errno === 1451 || e.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ code: 'HAS_HISTORY', message: 'This account has records (applications, clearance or activity) that must be kept. Ban it instead of deleting it.' });
    }
    next(e);
  } finally { conn.release(); }
});

export default router;
