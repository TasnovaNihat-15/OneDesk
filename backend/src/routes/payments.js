import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { parseFeeInput } from '../services/submission.js';
import { createAttempt, payAttempt } from '../services/paymentAttempts.js';

const router = Router();

const toId = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
};

function handleError(res, err) {
    if (err?.httpStatus) return res.status(err.httpStatus).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: 'Server error' });
}

router.post('/attempts', requireAuth, requireRole('STUDENT'), async (req, res) => {
    try {
        const body = req.body ?? {};
        const applicationId = body.applicationId ? toId(body.applicationId) : null;
        if (body.applicationId && !applicationId) {
            return res.status(400).json({ message: 'Invalid application id' });
        }

        res.status(201).json(await createAttempt(req.user.id, {
            feeInput: applicationId ? null : parseFeeInput(body),
            method: String(body.paymentMethod ?? ''),
            applicationId,
        }));
    } catch (err) { handleError(res, err); }
});

router.post('/attempts/:id/pay', requireAuth, requireRole('STUDENT'), async (req, res) => {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid payment id' });
    try {
        res.json(await payAttempt(req.user.id, id, req.body ?? {}));
    } catch (err) { handleError(res, err); }
});

export default router;