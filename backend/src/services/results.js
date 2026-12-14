// Result entry for the Super Admin: one semester of one student at a time.
// grade_point comes from config/grades.js. GPA is credit-weighted over the semester's courses.
// CGPA and completed credits use FINALIZED semesters only, the same rule as getAcademicSummary().
import { z } from 'zod';
import { GRADE_POINTS, isGrade } from '../config/grades.js';

export class ResultError extends Error {
  constructor(message, httpStatus = 400) { super(message); this.httpStatus = httpStatus; }
}

const round2 = (n) => Math.round(n * 100) / 100;

export const courseSchema = z.object({
  courseCode: z.string({ error: 'Course code is required' }).trim().min(1, 'Course code is required').max(20, 'Course code is too long').transform((s) => s.toUpperCase()),
  courseTitle: z.string({ error: 'Course title is required' }).trim().min(1, 'Course title is required').max(150, 'Course title is too long'),
  credits: z.coerce.number({ error: 'Credits must be a number' }).positive('Credits must be more than 0').max(9.9, 'Credits must be 9.9 or less')
    .refine((n) => Math.abs(n * 10 - Math.round(n * 10)) < 1e-9, 'Credits can have one decimal place only'),
  grade: z.string({ error: 'Grade is required' }).trim().transform((s) => s.toUpperCase()).refine(isGrade, 'Unknown grade (use A+, A, A-, B+, B, B-, C+, C, D or F)'),
});

export const levelSchema = z.coerce.number().int().min(1).max(8);

async function lockSemester(conn, studentId, level) {
  const [stu] = await conn.query('SELECT user_id FROM students WHERE user_id = ?', [studentId]);
  if (!stu[0]) throw new ResultError('Student not found', 404);
  const [sem] = await conn.query('SELECT id FROM semesters WHERE level = ?', [level]);
  if (!sem[0]) throw new ResultError('Unknown semester', 400);
  await conn.execute('INSERT IGNORE INTO student_semesters (student_id, semester_id) VALUES (?, ?)', [studentId, sem[0].id]);
  const [[ss]] = await conn.query(
    'SELECT id, is_result_finalized FROM student_semesters WHERE student_id = ? AND semester_id = ? FOR UPDATE',
    [studentId, sem[0].id]);
  return ss;
}

async function recomputeGpa(conn, ssId) {
  const [[t]] = await conn.query(
    'SELECT COUNT(*) AS n, SUM(credits) AS cr, SUM(credits * grade_point) AS pts FROM results WHERE student_semester_id = ?', [ssId]);
  const n = Number(t.n);
  const gpa = n ? round2(Number(t.pts) / Number(t.cr)) : null;
  await conn.execute('UPDATE student_semesters SET gpa = ? WHERE id = ?', [gpa, ssId]);
  return { n, gpa };
}

// mode 'replace' = the form: the list given IS the semester. mode 'upsert' = Excel: add or update, never delete.
// Call inside a transaction (conn).
export async function saveSemester(conn, { studentId, level, courses, mode, finalize }) {
  const ss = await lockSemester(conn, studentId, level);
  if (ss.is_result_finalized) throw new ResultError('This semester is finalized. Reopen it before changing results.', 409);

  if (mode === 'replace') await conn.execute('DELETE FROM results WHERE student_semester_id = ?', [ss.id]);
  for (const c of courses) {
    await conn.execute(
      `INSERT INTO results (student_semester_id, course_code, course_title, credits, grade, grade_point)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE course_title = VALUES(course_title), credits = VALUES(credits),
         grade = VALUES(grade), grade_point = VALUES(grade_point)`,
      [ss.id, c.courseCode, c.courseTitle, c.credits, c.grade, GRADE_POINTS[c.grade]]);
  }
  const { n, gpa } = await recomputeGpa(conn, ss.id);
  if (finalize) {
    if (!n) throw new ResultError('A semester with no courses cannot be finalized');
    await conn.execute('UPDATE student_semesters SET is_result_finalized = 1 WHERE id = ?', [ss.id]);
  }
  return { courseCount: n, gpa, finalized: Boolean(finalize) };
}

export async function setFinalized(conn, { studentId, level, finalized }) {
  const ss = await lockSemester(conn, studentId, level);
  if (finalized) {
    const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM results WHERE student_semester_id = ?', [ss.id]);
    if (!Number(n)) throw new ResultError('A semester with no courses cannot be finalized');
  }
  await conn.execute('UPDATE student_semesters SET is_result_finalized = ? WHERE id = ?', [finalized ? 1 : 0, ss.id]);
}

export async function loadResults(db, studentId) {
  const [sems] = await db.query(
    `SELECT sem.level, sem.name, ss.id AS ss_id, ss.gpa, ss.is_result_finalized
       FROM semesters sem
       LEFT JOIN student_semesters ss ON ss.semester_id = sem.id AND ss.student_id = ?
      ORDER BY sem.level`, [studentId]);
  const [courses] = await db.query(
    `SELECT r.student_semester_id AS ss_id, r.course_code, r.course_title, r.credits, r.grade, r.grade_point
       FROM results r JOIN student_semesters ss ON ss.id = r.student_semester_id
      WHERE ss.student_id = ? ORDER BY r.course_code`, [studentId]);

  let credits = 0, points = 0;
  const semesters = sems.map((s) => {
    const list = courses.filter((c) => c.ss_id === s.ss_id).map((c) => ({
      courseCode: c.course_code, courseTitle: c.course_title, credits: Number(c.credits),
      grade: c.grade, gradePoint: Number(c.grade_point),
    }));
    const finalized = Boolean(s.is_result_finalized);
    if (finalized) for (const c of list) { credits += c.credits; points += c.credits * c.gradePoint; }
    return { level: s.level, name: s.name, gpa: s.gpa == null ? null : Number(s.gpa), isFinalized: finalized, courses: list };
  });
  return { semesters, completedCredits: credits, cgpa: credits ? round2(points / credits) : null };
}
