// Excel imports for the Super Admin: students and results.
// Both work in two steps: dryRun validates and reports every row, commit writes the valid ones.
// Each student (or each student+semester) is its own transaction, so one bad row never blocks the rest.
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { pool } from '../config/db.js';
import { GRADE_POINTS } from '../config/grades.js';
import { readSheet, buildWorkbook } from './sheet.js';
import {
  studentFields, passwordField, generatePassword, insertStudent, saveImageBuffer, unlinkUpload,
} from './adminStudents.js';
import { courseSchema, levelSchema, saveSemester, ResultError } from './results.js';

export const MAX_STUDENT_ROWS = 200;
export const MAX_RESULT_ROWS = 2000;
const YES = new Set(['yes', 'y', 'true', '1']);
const NO = new Set(['no', 'n', 'false', '0', '']);

// ---------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------
const STUDENT_ALIASES = {
  registrationno: 'registrationNo', regno: 'registrationNo', registration: 'registrationNo', studentid: 'registrationNo', id: 'registrationNo',
  name: 'name', fullname: 'name', studentname: 'name',
  email: 'email',
  departmentcode: 'departmentCode', department: 'departmentCode', dept: 'departmentCode', deptcode: 'departmentCode',
  session: 'sessionYear', sessionyear: 'sessionYear',
  currentsemester: 'currentSemester', semester: 'currentSemester',
  degree: 'degree',
  fathername: 'fatherName', father: 'fatherName',
  mothername: 'motherName', mother: 'motherName',
  phone: 'phone', mobile: 'phone', phonenumber: 'phone',
  nationality: 'nationality',
  presentaddress: 'presentAddress', permanentaddress: 'permanentAddress',
  residential: 'isResidential', isresidential: 'isResidential',
  password: 'password',
};
const STUDENT_REQUIRED = ['registrationNo', 'name', 'email', 'departmentCode', 'sessionYear', 'currentSemester', 'degree', 'fatherName', 'motherName', 'phone'];
const studentRowSchema = z.object({ ...studentFields, password: passwordField.optional() });

const IMAGE_NAME = /^(\d{10})[_-](photo|signature)\.(jpe?g|png)$/i;

// Image files are matched to rows by name: 2023831010_photo.jpg and 2023831010_signature.png.
export function indexImages(files = []) {
  const map = new Map(); // regNo -> { photo, signature }
  const unmatched = [];
  for (const f of files) {
    const m = IMAGE_NAME.exec(path.basename(f.originalname));
    if (!m) { unmatched.push(`${f.originalname} (name must look like 2023831010_photo.jpg)`); continue; }
    if (f.size > 2 * 1024 * 1024) { unmatched.push(`${f.originalname} (over 2 MB)`); continue; }
    const entry = map.get(m[1]) ?? {};
    entry[m[2].toLowerCase()] = f;
    map.set(m[1], entry);
  }
  return { map, unmatched };
}

