import { pool } from '../config/db.js';
import { getStageRule, REMARK_REQUIRED } from '../config/stageRules.js';
import { logActivity } from './activityLog.js';
import {
    COLLECTION_ID_METHODS, COLLECTION_RECEIVERS, NOMINEE_ONLY_ID_METHODS, isCollectionIdMethod,
} from '../config/collection.js';

export class WorkflowError extends Error {
    constructor(httpStatus, message) {
        super(message);
        this.httpStatus = httpStatus;
    }
}

const ACTION_TYPES = ['APPROVE', 'REJECT', 'SEND_BACK', 'EDIT_REQUEST'];

// The ONLY place that decides "may this user act here?".
// Super admin later = one extra condition at the top of this function.
function canActAt(user, rule, studentDepartmentId) {
    if (user.role !== rule.role) return false;
    if (rule.scope === 'DEPARTMENT' && user.department_id !== studentDepartmentId) return false;
    return true;
}

async function assertApproveRequirement(conn, applicationId, requirement) {
    if (requirement === 'VERIFIED') {
        const [rows] = await conn.execute(
            'SELECT 1 FROM issued_documents WHERE application_id = ? AND generated_at IS NOT NULL AND verified_at IS NOT NULL',
            [applicationId]
        );

        if (!rows[0]) throw new WorkflowError(409, 'This document has not been verified');
    } else if (requirement === 'SIGNED') {
        const [rows] = await conn.execute(
            'SELECT 1 FROM issued_documents WHERE application_id = ? AND generated_at IS NOT NULL AND verified_at IS NOT NULL AND signed_at IS NOT NULL',
            [applicationId]
        );

        if (!rows[0]) throw new WorkflowError(409, 'This document has not been signed');
    }
}

// What the counter officer must record at handover. Validated here, not in the browser.
// ctx = { studentName, nominee } comes from the application itself.
function parseCollection(input, ctx) {
    const c = input && typeof input === 'object' ? input : {};
    const receiver = typeof c.receiver === 'string' ? c.receiver : '';
    const method = typeof c.idMethod === 'string' ? c.idMethod : '';
    const surrendered = typeof c.surrenderedDocument === 'string' ? c.surrenderedDocument.trim() : '';

    if (!COLLECTION_RECEIVERS.includes(receiver)) throw new WorkflowError(400, 'Choose who is collecting the document');

    let name;
    if (receiver === 'NOMINEE') {
        name = typeof ctx.nominee?.name === 'string' ? ctx.nominee.name.trim() : '';
        if (!name) throw new WorkflowError(400, 'The student did not name a nominee for this application');
    } else {
        name = ctx.studentName;
    }

    if (!isCollectionIdMethod(method)) throw new WorkflowError(400, 'Choose how the receiver\'s identity was verified');
    if (receiver === 'STUDENT' && NOMINEE_ONLY_ID_METHODS.includes(method)) {
        throw new WorkflowError(400, `${COLLECTION_ID_METHODS[method]} is only for a nominee collecting on the student's behalf`);
    }
    if (surrendered.length > 150) throw new WorkflowError(400, 'Surrendered document is too long (max 150 characters)');

    return { name, type: receiver, method, surrendered: surrendered || null };
}

function collectionRemark(c, note) {
    const who = c.type === 'NOMINEE' ? `${c.name} (nominee)` : `${c.name} (student)`;
    const parts = [`Collected by ${who} (ID checked: ${COLLECTION_ID_METHODS[c.method]})`];
    if (c.surrendered) parts.push(`Surrendered: ${c.surrendered}`);
    if (note) parts.push(note);
    return parts.join('. ');
}

async function stampIssued(conn, applicationId, stamp, userId, remark, collection) {
    if (stamp === 'VERIFIED') {
        await conn.execute(
            'UPDATE issued_documents SET verified_by = ?, verified_at = NOW(), verification_notes = ? WHERE application_id = ?',
            [userId, remark || null, applicationId]
        );
    } else if (stamp === 'SIGNED') {
        await conn.execute(
            'UPDATE issued_documents SET signed_by = ?, signed_at = NOW() WHERE application_id = ?',
            [userId, applicationId]
        );
    } else if (stamp === 'COLLECTED') {
        // collection is null only for a Super Admin override, which has no receiver to record.
        await conn.execute(
            `UPDATE issued_documents
             SET delivered_by = ?, delivered_at = NOW(), collected_at = NOW(),
                 collected_by_name = ?, collected_by_type = ?, collected_id_method = ?, surrendered_document = ?
             WHERE application_id = ?`,
            [userId, collection?.name ?? null, collection?.type ?? null, collection?.method ?? null, collection?.surrendered ?? null, applicationId]
        );
    }
}

