import { randomUUID } from 'node:crypto';
import { pool } from '../config/db.js';
import { calculateFee } from '../config/fees.js';

export class PaymentError extends Error {
    constructor(message, httpStatus = 400) {
        super(message);
        this.httpStatus = httpStatus;
    }
}

const GATEWAY_METHODS = ['ONLINE_GATEWAY', 'MFS'];
const COMPLETED_VALID_MINUTES = 30;

// attempt status -> payments.verification_status
const TO_PAYMENT_STATUS = { SUCCESS: 'VERIFIED', TIMEOUT: 'TIMEOUT', MISMATCH: 'MISMATCH' };

// Everything that decides the fee, in one string. Same input => same string.
export function fingerprintOf({ documentType, certificateType, serviceTier, copies, semesterIds }) {
    const sems = [...semesterIds].map(Number).sort((a, b) => a - b).join(',');
    return `${documentType}|${certificateType ?? ''}|${serviceTier}|${copies}|${sems}`;
}

// Demo hook: with DEMO_PAYMENT=true the PIN picks the outcome. The client never sends an outcome.
const DEMO_OUTCOMES = { 1234: 'SUCCESS', '0000': 'FAILED', 9999: 'TIMEOUT', 5555: 'MISMATCH' };

function decideOutcome(pin) {
    if (process.env.DEMO_PAYMENT !== 'true') return 'SUCCESS';
    return DEMO_OUTCOMES[pin] ?? 'FAILED';
}

// feeInput comes from parseFeeInput() for a new application.
// For "Pay again" (applicationId set), the stored application decides everything instead.
export async function createAttempt(userId, { feeInput, method, applicationId = null }) {
    if (!GATEWAY_METHODS.includes(method)) throw new PaymentError('Select a payment method');

    let input = feeInput;

    if (applicationId) {
        const [apps] = await pool.execute(
            `SELECT document_type, certificate_type, service_tier, copies
             FROM applications
             WHERE id = ? AND student_id = ? AND status = 'EDIT_REQUESTED'`,
            [applicationId, userId],
        );
        if (!apps[0]) throw new PaymentError('Application not found', 404);

        const [sems] = await pool.execute(
            'SELECT semester_id FROM application_semesters WHERE application_id = ?',
            [applicationId],
        );

        input = {
            documentType: apps[0].document_type,
            certificateType: apps[0].certificate_type,
            serviceTier: apps[0].service_tier,
            copies: apps[0].copies,
            semesterIds: sems.map((s) => s.semester_id),
        };
    }

    const fee = calculateFee({
        documentType: input.documentType,
        certificateType: input.certificateType,
        serviceTier: input.serviceTier,
        copies: input.copies,
        semesterCount: input.semesterIds.length,
    });

    // The DB clock decides expiry everywhere, so server timezone can't break it.
    const [result] = await pool.execute(
        `INSERT INTO payment_attempts
         (student_id, application_id, method, amount, fee_fingerprint, expires_at)
         VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
        [userId, applicationId, method, fee.amount, fingerprintOf(input)],
    );

    return { attemptId: result.insertId, amount: fee.amount, method };
}

export async function payAttempt(userId, attemptId, { walletNo, pin }) {
    const wallet = String(walletNo ?? '').trim();
    const code = String(pin ?? '').trim();

    if (!/^01\d{9}$/.test(wallet)) throw new PaymentError('Enter a valid 11-digit wallet number');
    if (!/^\d{4,6}$/.test(code)) throw new PaymentError('Enter your PIN');

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            `SELECT id, status, expires_at < NOW() AS expired
             FROM payment_attempts
             WHERE id = ? AND student_id = ?
             FOR UPDATE`,
            [attemptId, userId],
        );

        if (!rows[0]) throw new PaymentError('Payment session not found', 404);
        if (rows[0].status !== 'CREATED') throw new PaymentError('This payment was already processed.', 409);
        if (rows[0].expired) throw new PaymentError('This payment session expired. Start again.', 409);

        const outcome = decideOutcome(code);
        const gatewayRef = outcome === 'FAILED'
            ? null
            : `MP-${randomUUID().slice(0, 10).toUpperCase()}`;

        // Wallet number and PIN are checked and thrown away. Never store them.
        await conn.execute(
            `UPDATE payment_attempts
             SET status = ?, gateway_ref = ?, completed_at = NOW()
             WHERE id = ?`,
            [outcome, gatewayRef, attemptId],
        );

        await conn.commit();
        return { status: outcome, gatewayRef };
    } catch (err) {
        await conn.rollback().catch(() => { });
        throw err;
    } finally {
        conn.release();
    }
}

// Called INSIDE the submit/resubmit transaction. Locks the attempt, checks it, returns what to store.
export async function consumeAttempt(conn, {
    attemptId, userId, method, applicationId = null, fingerprint, expectedAmount,
}) {
    const [rows] = await conn.execute(
        `SELECT id, method, amount, status, gateway_ref, application_id, fee_fingerprint,
                completed_at >= DATE_SUB(NOW(), INTERVAL ${COMPLETED_VALID_MINUTES} MINUTE) AS fresh
         FROM payment_attempts
         WHERE id = ? AND student_id = ?
         FOR UPDATE`,
        [attemptId, userId],
    );

    const a = rows[0];
    if (!a) throw new PaymentError('Payment not found. Pay again.', 404);
    if (!TO_PAYMENT_STATUS[a.status]) throw new PaymentError('Payment was not completed.', 402);
    if (!a.fresh) throw new PaymentError('This payment is too old. Pay again.', 409);
    if (a.method !== method) throw new PaymentError('Payment method does not match the payment.', 409);
    if ((a.application_id ?? null) !== (applicationId ?? null)) {
        throw new PaymentError('This payment belongs to a different application.', 409);
    }
    if (a.fee_fingerprint !== fingerprint || Number(a.amount) !== Number(expectedAmount)) {
        throw new PaymentError('Your application changed after payment. Pay again.', 409);
    }

    const [used] = await conn.execute('SELECT id FROM payments WHERE attempt_id = ?', [attemptId]);
    if (used[0]) throw new PaymentError('This payment was already used.', 409);

    return {
        attemptId: a.id,
        gatewayRef: a.gateway_ref,
        paymentStatus: TO_PAYMENT_STATUS[a.status],
    };
}