export async function validateStudentRows(buffer, images) {
  const sheetRows = readSheet(buffer, { sheetName: 'Students', aliases: STUDENT_ALIASES, required: STUDENT_REQUIRED });
  if (!sheetRows.length) throw new ResultError('The sheet has no student rows');
  if (sheetRows.length > MAX_STUDENT_ROWS) throw new ResultError(`Too many rows (${sheetRows.length}). Import at most ${MAX_STUDENT_ROWS} at a time.`);

  const [depts] = await pool.query('SELECT id, code FROM departments');
  const deptByCode = new Map(depts.map((d) => [d.code.toUpperCase(), d.id]));
  const [sems] = await pool.query('SELECT level, name FROM semesters');
  const semByLevel = new Map(sems.map((s) => [s.level, s.name]));
  const semNames = new Set(sems.map((s) => s.name.toLowerCase()));

  const regs = sheetRows.map((r) => r.values.registrationNo).filter(Boolean);
  const [existing] = regs.length ? await pool.query('SELECT login_id FROM users WHERE login_id IN (?)', [regs]) : [[]];
  const inDb = new Set(existing.map((e) => e.login_id));
  const seen = new Set();

  const items = sheetRows.map(({ rowNumber, values: v }) => {
    const errors = [], warnings = [];
    const raw = { ...v };

    // Excel often drops the leading 0 of a phone number typed as a plain number.
    if (/^1\d{9}$/.test(raw.phone ?? '')) raw.phone = `0${raw.phone}`;
    // Semester: accept "3", "3rd" or "3rd Semester".
    const sm = /^(\d+)(?:st|nd|rd|th)?(?:\s*semester)?$/i.exec(raw.currentSemester ?? '');
    if (sm && semByLevel.has(Number(sm[1]))) raw.currentSemester = semByLevel.get(Number(sm[1]));
    else if (raw.currentSemester && !semNames.has(raw.currentSemester.toLowerCase())) errors.push('Unknown semester (use 1 to 8, e.g. 3rd Semester)');

    const resKey = String(raw.isResidential ?? '').toLowerCase();
    if (!YES.has(resKey) && !NO.has(resKey)) errors.push('Residential must be yes or no');
    const departmentId = deptByCode.get(String(raw.departmentCode ?? '').toUpperCase());
    if (!departmentId) errors.push(raw.departmentCode ? `Unknown department code "${raw.departmentCode}"` : 'Department code is required');

    const parsed = studentRowSchema.safeParse({
      ...raw, departmentId, isResidential: YES.has(resKey), password: raw.password || undefined,
    });
    if (!parsed.success) {
      for (const i of parsed.error.issues) {
        if (i.path[0] === 'departmentId') continue;
        if (i.path[0] === 'currentSemester' && errors.some((e) => e.startsWith('Unknown semester'))) continue;
        errors.push(i.message);
      }
    }

    const reg = raw.registrationNo;
    if (reg) {
      if (seen.has(reg)) errors.push('Duplicate registration number in this file');
      if (inDb.has(reg)) errors.push('A user with this registration number already exists');
      seen.add(reg);
    }
    const img = images.map.get(reg) ?? {};
    if (!img.photo) warnings.push('No photo file found');
    if (!img.signature) warnings.push('No signature file found');

    return {
      row: rowNumber, label: `${reg || '(no reg. no.)'} · ${raw.name || '(no name)'}`,
      errors, warnings, data: errors.length ? null : parsed.data, images: img, registrationNo: reg, name: raw.name,
    };
  });
  return items;
}

export async function commitStudentRows(items, actorNote) {
  const created = [], failed = [];
  for (const it of items) {
    if (it.errors.length) { failed.push({ row: it.row, label: it.label, errors: it.errors }); continue; }
    const saved = [];
    try {
      const photo = it.images.photo ? await saveImageBuffer(it.images.photo.buffer) : null;
      const signature = it.images.signature ? await saveImageBuffer(it.images.signature.buffer) : null;
      if (photo) saved.push(photo.filename);
      if (signature) saved.push(signature.filename);
      const password = it.data.password || generatePassword();
      const hash = await bcrypt.hash(password, 10);

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await insertStudent(conn, it.data, hash, photo, signature);
        await conn.commit();
      } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }

      created.push({
        row: it.row, registrationNo: it.registrationNo, name: it.name,
        temporaryPassword: it.data.password ? null : password,
        hasPhoto: Boolean(photo), hasSignature: Boolean(signature),
      });
    } catch (e) {
      await Promise.all(saved.map(unlinkUpload));
      failed.push({
        row: it.row, label: it.label,
        errors: [e.code === 'ER_DUP_ENTRY' ? 'A user with this registration number already exists' : 'Could not be saved'],
      });
      if (e.code !== 'ER_DUP_ENTRY') console.error(e);
    }
  }
  return { created, failed };
}