const OVERRIDE_LABEL = {
    APPROVE: 'Approved',
    REJECT: 'Rejected',
    SEND_BACK: 'Sent back',
    EDIT_REQUEST: 'Edit requested',
};

// asAdmin = Super Admin override: skips the role and scope check, works at any stage that is not
// final, may also REJECT anywhere, needs a remark for EVERY action and is logged as ADMIN_OVERRIDE.
// Only the admin route passes it, and it is double-checked against the user's role here.
export async function transition(applicationId, user, { type, remark, collection } = {}, { asAdmin = false } = {}) {
    // Cheap checks first, before taking a connection.
    if (asAdmin && user.role !== 'SUPER_ADMIN') {
        throw new WorkflowError(403, 'Only a super admin can override');
    }
    if (!ACTION_TYPES.includes(type)) {
        throw new WorkflowError(400, 'Invalid action type');
    }

    const cleanRemark = typeof remark === 'string' ? remark.trim() : '';
    if ((asAdmin || REMARK_REQUIRED.has(type)) && !cleanRemark) {
        throw new WorkflowError(400, asAdmin ? 'A remark is required for an override' : 'A remark is required for this action');
    }

    if (cleanRemark.length > 1000) {
        throw new WorkflowError(400, 'Remark is too long (max 1000 characters)');
    }

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        // Lock the row. A second officer clicking at the same moment waits here,
        // then re-reads the NEW stage and fails the checks below.
        const [rows] = await conn.execute(
            `SELECT id, student_id, status, current_stage, form_data
             FROM applications WHERE id = ? FOR UPDATE`,
            [applicationId]
        );

        const app = rows[0];

        if (!app) throw new WorkflowError(404, 'Application not found');

        const [stuRows] = await conn.execute(
            'SELECT department_id FROM students WHERE user_id = ?',
            [app.student_id]
        );

        const studentDepartmentId = stuRows[0]?.department_id;

        const rule = getStageRule(app.current_stage);
        let offered;
        if (asAdmin) {
            if (!rule) throw new WorkflowError(409, 'Application has no active stage');
            if (['REJECTED', 'COLLECTED'].includes(app.status)) {
                throw new WorkflowError(409, `Application is already ${app.status.toLowerCase()}`);
            }
            if (app.status === 'EDIT_REQUESTED') {
                // Waiting for the student. The admin can only end it.
                offered = ['REJECT'];
            } else if (app.status !== rule.requiredStatus) {
                throw new WorkflowError(409, `Application is ${app.status}, no action is possible right now`);
            } else {
                offered = [...new Set([...rule.actions, 'REJECT'])];
            }
        } else {
            if (!rule || !canActAt(user, rule, studentDepartmentId)) {
                throw new WorkflowError(403, 'You cannot act on this application at its current stage');
            }
            if (app.status !== rule.requiredStatus) {
                throw new WorkflowError(409, `Application is ${app.status}, no action is possible right now`);
            }
            offered = rule.actions;
        }
        if (!offered.includes(type)) {
            throw new WorkflowError(
                asAdmin && app.status === 'EDIT_REQUESTED' ? 409 : 400,
                asAdmin && app.status === 'EDIT_REQUESTED'
                    ? 'This application is waiting for the student to correct it. You can only reject it.'
                    : `${type} is not available at this stage`,
            );
        }

        if (type === 'APPROVE' && !asAdmin && rule.approveRequires && rule.approveRequires !== 'ISSUED_DOCUMENT') {
            await assertApproveRequirement(conn, applicationId, rule.approveRequires);
        }

        // Handover at the counter: who received it, how they were identified, what they gave back.
        let collected = null;
        if (type === 'APPROVE' && rule.approveStamp === 'COLLECTED' && !asAdmin) {
            const [who] = await conn.execute('SELECT name FROM users WHERE id = ?', [app.student_id]);
            const formData = typeof app.form_data === 'string' ? JSON.parse(app.form_data) : app.form_data;

            collected = parseCollection(collection, {
                studentName: who[0]?.name ?? '',
                nominee: formData?.nominee ?? null,
            });
        }

        if (type === 'APPROVE' && rule.approveRequires === 'ISSUED_DOCUMENT') {
            const [docs] = await conn.execute(
                'SELECT 1 FROM issued_documents WHERE application_id = ? AND generated_at IS NOT NULL',
                [applicationId]
            );

            if (!docs[0]) {
                throw new WorkflowError(409, 'Generate the document before approving');
            }
        }

        // Work out the result from the rules table.
        const fromStage = app.current_stage;
        let toStage = fromStage;
        let newStatus = app.status;
        let logType = type;

        if (type === 'APPROVE') {
            toStage = rule.approveTo ?? fromStage;
            newStatus = rule.approveStatus ?? app.status;
            logType = rule.approveLog ?? 'APPROVE';
        } else if (type === 'REJECT') {
            newStatus = 'REJECTED';
        } else if (type === 'EDIT_REQUEST') {
            newStatus = 'EDIT_REQUESTED'; // stage stays: resubmit resumes here
        } else if (type === 'SEND_BACK') {
            toStage = rule.sendBackTo; // server decides, never the client
        }
        if (asAdmin) logType = 'ADMIN_OVERRIDE';

        await conn.execute(
            'UPDATE applications SET status = ?, current_stage = ? WHERE id = ?',
            [newStatus, toStage, applicationId]
        );

        if (type === 'APPROVE' && rule.approveStamp) {
            await stampIssued(conn, applicationId, rule.approveStamp, user.id, cleanRemark, collected);
        }

        // A draft is valid for one pass through Generation only.
        if (
            (toStage === 'DOC_GENERATION' && fromStage !== toStage) ||
            (type === 'SEND_BACK' && fromStage === 'DOC_GENERATION')
        ) {
            await conn.execute(
                `UPDATE issued_documents
                 SET generated_at = NULL, verified_by = NULL, verified_at = NULL,
                     verification_notes = NULL, verification_checks = NULL, signed_by = NULL, signed_at = NULL
                 WHERE application_id = ?`,
                [applicationId]
            );
        }

        // Back into Verification (from Signing): the check starts again from scratch.
        if (toStage === 'DOC_VERIFICATION' && fromStage !== toStage) {
            await conn.execute(
                'UPDATE issued_documents SET verified_by = NULL, verified_at = NULL, verification_notes = NULL, verification_checks = NULL, signed_by = NULL, signed_at = NULL WHERE application_id = ?',
                [applicationId]
            );
        }

        // Approving at the Front Queue means the officer accepted the payment.
        // Record it, so the student no longer sees Timeout / Mismatch / Manual Review.
        if (type === 'APPROVE' && fromStage === 'SCRUTINY_FRONT') {
            const [pay] = await conn.execute(
                `SELECT id, verification_status FROM payments
                 WHERE application_id = ? ORDER BY id DESC LIMIT 1`,
                [applicationId]
            );

            if (pay[0] && pay[0].verification_status !== 'VERIFIED') {
                await conn.execute(
                    `UPDATE payments
                     SET verification_status = 'VERIFIED', verified_at = NOW()
                     WHERE id = ?`,
                    [pay[0].id]
                );

                await logActivity(conn, {
                    applicationId,
                    actorId: user.id,
                    type: 'PAYMENT_VERIFIED',
                    remark: `Payment confirmed manually by ${asAdmin ? 'Super Admin override' : 'Scrutiny'} (was ${pay[0].verification_status})`,
                });
            }
        }

        await logActivity(conn, {
            applicationId,
            actorId: user.id,
            type: logType,
            fromStage,
            toStage,
            remark: asAdmin
                ? `${OVERRIDE_LABEL[type]} (Super Admin override): ${cleanRemark}`
                : collected
                    ? collectionRemark(collected, cleanRemark)
                    : cleanRemark || null,
        });

        await conn.commit();

        return { id: applicationId, status: newStatus, currentStage: toStage };
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}