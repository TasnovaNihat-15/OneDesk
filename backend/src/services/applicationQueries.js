import { pool } from '../config/db.js';
import {
    FEE_RATES,
    FEE_UNIT,
    DELIVERY_DAYS,
    MAX_COPIES,
    WORKING_DAYS,
    addWorkingDays,
    toDateString,
    calculateFee,
} from '../config/fees.js';
import { ACTIVE_STATUSES, getAcademicSummary } from './submission.js';
import { getClearanceState } from './clearanceGate.js';
import { STAGE_RULES } from '../config/stageRules.js';

export class QueryError extends Error {
    constructor(message, httpStatus = 400) {
        super(message);
        this.httpStatus = httpStatus;
    }
}

const DOCUMENT_TYPES = ['TRANSCRIPT', 'CERTIFICATE', 'GRADE_SHEET'];

const TYPE_LABEL = {
    TRANSCRIPT: 'Transcript',
    CERTIFICATE: 'Certificate',
    GRADE_SHEET: 'Grade Sheet',
};

const AUDIT_STAGES = [
    'DEPT_HEAD',
    'CENTRAL_AUDIT',
    'DOC_GENERATION',
    'DOC_VERIFICATION',
];

// Staff who may open any document application (read-only). Dept Head is limited to its department.
const DOCUMENT_STAFF = [
    'SCRUTINY_OFFICER',
    'DOC_GENERATION_OFFICER',
    'DOC_VERIFICATION_OFFICER',
    'SIGNING_OFFICER',
    'COUNTER_OFFICER',
];

// attachments.kind -> multipart field name, for "choose from previous submissions"
const KIND_TO_FIELD = {
    CERTIFICATE_SCAN: 'certificateScan',
    GRADESHEET_SCAN: 'gradesheetScan',
    NOMINEE_PHOTO: 'nomineePhoto',
    NOMINEE_ID: 'nomineeId',
};

const semesterCode = (level) =>
    `${Math.ceil(level / 2)}/${level % 2 === 1 ? 1 : 2}`;

// ---------- who may view an application ----------

export function canView(user, app) {
    if (user.role === 'STUDENT') return app.student_id === user.id;
    if (user.role === 'SUPER_ADMIN') return true;
    if (user.role === 'DEPT_HEAD') {
        return app.studentDepartmentId === user.department_id;
    }
    return DOCUMENT_STAFF.includes(user.role);
}

// Not found and not allowed both give 404, so ids can't be probed.
export async function loadViewable(user, id) {
    const [rows] = await pool.execute(
        `SELECT a.*, s.department_id AS studentDepartmentId,
                s.session_year AS sessionYear,
                s.degree AS degree,
                s.current_semester AS currentSemester,
                u.name AS studentName,
                u.login_id AS registrationNo,
                d.code AS departmentCode
         FROM applications a
         JOIN students s ON s.user_id = a.student_id
         JOIN users u ON u.id = a.student_id
         JOIN departments d ON d.id = s.department_id
         WHERE a.id = ?`,
        [id],
    );

    if (!rows[0] || !canView(user, rows[0])) {
        throw new QueryError('Application not found', 404);
    }

    return rows[0];
}

// ---------- form-init: everything an apply page needs ----------

