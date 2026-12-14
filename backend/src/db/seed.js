// backend/src/db/seed.js
// Demo data for development. Safe to run more than once: every insert is an
// upsert on a UNIQUE key (User.loginId, Department.code, Semester.level,
// student+semester, student_semester+course, clearance_no, ...).
// Run with:  npm run seed      (or  npm run db:reset  for schema + seed)
//
// Rules from the task division:
//   * every seeded account shares ONE demo password (written in the README)
//   * all demo data is fake: no real people, no real university data
// Enum values (roles, clearance offices) are the exact strings in
// docs/backend/enums.md. Do not invent new ones here.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { UPLOAD_DIR } from '../middleware/upload.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ASSET_DIR = path.join(here, 'demo-assets');

// Development falls back to demo123. Production must set DEMO_PASSWORD to something else.
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo123';
const IS_PROD = process.env.NODE_ENV === 'production';

if (IS_PROD && (DEMO_PASSWORD === 'demo123' || DEMO_PASSWORD.length < 10)) {
  console.error('Set DEMO_PASSWORD (at least 10 characters, not demo123) before seeding production.');
  process.exit(1);
}

// Re-running the seed keeps existing passwords, because testers may have changed them.
// SEED_RESET_PASSWORDS=true puts every demo account back on DEMO_PASSWORD.
const KEEP_PW = process.env.SEED_RESET_PASSWORDS === 'true' ? 'password_hash = VALUES(password_hash),' : '';

// ---------------------------------------------------------------------
// Departments (SUST departments; SWE and CSE have demo staff and students)
// ---------------------------------------------------------------------
const DEPARTMENTS = [
  ['ANP', 'Anthropology'], ['ARC', 'Architecture'],
  ['BMB', 'Biochemistry and Molecular Biology'], ['BNG', 'Bangla'],
  ['BUS', 'Business Administration'], ['CEE', 'Civil & Environmental Engineering'],
  ['CEP', 'Chemical Engineering & Polymer Science'], ['CHE', 'Chemistry'],
  ['CSE', 'Computer Science & Engineering'], ['ECO', 'Economics'],
  ['EEE', 'Electrical & Electronic Engineering'], ['ENG', 'English'],
  ['FES', 'Forestry & Environmental Science'], ['FET', 'Food Engineering & Tea Technology'],
  ['GEB', 'Genetic Engineering & Biotechnology'], ['GEE', 'Geography and Environment'],
  ['IPE', 'Industrial & Production Engineering'], ['MAT', 'Mathematics'],
  ['MEE', 'Mechanical Engineering'], ['OCG', 'Oceanography'],
  ['PAD', 'Public Administration'], ['PHY', 'Physics'],
  ['PME', 'Petroleum & Mining Engineering'], ['PSS', 'Political Studies'],
  ['SCW', 'Social Work'], ['SOC', 'Sociology'], ['STA', 'Statistics'],
  ['SWE', 'Software Engineering (IICT)'],
];

const SEMESTERS = [
  [1, '1st Semester'], [2, '2nd Semester'], [3, '3rd Semester'], [4, '4th Semester'],
  [5, '5th Semester'], [6, '6th Semester'], [7, '7th Semester'], [8, '8th Semester'],
];

