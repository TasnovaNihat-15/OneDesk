// Shared by the single-student routes and the Excel import.
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { randomInt, randomUUID } from 'node:crypto';
import { UPLOAD_DIR } from '../middleware/upload.js';

// Passwords: easy to read out loud (no 0/O, 1/l/I). Shown once in the response.
const PW_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
export const generatePassword = (len = 10) =>
  Array.from({ length: len }, () => PW_CHARS[randomInt(PW_CHARS.length)]).join('');

const req_ = (label, max) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const opt_ = (max) =>
  z.string().trim().max(max, 'Value is too long').optional().transform((v) => v || null);
// multipart sends every value as a string
export const bool_ = z.preprocess(
  (v) => (v === 'true' || v === true || v === '1' ? true : v === 'false' || v === false || v === '0' ? false : v),
  z.boolean(),
);

export const studentFields = {
  registrationNo: z.string({ error: 'Registration number is required' }).trim().regex(/^\d{10}$/, 'Registration number must be 10 digits'),
  name: req_('Name', 150),
  email: z.string({ error: 'Email is required' }).trim().toLowerCase().max(150).email('Enter a valid email address'),
  departmentId: z.coerce.number({ error: 'Department is required' }).int().positive('Department is required'),
  sessionYear: z.string({ error: 'Session is required' }).trim().regex(/^\d{4}-\d{2}$/, 'Session must look like 2022-23'),
  currentSemester: req_('Current semester', 30),
  degree: req_('Degree', 150),
  fatherName: req_("Father's name", 150),
  motherName: req_("Mother's name", 150),
  phone: z.string({ error: 'Phone is required' }).trim().regex(/^\+?[0-9][0-9\s-]{5,19}$/, 'Enter a valid phone number'),
  nationality: opt_(60),
  presentAddress: opt_(255),
  permanentAddress: opt_(255),
  isResidential: bool_,
};
export const passwordField = z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password is too long');

export const STUDENT_SELECT = `
  SELECT u.id, u.login_id, u.name, u.email, u.is_active, u.created_at,
         s.department_id, d.code AS department_code, d.name AS department_name,
         s.father_name, s.mother_name, s.session_year, s.current_semester, s.degree,
         s.phone, s.nationality, s.present_address, s.permanent_address, s.is_residential,
         s.photo_path, s.signature_path
    FROM users u
    JOIN students s ON s.user_id = u.id
    JOIN departments d ON d.id = s.department_id`;

export const shapeStudent = (r) => ({
  id: r.id,
  registrationNo: r.login_id,
  name: r.name,
  email: r.email,
  isActive: Boolean(r.is_active),
  createdAt: r.created_at,
  departmentId: r.department_id,
  departmentCode: r.department_code,
  departmentName: r.department_name,
  fatherName: r.father_name,
  motherName: r.mother_name,
  sessionYear: r.session_year,
  currentSemester: r.current_semester,
  degree: r.degree,
  phone: r.phone,
  nationality: r.nationality,
  presentAddress: r.present_address,
  permanentAddress: r.permanent_address,
  isResidential: Boolean(r.is_residential),
  hasPhoto: Boolean(r.photo_path),
  hasSignature: Boolean(r.signature_path),
});

export async function validateRefs(db, { departmentId, currentSemester }) {
  if (departmentId !== undefined) {
    const [d] = await db.query('SELECT id FROM departments WHERE id = ?', [departmentId]);
    if (!d[0]) return { message: 'Unknown department', field: 'departmentId' };
  }
  if (currentSemester !== undefined) {
    const [s] = await db.query('SELECT id FROM semesters WHERE name = ?', [currentSemester]);
    if (!s[0]) return { message: 'Unknown semester', field: 'currentSemester' };
  }
  return null;
}

// Same magic-byte check as the upload middleware, for images that arrive as memory buffers.
export function imageMimeFromBuffer(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

// Writes an in-memory image to the upload folder under a generated name. Returns { filename, mimetype }.
export async function saveImageBuffer(buffer) {
  const mimetype = imageMimeFromBuffer(buffer);
  if (!mimetype) return null;
  const filename = randomUUID() + (mimetype === 'image/png' ? '.png' : '.jpg');
  await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return { filename, mimetype };
}

export const unlinkUpload = (name) =>
  name ? fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(name))).catch(() => { }) : Promise.resolve();

// Inserts users + students inside the caller's transaction. photo/signature: { filename, mimetype } or null.
export async function insertStudent(conn, v, passwordHash, photo, signature) {
  const [u] = await conn.execute(
    `INSERT INTO users (login_id, name, email, password_hash, role, department_id, designation)
     VALUES (?, ?, ?, ?, 'STUDENT', ?, 'Student')`,
    [v.registrationNo, v.name, v.email, passwordHash, v.departmentId],
  );
  await conn.execute(
    `INSERT INTO students
       (user_id, father_name, mother_name, department_id, session_year, current_semester,
        degree, phone, nationality, present_address, permanent_address, is_residential,
        photo_path, photo_mime, signature_path, signature_mime)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [u.insertId, v.fatherName, v.motherName, v.departmentId, v.sessionYear, v.currentSemester,
      v.degree, v.phone, v.nationality ?? 'Bangladeshi', v.presentAddress ?? null, v.permanentAddress ?? null,
      v.isResidential ? 1 : 0,
      photo?.filename ?? null, photo?.mimetype ?? null,
      signature?.filename ?? null, signature?.mimetype ?? null],
  );
  return u.insertId;
}
