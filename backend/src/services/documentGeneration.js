import { pool } from '../config/db.js';
import { getStageRule } from '../config/stageRules.js';
import { WorkflowError } from './workflow.js';

const parseJson = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

// Stores (or refreshes) the draft of an application sitting at DOC_GENERATION.
// The draft is a snapshot of the verified records, kept as JSON until PDF generation exists.
export async function generateDraft(applicationId, user) {
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            `SELECT id, student_id, document_type, certificate_type, service_tier,
                    copies, status, current_stage, form_data
             FROM applications WHERE id = ? FOR UPDATE`,
            [applicationId],
        );
        const app = rows[0];

        if (!app) throw new WorkflowError(404, 'Application not found');

        const rule = getStageRule(app.current_stage);

        if (!rule || rule.role !== user.role) {
            throw new WorkflowError(403, 'You cannot act on this application at its current stage');
        }
        if (app.status !== rule.requiredStatus) {
            throw new WorkflowError(409, `Application is ${app.status}, no action is possible right now`);
        }

        const [students] = await conn.execute(
            `SELECT u.name, u.login_id AS registrationNo,
                    s.father_name AS fatherName,
                    s.mother_name AS motherName,
                    s.session_year AS sessionYear,
                    s.degree,
                    d.code AS departmentCode,
                    d.name AS departmentName,
                    d.school
             FROM students s
             JOIN users u ON u.id = s.user_id
             JOIN departments d ON d.id = s.department_id
             WHERE s.user_id = ?`,
            [app.student_id],
        );

        if (!students[0]) throw new WorkflowError(409, 'Student record not found');

        // A Grade Sheet covers only the semesters on the application.
        const params = [app.student_id];
        let scope = '';

        if (app.document_type === 'GRADE_SHEET') {
            scope = `AND ss.semester_id IN (
                        SELECT semester_id FROM application_semesters WHERE application_id = ?
                     )`;
            params.push(applicationId);
        }

        const [records] = await conn.execute(
            `SELECT sem.id AS semesterId,
                    sem.name AS semesterName,
                    ss.gpa,
                    ss.is_result_finalized AS finalized,
                    r.course_code AS courseCode,
                    r.course_title AS courseTitle,
                    r.credits,
                    r.grade,
                    r.grade_point AS gradePoint
             FROM student_semesters ss
             JOIN semesters sem ON sem.id = ss.semester_id
             LEFT JOIN results r ON r.student_semester_id = ss.id
             WHERE ss.student_id = ? ${scope}
             ORDER BY sem.level, r.course_code`,
            params,
        );

        const bySemester = new Map();

        for (const r of records) {
            if (!bySemester.has(r.semesterId)) {
                bySemester.set(r.semesterId, {
                    name: r.semesterName,
                    gpa: r.gpa == null ? null : Number(r.gpa),
                    finalized: Boolean(r.finalized),
                    courses: [],
                });
            }

            if (r.courseCode) {
                bySemester.get(r.semesterId).courses.push({
                    courseCode: r.courseCode,
                    courseTitle: r.courseTitle,
                    credits: Number(r.credits),
                    grade: r.grade,
                    gradePoint: Number(r.gradePoint),
                });
            }
        }

        const formData = app.form_data ? parseJson(app.form_data) : null;

        const content = JSON.stringify({
            documentType: app.document_type,
            certificateType: app.certificate_type ?? null,
            serviceTier: app.service_tier,
            copies: app.copies,
            student: students[0],
            certificate: formData?.certificate ?? null,
            semesters: [...bySemester.values()],
        });

        const documentNo = `GD-${new Date().getFullYear()}-${String(applicationId).padStart(4, '0')}`;

        // Regenerating refreshes the draft and clears any later verification or signing marks.
        await conn.execute(
            `INSERT INTO issued_documents (application_id, document_no, content, generated_by, generated_at)
             VALUES (?, ?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE
                content = VALUES(content),
                generated_by = VALUES(generated_by),
                generated_at = NOW(),
                verified_by = NULL,
                verified_at = NULL,
                verification_notes = NULL,
                verification_checks = NULL,
                signed_by = NULL,
                signed_at = NULL`,
            [applicationId, documentNo, content, user.id],
        );

        await conn.commit();

        return { applicationId, documentNo };
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}