// ---------------------------------------------------------------------
// Staff: one account per Role, a second Dept Head + Dept Clearance Officer for
// CSE (so both demo departments can be processed), and one officer + one head
// for each of the six central clearance offices.
// [login_id, role, name, designation, department_code, clearance_office]
// ---------------------------------------------------------------------
const STAFF = [
  ['SA001', 'SUPER_ADMIN', 'Demo Super Administrator', 'Super Administrator', null, null],
  ['CTRL001', 'SCRUTINY_OFFICER', 'Demo Scrutiny Officer', 'Section Officer / Dealing Assistant', null, null],
  ['DGO001', 'DOC_GENERATION_OFFICER', 'Demo Document Generation Officer', 'Document Generation Officer', null, null],
  ['DVO001', 'DOC_VERIFICATION_OFFICER', 'Demo Document Verification Officer', 'Document Verification Officer', null, null],
  ['SO001', 'SIGNING_OFFICER', 'Demo Signing Officer', 'Authorized Signatory', null, null],
  ['DCO001', 'COUNTER_OFFICER', 'Demo Delivery Counter Officer', 'Document Delivery Officer', null, null],
  ['DO-SWE-01', 'DEPT_CLEARANCE_OFFICER', 'Demo Departmental Clearance Officer (SWE)', 'Departmental Clearance Officer', 'SWE', null],
  ['DH-SWE-01', 'DEPT_HEAD', 'Demo Head of Department (SWE)', 'Head of Department', 'SWE', null],
  ['DO-CSE-01', 'DEPT_CLEARANCE_OFFICER', 'Demo Departmental Clearance Officer (CSE)', 'Departmental Clearance Officer', 'CSE', null],
  ['DH-CSE-01', 'DEPT_HEAD', 'Demo Head of Department (CSE)', 'Head of Department', 'CSE', null],

  ['LIB001', 'CLEARANCE_OFFICER', 'Demo Library Officer', 'Clearance Officer, Central Library', null, 'LIBRARY'],
  ['LIBH001', 'CLEARANCE_HEAD', 'Demo Library Head', 'Clearance Head, Central Library', null, 'LIBRARY'],
  ['HALL001', 'CLEARANCE_OFFICER', 'Demo Provost Office Officer', 'Clearance Officer, Provost Office / Hall Authority', null, 'PROVOST_HALL'],
  ['HALLH001', 'CLEARANCE_HEAD', 'Demo Provost Office Head', 'Clearance Head, Provost Office / Hall Authority', null, 'PROVOST_HALL'],
  ['SCG001', 'CLEARANCE_OFFICER', 'Demo Student Welfare Officer', 'Clearance Officer, Student Welfare & Guidance', null, 'STUDENT_WELFARE'],
  ['SCGH001', 'CLEARANCE_HEAD', 'Demo Student Welfare Head', 'Clearance Head, Student Welfare & Guidance', null, 'STUDENT_WELFARE'],
  ['SU001', 'CLEARANCE_OFFICER', 'Demo Treasurer Office Officer', 'Clearance Officer, Treasurer Office / Student Union', null, 'TREASURER'],
  ['SUH001', 'CLEARANCE_HEAD', 'Demo Treasurer Office Head', 'Clearance Head, Treasurer Office / Student Union', null, 'TREASURER'],
  ['MED001', 'CLEARANCE_OFFICER', 'Demo Medical Office Officer', 'Clearance Officer, Medical Office', null, 'MEDICAL'],
  ['MEDH001', 'CLEARANCE_HEAD', 'Demo Medical Office Head', 'Clearance Head, Medical Office', null, 'MEDICAL'],
  ['STORE001', 'CLEARANCE_OFFICER', 'Demo Proctor Office Officer', 'Clearance Officer, Proctor Office', null, 'PROCTOR'],
  ['STOREH001', 'CLEARANCE_HEAD', 'Demo Proctor Office Head', 'Clearance Head, Proctor Office', null, 'PROCTOR'],
];

// ---------------------------------------------------------------------
// Students: 4 fake students in 2 departments, 2 residential and 2 not (is_residential is profile
// information only: every student needs all six central clearance offices, hall seat or not).
//   A (SWE, residential)     has a pre-approved clearance -> can request a Certificate now
//   B (CSE, non-residential) no clearance -> Certificate is blocked
//   C (CSE, residential)     no clearance; semester 6 result NOT finalized (Central Audit demo)
//   D (SWE, non-residential) no clearance
// ---------------------------------------------------------------------
const STUDENTS = [
  { login_id: '2022831101', name: 'Demo Student A', dept: 'SWE', residential: 1, clearance: 'CLEARED', unfinalized: [] },
  { login_id: '2022831102', name: 'Demo Student B', dept: 'CSE', residential: 0, clearance: null, unfinalized: [] },
  { login_id: '2022831103', name: 'Demo Student C', dept: 'CSE', residential: 1, clearance: null, unfinalized: [6] },
  { login_id: '2022831104', name: 'Demo Student D', dept: 'SWE', residential: 0, clearance: null, unfinalized: [] },
];