export async function studentTemplate() {
  const [depts] = await pool.query('SELECT code, name FROM departments ORDER BY code');
  const [sems] = await pool.query('SELECT level, name FROM semesters ORDER BY level');
  return buildWorkbook([
    {
      name: 'Instructions',
      widths: [110],
      rows: [
        ['Student bulk import'],
        ['1. Fill the "Students" sheet, one student per row. Do not rename or reorder the columns.'],
        [`2. At most ${MAX_STUDENT_ROWS} students per file.`],
        ['3. Required: registrationNo (10 digits), name, email, departmentCode (see Departments sheet), sessionYear (e.g. 2022-23), currentSemester (1-8 or "3rd Semester"), degree, fatherName, motherName, phone.'],
        ['4. Optional: nationality (default Bangladeshi), presentAddress, permanentAddress, isResidential (yes/no), password (6+ characters; leave empty to generate one).'],
        ['5. Photos and signatures: select the image files in the same upload. Name them <registrationNo>_photo.jpg and <registrationNo>_signature.png (JPG or PNG, up to 2 MB each).'],
        ['6. Format the registrationNo and phone columns as Text so Excel keeps leading zeros.'],
        ['7. You will see a preview of every row before anything is saved.'],
      ],
    },
    {
      name: 'Students',
      widths: [16, 22, 26, 16, 12, 16, 32, 20, 20, 16, 14, 24, 24, 12, 14],
      rows: [
        ['registrationNo', 'name', 'email', 'departmentCode', 'sessionYear', 'currentSemester', 'degree', 'fatherName', 'motherName', 'phone', 'nationality', 'presentAddress', 'permanentAddress', 'isResidential', 'password'],
        ['2023831010', 'Example Student', 'example@student.sust.edu', 'SWE', '2023-24', '3rd Semester', 'Bachelor of Science (Engineering)', 'Example Father', 'Example Mother', '01712345678', 'Bangladeshi', 'Sylhet', 'Dhaka', 'no', ''],
      ],
    },
    { name: 'Departments', widths: [10, 50], rows: [['code', 'name'], ...depts.map((d) => [d.code, d.name])] },
    { name: 'Semesters', widths: [8, 20], rows: [['level', 'name'], ...sems.map((s) => [s.level, s.name])] },
  ]);
}

// ---------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------
const RESULT_ALIASES = {
  registrationno: 'registrationNo', regno: 'registrationNo', registration: 'registrationNo', studentid: 'registrationNo',
  semesterlevel: 'level', semester: 'level', level: 'level',
  coursecode: 'courseCode', code: 'courseCode',
  coursetitle: 'courseTitle', title: 'courseTitle', coursename: 'courseTitle',
  credits: 'credits', credit: 'credits',
  grade: 'grade', lettergrade: 'grade',
  finalize: 'finalize', finalized: 'finalize',
};
const RESULT_REQUIRED = ['registrationNo', 'level', 'courseCode', 'courseTitle', 'credits', 'grade'];