export async function getFormInit(user, documentType) {
    if (!DOCUMENT_TYPES.includes(documentType)) {
        throw new QueryError('Invalid document type', 400);
    }

    const [profiles] = await pool.execute(
        `SELECT u.name, u.email, u.login_id AS registrationNo,
                s.father_name AS fatherName,
                s.mother_name AS motherName,
                s.phone,
                s.nationality,
                s.present_address AS presentAddress,
                s.permanent_address AS permanentAddress,
                s.session_year AS sessionYear,
                s.degree,
                (s.photo_path IS NOT NULL) AS hasPhoto,
                (s.signature_path IS NOT NULL) AS hasSignature,
                d.code AS departmentCode,
                d.name AS departmentName,
                d.school
         FROM users u
         JOIN students s ON s.user_id = u.id
         JOIN departments d ON d.id = s.department_id
         WHERE u.id = ?`,
        [user.id],
    );

    if (!profiles[0]) {
        throw new QueryError('Student record not found', 403);
    }

    const profile = {
        ...profiles[0],
        hasPhoto: Boolean(profiles[0].hasPhoto),
        hasSignature: Boolean(profiles[0].hasSignature),
    };

    // A page-level reason the form can't be used. null means the form is open.
    let blocked = null;

    if (!profile.hasPhoto || !profile.hasSignature) {
        blocked = {
            code: 'PROFILE_INCOMPLETE',
            message: 'Your photo or signature is missing from your profile. Contact the Exam Office before applying.',
        };
    }

    if (!blocked && documentType === 'CERTIFICATE') {
        const clearance = await getClearanceState(pool, user.id);

        if (clearance.state !== 'CLEARED') {
            blocked = {
                code: 'CLEARANCE_REQUIRED',
                clearance,
            };
        }
    }

    if (!blocked && documentType !== 'GRADE_SHEET') {
        const [active] = await pool.query(
            `SELECT application_no
             FROM applications
             WHERE student_id = ?
               AND document_type = ?
               AND status IN (?)
             LIMIT 1`,
            [user.id, documentType, ACTIVE_STATUSES],
        );

        if (active[0]) {
            blocked = {
                code: 'ACTIVE_APPLICATION',
                applicationNo: active[0].application_no,
                message: `You already have an active ${TYPE_LABEL[documentType]} application (${active[0].application_no}). Wait until it is completed or rejected before applying again.`,
            };
        }
    }

    let semesters = [];

    if (documentType === 'GRADE_SHEET') {
        const [rows] = await pool.execute(
            `SELECT sem.id, sem.level, sem.name,
                    ss.is_result_finalized AS finalized,
                    EXISTS (
                        SELECT 1
                        FROM application_semesters x
                        JOIN applications a ON a.id = x.application_id
                        WHERE a.student_id = ss.student_id
                          AND a.status <> 'REJECTED'
                          AND x.semester_id = sem.id
                    ) AS taken
             FROM student_semesters ss
             JOIN semesters sem ON sem.id = ss.semester_id
             WHERE ss.student_id = ?
             ORDER BY sem.level`,
            [user.id],
        );

        semesters = rows.map((r) => ({
            id: r.id,
            name: r.name,
            code: semesterCode(r.level),
            sessionName: profile.sessionYear,
            finalized: Boolean(r.finalized),
            taken: Boolean(r.taken),
        }));
    }

    // Latest earlier upload per field, for "choose from previous submissions".
    const [prev] = await pool.execute(
        `SELECT att.id, att.kind, att.file_name AS fileName
         FROM attachments att
         JOIN applications a ON a.id = att.application_id
         WHERE a.student_id = ?
         ORDER BY att.id DESC`,
        [user.id],
    );

    const previous = {};

    for (const row of prev) {
        const field = KIND_TO_FIELD[row.kind];

        if (field && !previous[field]) {
            previous[field] = {
                id: row.id,
                fileName: row.fileName,
            };
        }
    }

    let academic = null;
    let deliveryDates = null;

    if (documentType === 'CERTIFICATE') {
        academic = await getAcademicSummary(pool, user.id);

        deliveryDates = Object.fromEntries(
            ['REGULAR', 'URGENT'].map((t) => [
                t,
                toDateString(
                    addWorkingDays(
                        new Date(),
                        WORKING_DAYS.CERTIFICATE[t],
                    ),
                ),
            ]),
        );
    }

    return {
        documentType,
        profile,
        blocked,
        semesters,
        previous,
        academic,
        pricing: {
            unit: FEE_UNIT[documentType],
            rates: FEE_RATES[documentType],
            maxCopies: MAX_COPIES,
            deliveryDays: DELIVERY_DAYS[documentType] ?? null,
            deliveryDates,
        },
    };
}

// Past uploads of one kind, newest first, for the "choose from previous submissions" picker.
// Filters by the logged-in student's id, never by anything the client sends.
export async function listMyAttachments(userId, kind) {
    if (!KIND_TO_FIELD[kind]) {
        throw new QueryError('Invalid attachment kind', 400);
    }

    const [rows] = await pool.execute(
        `SELECT MAX(att.id) AS id,
                att.file_name AS fileName,
                MAX(att.uploaded_at) AS uploadedAt
         FROM attachments att
         JOIN applications a ON a.id = att.application_id
         WHERE a.student_id = ?
           AND att.kind = ?
         GROUP BY att.storage_path, att.file_name
         ORDER BY MAX(att.id) DESC
         LIMIT 10`,
        [userId, kind],
    );

    return rows;
}