const SESSION = '2022-23';
const DEGREE = 'Bachelor of Science (Engineering)';
const CURRENT_SEMESTER = '7th Semester';
const RESULTS_THROUGH_LEVEL = 6; // semesters 1-6 have results; 7-8 do not

// Fake course list: levels 1-6, five courses each ([title], credits below).
const COURSE_TITLES = {
  1: ['Introduction to Computing', 'Structured Programming', 'Discrete Mathematics', 'Applied Physics', 'English Communication'],
  2: ['Object Oriented Programming', 'Data Structures', 'Digital Logic', 'Calculus', 'Technical Writing'],
  3: ['Algorithms', 'Database Systems', 'Computer Architecture', 'Linear Algebra', 'Statistics'],
  4: ['Operating Systems', 'Software Requirements', 'Computer Networks', 'Numerical Methods', 'Web Technologies'],
  5: ['Software Design', 'Compilers', 'Theory of Computation', 'Human Computer Interaction', 'Project Management'],
  6: ['Software Testing', 'Distributed Systems', 'Machine Learning', 'Mobile Application Development', 'Information Security'],
};

const CREDITS = [3, 3, 3, 3, 1.5];
const GRADES = [ // [letter, grade point]
  ['A+', 4.0], ['A', 3.75], ['A-', 3.5], ['A', 3.75], ['B+', 3.25],
  ['B', 3.0], ['A-', 3.5], ['A', 3.75], ['A+', 4.0], ['B+', 3.25],
];

const NOTICES = [
  ['Document collection hours',
    'Academic documents marked Ready for Collection can be collected from the responsible office between 10:00 AM and 3:00 PM.',
    '2026-08-10 09:00:00'],
  ['Transcript request update',
    'Transcript applications pass through scrutiny, document preparation, verification, signing and delivery before collection.',
    '2026-08-09 09:00:00'],
  ['Keep your profile information updated',
    'Please make sure your email and contact information are correct before submitting a new request.',
    '2026-08-07 09:00:00'],
];

const PHASE1_OFFICES = ['LIBRARY', 'PROVOST_HALL', 'STUDENT_WELFARE', 'TREASURER', 'MEDICAL', 'PROCTOR'];
const addMinutes = (base, m) => new Date(base.getTime() + m * 60000).toISOString().slice(0, 19).replace('T', ' ');