export async function validateResultRows(buffer) {
  const sheetRows = readSheet(buffer, { sheetName: 'Results', aliases: RESULT_ALIASES, required: RESULT_REQUIRED });
  if (!sheetRows.length) throw new ResultError('The sheet has no result rows');
  if (sheetRows.length > MAX_RESULT_ROWS) throw new ResultError(`Too many rows (${sheetRows.length}). Import at most ${MAX_RESULT_ROWS} at a time.`);

  const regs = [...new Set(sheetRows.map((r) => r.values.registrationNo).filter(Boolean))];
  const [stu] = regs.length ? await pool.query(
    `SELECT u.id, u.login_id FROM users u JOIN students s ON s.user_id = u.id WHERE u.login_id IN (?)`, [regs]) : [[]];
  const idByReg = new Map(stu.map((s) => [s.login_id, s.id]));
  const [fin] = stu.length ? await pool.query(
    `SELECT ss.student_id, sem.level FROM student_semesters ss JOIN semesters sem ON sem.id = ss.semester_id
      WHERE ss.is_result_finalized = 1 AND ss.student_id IN (?)`, [stu.map((s) => s.id)]) : [[]];
  const finalized = new Set(fin.map((f) => `${f.student_id}:${f.level}`));

  const seenCourse = new Set();
  const items = sheetRows.map(({ rowNumber, values: v }) => {
    const errors = [], warnings = [];
    const level = levelSchema.safeParse(String(v.level).replace(/\D.*$/, ''));
    if (!level.success) errors.push('Semester must be a number from 1 to 8');
    const course = courseSchema.safeParse(v);
    if (!course.success) for (const i of course.error.issues) errors.push(i.message);
    const studentId = idByReg.get(v.registrationNo);
    if (!v.registrationNo) errors.push('Registration number is required');
    else if (!studentId) errors.push('No student with this registration number');
    const fz = String(v.finalize ?? '').toLowerCase();
    if (!YES.has(fz) && !NO.has(fz)) errors.push('Finalize must be yes or no');
    if (studentId && level.success && finalized.has(`${studentId}:${level.data}`)) errors.push('This semester is already finalized. Reopen it first.');
    if (studentId && level.success && course.success) {
      const key = `${studentId}:${level.data}:${course.data.courseCode}`;
      if (seenCourse.has(key)) errors.push('Duplicate course in this file for the same student and semester');
      seenCourse.add(key);
    }
    return {
      row: rowNumber, label: `${v.registrationNo || '?'} · Sem ${v.level || '?'} · ${v.courseCode || '?'}`,
      errors, warnings, studentId, level: level.success ? level.data : null,
      course: course.success ? course.data : null, finalize: YES.has(fz),
    };
  });

  // A semester is written all-or-nothing: if one of its rows is wrong, none of its rows are saved.
  const groups = new Map();
  for (const it of items) {
    if (!it.studentId || it.level == null) continue;
    const k = `${it.studentId}:${it.level}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  for (const rows of groups.values()) {
    if (rows.some((r) => r.errors.length)) {
      for (const r of rows) if (!r.errors.length) r.warnings.push('Skipped: another row of this semester has an error');
    }
  }
  return { items, groups };
}

export async function commitResultRows({ items, groups }) {
  const failed = items
    .filter((it) => it.errors.length || it.warnings.length)
    .map((it) => ({ row: it.row, label: it.label, errors: it.errors.length ? it.errors : it.warnings }));
  let semestersUpdated = 0, coursesSaved = 0;
  for (const rows of groups.values()) {
    if (rows.some((r) => r.errors.length)) continue;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const out = await saveSemester(conn, {
        studentId: rows[0].studentId, level: rows[0].level, mode: 'upsert',
        courses: rows.map((r) => r.course), finalize: rows.some((r) => r.finalize),
      });
      await conn.commit();
      semestersUpdated += 1; coursesSaved += rows.length;
      void out;
    } catch (e) {
      await conn.rollback();
      const msg = e instanceof ResultError ? e.message : 'Could not be saved';
      if (!(e instanceof ResultError)) console.error(e);
      for (const r of rows) failed.push({ row: r.row, label: r.label, errors: [msg] });
    } finally { conn.release(); }
  }
  failed.sort((a, b) => a.row - b.row);
  return { semestersUpdated, coursesSaved, failed };
}

export function resultTemplate() {
  return buildWorkbook([
    {
      name: 'Instructions',
      widths: [110],
      rows: [
        ['Result bulk import'],
        ['1. Fill the "Results" sheet: one row per student, semester and course.'],
        [`2. At most ${MAX_RESULT_ROWS} rows per file.`],
        ['3. registrationNo must belong to an existing student. semesterLevel is 1 to 8. credits can have one decimal (e.g. 1.5). grade must be on the Grades sheet.'],
        ['4. Rows are added or updated by course code. Courses already saved for the semester that are not in the file are left alone.'],
        ['5. finalize (yes/no, optional): put yes on any row of a semester to finalize it after saving. Finalized semesters cannot be changed until reopened.'],
        ['6. GPA and grade points are calculated by the system.'],
        ['7. If one row of a semester has an error, none of that semester\'s rows are saved. You see a preview first.'],
      ],
    },
    {
      name: 'Results',
      widths: [16, 14, 14, 36, 10, 8, 10],
      rows: [
        ['registrationNo', 'semesterLevel', 'courseCode', 'courseTitle', 'credits', 'grade', 'finalize'],
        ['2023831010', 1, 'SWE 101', 'Introduction to Computing', 3, 'A', 'no'],
        ['2023831010', 1, 'SWE 102', 'Structured Programming', 3, 'A-', 'no'],
      ],
    },
    { name: 'Grades', widths: [8, 12], rows: [['grade', 'grade point'], ...Object.entries(GRADE_POINTS)] },
  ]);
}