// ---------- the student's own list ----------

export async function listMine(userId) {
    const [apps] = await pool.execute(
        `SELECT a.id,
                a.application_no AS applicationNo,
                a.document_type AS documentType,
                a.certificate_type AS certificateType,
                a.service_tier AS serviceTier,
                a.copies,
                a.status,
                a.current_stage AS currentStage,
                a.submitted_at AS submittedAt,
                a.expected_delivery_date AS expectedDeliveryDate,
                p.amount,
                p.verification_status AS paymentStatus
         FROM applications a
         LEFT JOIN payments p
            ON p.id = (
                SELECT MAX(id)
                FROM payments
                WHERE application_id = a.id
            )
         WHERE a.student_id = ?
         ORDER BY a.id DESC`,
        [userId],
    );

    if (apps.length === 0) return [];

    const [sems] = await pool.query(
        `SELECT x.application_id AS applicationId, sem.name
         FROM application_semesters x
         JOIN semesters sem ON sem.id = x.semester_id
         WHERE x.application_id IN (?)
         ORDER BY sem.level`,
        [apps.map((a) => a.id)],
    );

    const byApp = new Map();

    for (const s of sems) {
        if (!byApp.has(s.applicationId)) {
            byApp.set(s.applicationId, []);
        }

        byApp.get(s.applicationId).push(s.name);
    }

    return apps.map((a) => ({
        ...a,
        amount: a.amount == null ? null : Number(a.amount),
        semesters: byApp.get(a.id) ?? [],
    }));
}

// Same rules the workflow engine enforces. An empty list means "no action available".
function getAllowedActions(user, app) {
    const rule = STAGE_RULES[app.current_stage];

    if (!rule) return [];
    if (user.role !== rule.role) return [];
    if (app.status !== rule.requiredStatus) return [];

    if (
        rule.scope === 'DEPARTMENT'
        && app.studentDepartmentId !== user.department_id
    ) {
        return [];
    }

    return rule.actions;
}

function expectedFeeOf(app, semesterCount) {
    try {
        return calculateFee({
            documentType: app.document_type,
            certificateType: app.certificate_type,
            serviceTier: app.service_tier,
            copies: app.copies,
            semesterCount,
        }).amount;
    } catch {
        return null; // a bad row must not break the whole detail page
    }
}

// ---------- one application: details + timeline (+ result records for audit stages) ----------

