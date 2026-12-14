// backend/src/routes/profile.js
// GET   /api/profile  -> the logged-in user's own profile (students and staff).
// PATCH /api/profile  -> a student updates their own email and/or phone (nothing else).
// The user always comes from the session (req.user), never from the request body.
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import path from 'node:path';
import { UPLOAD_DIR } from '../middleware/upload.js';

const router = Router();

// password_hash is never selected, so it can never leak.
// Same key names as GET /api/auth/me (id = users.id, loginId = registration number
// or staff login id), plus the extra fields the application forms need.
async function loadProfile(db, userId) {
  const [rows] = await db.query(
    `SELECT u.id, u.login_id, u.name, u.email, u.role, u.designation, u.clearance_office,
            COALESCE(s.department_id, u.department_id) AS department_id,
            d.code AS department_code, d.name AS department_name, d.school,
            s.father_name, s.mother_name, s.session_year, s.current_semester, s.degree,
            s.phone, s.nationality, s.present_address, s.permanent_address, s.is_residential, s.photo_path, s.signature_path
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN departments d ON d.id = COALESCE(s.department_id, u.department_id)
      WHERE u.id = ? AND u.is_active = 1`,
    [userId],
  );
  const u = rows[0];
  if (!u) return null;

  const profile = {
    id: u.id,
    loginId: u.login_id,
    name: u.name,
    email: u.email,
    role: u.role,
    designation: u.designation,
    departmentId: u.department_id,
    departmentCode: u.department_code,
    departmentName: u.department_name,
    school: u.school,
    clearanceOffice: u.clearance_office,
    session: u.session_year, // null for staff
    semester: u.current_semester, // null for staff
    phone: u.phone, // null for staff
  };

  if (u.role === 'STUDENT') {
    Object.assign(profile, {
      fatherName: u.father_name,
      motherName: u.mother_name,
      degree: u.degree,
      nationality: u.nationality,
      presentAddress: u.present_address,
      permanentAddress: u.permanent_address,
      isResidential: Boolean(u.is_residential),
      hasPhoto: Boolean(u.photo_path),
      hasSignature: Boolean(u.signature_path),
    });
  }
  return profile;
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const profile = await loadProfile(pool, req.user.id);
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

// Only these two fields can be edited. Any other key is rejected (strictObject).
const updateSchema = z
  .strictObject({
    email: z.string().trim().toLowerCase().max(150).email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9][0-9\s-]{5,19}$/, 'Enter a valid phone number'),
  })
  .partial()
  .refine((v) => v.email !== undefined || v.phone !== undefined, {
    message: 'Nothing to update',
  });

router.patch('/', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  const parsed = updateSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return res.status(400).json({ message: issue.message, field: issue.path[0] ?? null });
  }
  const { email, phone } = parsed.data;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (email !== undefined) {
      await conn.query('UPDATE users SET email = ? WHERE id = ?', [email, req.user.id]);
    }
    if (phone !== undefined) {
      await conn.query('UPDATE students SET phone = ? WHERE user_id = ?', [phone, req.user.id]);
    }
    await conn.commit();
    res.json(await loadProfile(pool, req.user.id));
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// The student's own photo/signature. No id in the URL: the owner is always req.user.
const PROFILE_FILE_COLUMNS = {
  photo: { path: 'photo_path', mime: 'photo_mime' },
  signature: { path: 'signature_path', mime: 'signature_mime' },
};

for (const [kind, col] of Object.entries(PROFILE_FILE_COLUMNS)) {
  router.get(`/${kind}`, requireAuth, requireRole('STUDENT'), async (req, res, next) => {
    try {
      const [rows] = await pool.execute(
        `SELECT ${col.path} AS file_path, ${col.mime} AS mime_type FROM students WHERE user_id = ?`,
        [req.user.id],
      );
      if (!rows[0]?.file_path) return res.status(404).json({ message: 'File not found' });
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.type(rows[0].mime_type);
      res.sendFile(path.join(UPLOAD_DIR, path.basename(rows[0].file_path)), (err) => {
        if (err && !res.headersSent) res.status(404).json({ message: 'File not found' });
      });
    } catch (err) {
      next(err);
    }
  });
}

export default router;