async function main() {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    // Departments
    for (const [code, name] of DEPARTMENTS) {
      const school = code === 'SWE' ? 'Institute of Information and Communication Technology' : null;

      await conn.query(
        `INSERT INTO departments (code, name, school) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), school = VALUES(school)`,
        [code, name, school],
      );
    }

    const [deptRows] = await conn.query('SELECT id, code FROM departments');
    const deptId = Object.fromEntries(deptRows.map((d) => [d.code, d.id]));

    // Semesters 1-8
    for (const [level, name] of SEMESTERS) {
      await conn.query(
        `INSERT INTO semesters (level, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [level, name],
      );
    }

    const [semRows] = await conn.query('SELECT id, level FROM semesters');
    const semId = Object.fromEntries(semRows.map((s) => [s.level, s.id]));

    // Staff
    for (const [loginId, role, name, designation, deptCode, office] of STAFF) {
      await conn.query(
        `INSERT INTO users (login_id, name, password_hash, role, department_id, clearance_office, designation)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), ${KEEP_PW}
           role = VALUES(role), department_id = VALUES(department_id),
           clearance_office = VALUES(clearance_office), designation = VALUES(designation)`,
        [loginId, name, hash, role, deptCode ? deptId[deptCode] : null, office, designation],
      );
    }

    const [staffRows] = await conn.query('SELECT id, login_id, role, department_id, clearance_office FROM users WHERE role <> "STUDENT"');
    const staffByLogin = Object.fromEntries(staffRows.map((u) => [u.login_id, u]));

    // Students, semester rows, results
    const studentUserId = {};

    for (const [si, s] of STUDENTS.entries()) {
      const email = `${s.login_id}@demo.example`;

      await conn.query(
        `INSERT INTO users (login_id, name, email, password_hash, role, department_id, designation)
         VALUES (?, ?, ?, ?, 'STUDENT', ?, 'Student')
         ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email),
          ${KEEP_PW} department_id = VALUES(department_id)`,
        [s.login_id, s.name, email, hash, deptId[s.dept]],
      );

      const [[user]] = await conn.query('SELECT id FROM users WHERE login_id = ?', [s.login_id]);
      studentUserId[s.login_id] = user.id;

      const photoFile = `profile-${s.login_id}-photo.png`;
      const signatureFile = `profile-${s.login_id}-signature.jpg`;

      await mkdir(UPLOAD_DIR, { recursive: true });

      await copyFile(
        path.join(ASSET_DIR, 'student-photo.png'),
        path.join(UPLOAD_DIR, photoFile),
      );

      await copyFile(
        path.join(ASSET_DIR, 'student-signature.jpg'),
        path.join(UPLOAD_DIR, signatureFile),
      );


      await conn.query(
        `INSERT INTO students
           (user_id, father_name, mother_name, department_id, session_year, current_semester,
            degree, phone, nationality, present_address, permanent_address, is_residential,
            photo_path, photo_mime, signature_path, signature_mime)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Bangladeshi', ?, ?, ?, ?, 'image/png', ?, 'image/jpeg')
         ON DUPLICATE KEY UPDATE father_name = VALUES(father_name), mother_name = VALUES(mother_name),
           department_id = VALUES(department_id), session_year = VALUES(session_year),
           current_semester = VALUES(current_semester), degree = VALUES(degree), phone = VALUES(phone),
           present_address = VALUES(present_address), permanent_address = VALUES(permanent_address),
           is_residential = VALUES(is_residential), photo_path = VALUES(photo_path),
           photo_mime = VALUES(photo_mime), signature_path = VALUES(signature_path),
           signature_mime = VALUES(signature_mime)`,
        [
          user.id,
          `Demo Father ${s.name.slice(-1)}`,
          `Demo Mother ${s.name.slice(-1)}`,
          deptId[s.dept],
          SESSION,
          CURRENT_SEMESTER,
          DEGREE,
          `+880 1700000${100 + si}`,
          s.residential
            ? 'Demo Hall, Demo University, Demo City'
            : 'Demo Address, Demo City',
          'Demo Permanent Address, Bangladesh',
          s.residential,
          photoFile,
          signatureFile,
        ],
      );

      for (const [level] of SEMESTERS) {
        const hasResults = level <= RESULTS_THROUGH_LEVEL && !s.unfinalized.includes(level);

        // Build fake course results first so the GPA matches them.
        const courses = hasResults
          ? COURSE_TITLES[level].map((title, ci) => {
            const [letter, gp] = GRADES[(si * 7 + level * 3 + ci * 5) % GRADES.length];
            return { code: `DEMO-${level}0${ci + 1}`, title, credits: CREDITS[ci], letter, gp };
          })
          : [];

        const totalCr = courses.reduce((a, c) => a + c.credits, 0);

        const gpa = hasResults
          ? Math.round((courses.reduce((a, c) => a + c.gp * c.credits, 0) / totalCr) * 100) / 100
          : null;

        await conn.query(
          `INSERT INTO student_semesters (student_id, semester_id, gpa, is_result_finalized)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE gpa = VALUES(gpa), is_result_finalized = VALUES(is_result_finalized)`,
          [user.id, semId[level], gpa, hasResults ? 1 : 0],
        );

        const [[ss]] = await conn.query(
          'SELECT id FROM student_semesters WHERE student_id = ? AND semester_id = ?',
          [user.id, semId[level]],
        );

        for (const c of courses) {
          await conn.query(
            `INSERT INTO results (student_semester_id, course_code, course_title, credits, grade, grade_point)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE course_title = VALUES(course_title), credits = VALUES(credits),
               grade = VALUES(grade), grade_point = VALUES(grade_point)`,
            [ss.id, c.code, c.title, c.credits, c.letter, c.gp],
          );
        }
      }
    }

    // Pre-approved clearance (so a Certificate can be demoed straight away)
    for (const s of STUDENTS.filter((x) => x.clearance === 'CLEARED')) {
      const studentId = studentUserId[s.login_id];
      const clearanceNo = `CL-DEMO-${s.login_id.slice(-4)}`;
      const base = new Date('2026-08-01T09:00:00Z');

      await conn.query(
        `INSERT INTO clearance_applications (clearance_no, student_id, status, submitted_at)
         VALUES (?, ?, 'CLEARED', ?)
         ON DUPLICATE KEY UPDATE status = 'CLEARED'`,
        [clearanceNo, studentId, addMinutes(base, 0)],
      );

      const [[ca]] = await conn.query('SELECT id FROM clearance_applications WHERE clearance_no = ?', [clearanceNo]);

      const offices = PHASE1_OFFICES; // all six, for every student
      const deptOfficerLogin = `DO-${s.dept}-01`;
      const deptHeadLogin = `DH-${s.dept}-01`;

      const taskPlan = [
        ...offices.map((office) => {
          const officer = staffRows.find((u) => u.role === 'CLEARANCE_OFFICER' && u.clearance_office === office);
          const head = staffRows.find((u) => u.role === 'CLEARANCE_HEAD' && u.clearance_office === office);
          return { office, officer, head };
        }),
        { office: 'DEPARTMENT', officer: staffByLogin[deptOfficerLogin], head: staffByLogin[deptHeadLogin] },
      ];

      let minute = 10;
      const taskIds = {};

      for (const t of taskPlan) {
        await conn.query(
          `INSERT INTO clearance_tasks
             (clearance_application_id, office, status, finding, officer_id, officer_remark, officer_acted_at,
              head_id, head_remark, head_acted_at)
           VALUES (?, ?, 'CLEARED', 'NO_DUE', ?, 'No dues.', ?, ?, 'Approved.', ?)
           ON DUPLICATE KEY UPDATE status = 'CLEARED', finding = 'NO_DUE'`,
          [ca.id, t.office, t.officer.id, addMinutes(base, minute), t.head.id, addMinutes(base, minute + 5)],
        );

        const [[task]] = await conn.query(
          'SELECT id FROM clearance_tasks WHERE clearance_application_id = ? AND office = ?',
          [ca.id, t.office],
        );

        taskIds[t.office] = task.id;
        minute += 10;
      }

      // Audit trail: only written once, so re-running the seed adds nothing.
      const [[{ n }]] = await conn.query(
        'SELECT COUNT(*) AS n FROM activity_logs WHERE clearance_application_id = ?', [ca.id],
      );

      if (n === 0) {
        const logRows = [[ca.id, null, studentId, 'SUBMIT', null, addMinutes(base, 0)]];
        let m = 10;

        for (const t of taskPlan) {
          logRows.push([ca.id, taskIds[t.office], t.officer.id, 'FINDING_RECORDED', 'NO_DUE', addMinutes(base, m)]);
          logRows.push([ca.id, taskIds[t.office], t.head.id, 'APPROVE', 'Approved.', addMinutes(base, m + 5)]);

          if (t.office === 'PROCTOR') { // last Phase 1 office: Phase 2 unlocks
            logRows.push([ca.id, taskIds.DEPARTMENT, t.head.id, 'STAGE_CHANGED', 'Phase 2 unlocked', addMinutes(base, m + 6)]);
          }

          m += 10;
        }

        for (const [clrId, taskId, actorId, type, remark, at] of logRows) {
          await conn.query(
            `INSERT INTO activity_logs (clearance_application_id, clearance_task_id, actor_id, type, remark, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [clrId, taskId, actorId, type, remark, at],
          );
        }
      }
    }

    // Notices (no natural unique key: seed only into an empty table)
    const [[{ nn }]] = await conn.query('SELECT COUNT(*) AS nn FROM notices');

    if (nn === 0) {
      for (const [title, message, publishedAt] of NOTICES) {
        await conn.query(
          'INSERT INTO notices (title, message, published_at) VALUES (?, ?, ?)',
          [title, message, publishedAt],
        );
      }
    }

    await conn.commit();

    console.log('Seed complete.');
    if (!IS_PROD) console.log(`  Demo password for every account: ${DEMO_PASSWORD}`);
    console.log(`  Students: ${STUDENTS.map((s) => s.login_id).join(', ')}`);
    console.log(`  Staff:    ${STAFF.map((s) => s[0]).join(', ')}`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