export async function getApplicationDetail(user, id) {
    const app = await loadViewable(user, id);
    const isStudent = user.role === 'STUDENT';

    const [attachments] = await pool.execute(
        `SELECT id, label, kind,
                file_name AS fileName,
                mime_type AS mimeType,
                uploaded_at AS uploadedAt
         FROM attachments
         WHERE application_id = ?
         ORDER BY id`,
        [id],
    );

    const [payments] = await pool.execute(
        `SELECT id, method, amount, txn_id AS txnId,
                verification_status AS verificationStatus,
                verified_at AS verifiedAt,
                challan_branch AS challanBranch,
                challan_scroll_no AS challanScrollNo,
                challan_deposit_date AS challanDepositDate
         FROM payments
         WHERE application_id = ?
         ORDER BY id`,
        [id],
    );

    const [semesters] = await pool.execute(
        `SELECT sem.id, sem.name
         FROM application_semesters x
         JOIN semesters sem ON sem.id = x.semester_id
         WHERE x.application_id = ?
         ORDER BY sem.level`,
        [id],
    );

    const [logs] = await pool.execute(
        `SELECT l.id, l.type,
                l.from_stage AS fromStage,
                l.to_stage AS toStage,
                l.remark,
                l.created_at AS createdAt,
                u.name AS actorName,
                u.role AS actorRole
         FROM activity_logs l
         JOIN users u ON u.id = l.actor_id
         WHERE l.application_id = ?
         ORDER BY l.id`,
        [id],
    );

    // Internal send-back remarks are staff-only.
    const reopened = new Map(); // stage -> 'RETURN' | 'CORRECTION'
    const timeline = logs.map((l) => {
        let afterReturn = null;
        if (l.type === 'SEND_BACK' && l.toStage) reopened.set(l.toStage, 'RETURN');
        else if (l.type === 'EDIT_REQUEST') reopened.set(l.fromStage, 'CORRECTION');
        else if (l.type === 'APPROVE' && reopened.has(l.fromStage)) {
            afterReturn = reopened.get(l.fromStage);
            reopened.delete(l.fromStage);
        }
        const entry = isStudent && l.type === 'SEND_BACK' ? { ...l, remark: null } : l;
        return { ...entry, afterReturn: isStudent ? null : afterReturn };
    });

    let records = null;

    if (!isStudent && AUDIT_STAGES.includes(app.current_stage)) {
        const params = [app.student_id];
        let scope = '';

        if (app.document_type === 'GRADE_SHEET') {
            scope = 'AND ss.semester_id IN (?)';
            params.push(semesters.map((s) => s.id));
        }

        const [rows] = await pool.query(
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

        const bySem = new Map();

        for (const r of rows) {
            if (!bySem.has(r.semesterId)) {
                bySem.set(r.semesterId, {
                    semesterId: r.semesterId,
                    semesterName: r.semesterName,
                    gpa: r.gpa == null ? null : Number(r.gpa),
                    finalized: Boolean(r.finalized),
                    courses: [],
                });
            }

            if (r.courseCode) {
                bySem.get(r.semesterId).courses.push({
                    courseCode: r.courseCode,
                    courseTitle: r.courseTitle,
                    credits: Number(r.credits),
                    grade: r.grade,
                    gradePoint: Number(r.gradePoint),
                });
            }
        }

        records = [...bySem.values()];
    }

    let generatedDocument = null;
    let documentTrail = null;

    if (!isStudent) {
        const [docs] = await pool.execute(
            `SELECT d.document_no AS documentNo, d.content,
                    d.generated_at AS generatedAt,
                    u.name AS generatedByName,
                    d.verified_at AS verifiedAt, vu.name AS verifiedByName,
                    d.signed_at AS signedAt, su.name AS signedByName,
                    d.collected_at AS collectedAt, d.collected_by_name AS collectedByName,
                    d.collected_by_type AS collectedByType,
                    d.collected_id_method AS collectedIdMethod,
                    d.surrendered_document AS surrenderedDocument,
                    du.name AS deliveredByName
             FROM issued_documents d
             LEFT JOIN users u ON u.id = d.generated_by
             LEFT JOIN users vu ON vu.id = d.verified_by
             LEFT JOIN users su ON su.id = d.signed_by
             LEFT JOIN users du ON du.id = d.delivered_by
             WHERE d.application_id = ? AND d.generated_at IS NOT NULL`,
            [id],
        );

        if (docs[0]) {
            const {
                verifiedAt, verifiedByName, signedAt, signedByName, collectedAt, collectedByName,
                collectedByType, collectedIdMethod, surrenderedDocument, deliveredByName, ...draft
            } = docs[0];

            generatedDocument = {
                ...draft,
                content: typeof draft.content === 'string'
                    ? JSON.parse(draft.content)
                    : draft.content,
            };

            // Who verified, signed and handed over the document, and when. Staff only.
            documentTrail = {
                verifiedAt, verifiedByName, signedAt, signedByName,
                collectedAt, collectedByName, collectedByType, collectedIdMethod, surrenderedDocument, deliveredByName,
            };
        }
    }

    return {
        id: app.id,
        applicationNo: app.application_no,
        documentType: app.document_type,
        certificateType: app.certificate_type,
        serviceTier: app.service_tier,
        copies: app.copies,
        expectedFee: expectedFeeOf(app, semesters.length),
        status: app.status,
        currentStage: app.current_stage,
        allowedActions: getAllowedActions(user, app),
        submittedAt: app.submitted_at,
        expectedDeliveryDate: app.expected_delivery_date,

        student: {
            name: app.studentName,
            registrationNo: app.registrationNo,
            departmentCode: app.departmentCode,
            sessionYear: app.sessionYear,
            degree: app.degree,
            currentSemester: app.currentSemester,
        },

        formData: app.form_data,
        semesters,
        attachments,
        payments: payments.map((p) => ({
            ...p,
            amount: Number(p.amount),
        })),
        timeline,
        records,
        generatedDocument,
        documentTrail,
    };
}

// ---------- staff queue: what the logged-in role can act on right now ----------

// Stages and statuses come straight from STAGE_RULES, the same table the workflow
// engine uses, so the queue and the engine can't disagree.
export async function listQueue(user, filters = {}) {
    let stages = Object.entries(STAGE_RULES)
        .filter(([, rule]) => rule.role === user.role)
        .map(([stage]) => stage);

    if (filters.stage) {
        if (!stages.includes(filters.stage)) {
            throw new QueryError('That stage is not yours', 403);
        }

        stages = [filters.stage];
    }

    if (
        filters.documentType
        && !DOCUMENT_TYPES.includes(filters.documentType)
    ) {
        throw new QueryError('Invalid document type', 400);
    }

    const queues = [];

    for (const stage of stages) {
        const rule = STAGE_RULES[stage];
        const params = [stage, filters.waiting ? 'EDIT_REQUESTED' : rule.requiredStatus];
        let extra = '';

        if (rule.scope === 'DEPARTMENT') {
            // Dept Head: own department only
            extra += ' AND s.department_id = ?';
            params.push(user.department_id);
        }

        if (filters.documentType) {
            extra += ' AND a.document_type = ?';
            params.push(filters.documentType);
        }

        const [rows] = await pool.execute(
            `SELECT a.id,
                    a.application_no AS applicationNo,
                    a.document_type AS documentType,
                    a.certificate_type AS certificateType,
                    a.service_tier AS serviceTier,
                    a.copies,
                    a.status,
                    a.current_stage AS currentStage,
                    a.submitted_at AS submittedAt,
                    a.updated_at AS updatedAt,
                    u.name AS studentName,
                    u.login_id AS registrationNo,
                    d.code AS departmentCode,
                    p.amount,
                    p.method AS paymentMethod,
                    p.verification_status AS paymentStatus,
                    EXISTS (
                        SELECT 1 FROM issued_documents idoc
                        WHERE idoc.application_id = a.id AND idoc.generated_at IS NOT NULL
                    ) AS hasDraft,
                    (SELECT idoc.signed_at FROM issued_documents idoc
                     WHERE idoc.application_id = a.id) AS signedAt,
                    (SELECT l.type FROM activity_logs l
                     WHERE l.application_id = a.id ORDER BY l.id DESC LIMIT 1) AS lastType,
                    EXISTS (
                        SELECT 1 FROM activity_logs l
                        WHERE l.application_id = a.id
                          AND l.type IN ('SEND_BACK', 'EDIT_REQUEST')
                          AND l.from_stage = a.current_stage
                    ) AS reviewedBefore
             FROM applications a
             JOIN students s ON s.user_id = a.student_id
             JOIN users u ON u.id = a.student_id
             JOIN departments d ON d.id = s.department_id
             LEFT JOIN payments p
                ON p.id = (
                    SELECT MAX(id)
                    FROM payments
                    WHERE application_id = a.id
                )
             WHERE a.current_stage = ?
               AND a.status = ?${extra}
             ORDER BY (a.service_tier = 'URGENT') DESC, a.id`,
            params,
        );

        const names = new Map();

        if (rows.length) {
            const [sems] = await pool.query(
                `SELECT x.application_id AS applicationId, sem.name
                 FROM application_semesters x
                 JOIN semesters sem ON sem.id = x.semester_id
                 WHERE x.application_id IN (?)
                 ORDER BY sem.level`,
                [rows.map((r) => r.id)],
            );

            for (const s of sems) {
                if (!names.has(s.applicationId)) {
                    names.set(s.applicationId, []);
                }

                names.get(s.applicationId).push(s.name);
            }
        }

        queues.push({
            stage,
            actions: rule.actions,
            applications: rows.map((r) => ({
                ...r,
                amount: r.amount == null ? null : Number(r.amount),
                semesters: names.get(r.id) ?? [],
                hasDraft: Boolean(r.hasDraft),
                flag: r.lastType === 'SEND_BACK' ? 'RETURNED'
                    : r.lastType === 'RESUBMIT' ? 'RESUBMITTED'
                        : r.lastType === 'EDIT_REQUEST' ? 'AWAITING_STUDENT'
                            : r.reviewedBefore ? 'RE_REVIEW'
                                : null,
            })),
        });
    }

    return { queues };
}

// ---------- Delivery Counter: documents already handed over ----------

// Newest first. Counter officers only (the route checks the role).
export async function listCollected({ documentType, q } = {}) {
    if (documentType && !DOCUMENT_TYPES.includes(documentType)) {
        throw new QueryError('Invalid document type', 400);
    }

    const where = [`a.status = 'COLLECTED'`];
    const params = [];

    if (documentType) {
        where.push('a.document_type = ?');
        params.push(documentType);
    }

    const search = typeof q === 'string' ? q.trim() : '';

    if (search) {
        where.push('(a.application_no LIKE ? OR u.name LIKE ? OR u.login_id LIKE ? OR d.collected_by_name LIKE ?)');
        params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [rows] = await pool.query(
        `SELECT a.id,
                a.application_no AS applicationNo,
                a.document_type AS documentType,
                a.certificate_type AS certificateType,
                a.service_tier AS serviceTier,
                u.name AS studentName,
                u.login_id AS registrationNo,
                dep.code AS departmentCode,
                d.document_no AS documentNo,
                d.collected_at AS collectedAt,
                d.collected_by_name AS collectedByName,
                d.collected_by_type AS collectedByType,
                d.collected_id_method AS collectedIdMethod,
                d.surrendered_document AS surrenderedDocument,
                du.name AS deliveredByName
         FROM applications a
         JOIN students s ON s.user_id = a.student_id
         JOIN users u ON u.id = a.student_id
         JOIN departments dep ON dep.id = s.department_id
         LEFT JOIN issued_documents d ON d.application_id = a.id
         LEFT JOIN users du ON du.id = d.delivered_by
         WHERE ${where.join(' AND ')}
         ORDER BY COALESCE(d.collected_at, a.updated_at) DESC, a.id DESC
         LIMIT 200`,
        params,
    );

    return { collected: rows };
}
// ---------- staff history: applications this person has acted on ----------

const HISTORY_ACTIONS = ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST', 'COLLECTED'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// One row per application: the latest action by this user. Built from the activity log,
// so it can't disagree with what actually happened.
export async function listHistory(user, { documentType, from, to } = {}) {
    if (documentType && !DOCUMENT_TYPES.includes(documentType)) {
        throw new QueryError('Invalid document type', 400);
    }

    if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
        throw new QueryError('Dates must look like 2026-12-31', 400);
    }

    const where = [];
    const params = [user.id, HISTORY_ACTIONS];

    if (documentType) {
        where.push('a.document_type = ?');
        params.push(documentType);
    }

    if (from) {
        where.push('l.created_at >= ?');
        params.push(from);
    }

    if (to) {
        where.push('l.created_at < DATE_ADD(?, INTERVAL 1 DAY)');
        params.push(to);
    }

    const [rows] = await pool.query(
        `SELECT a.id,
                a.application_no AS applicationNo,
                a.document_type AS documentType,
                a.certificate_type AS certificateType,
                a.service_tier AS serviceTier,
                a.status,
                a.current_stage AS currentStage,
                u.name AS studentName,
                u.login_id AS registrationNo,
                d.code AS departmentCode,
                l.type AS myAction,
                l.from_stage AS myStage,
                l.remark AS myRemark,
                l.created_at AS actedAt
         FROM activity_logs l
         JOIN applications a ON a.id = l.application_id
         JOIN students s ON s.user_id = a.student_id
         JOIN users u ON u.id = a.student_id
         JOIN departments d ON d.id = s.department_id
         WHERE l.id IN (
                SELECT MAX(id)
                FROM activity_logs
                WHERE actor_id = ?
                  AND application_id IS NOT NULL
                  AND type IN (?)
                GROUP BY application_id
           )
           ${where.length ? 'AND ' + where.join(' AND ') : ''}
         ORDER BY l.id DESC
         LIMIT 200`,
        params,
    );

    return { history: rows };
}
