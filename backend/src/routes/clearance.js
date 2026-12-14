import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
    ClearanceError,
    submitClearance,
    actOnTask,
    resubmitClearance,
} from '../services/clearance.js';
import { listMine, getClearance, listQueue, listStaffHistory } from '../services/clearanceQueries.js';

const router = Router();

const CLEARANCE_STAFF = ['CLEARANCE_OFFICER', 'CLEARANCE_HEAD', 'DEPT_CLEARANCE_OFFICER', 'DEPT_HEAD'];

// Runs a handler and turns ClearanceError into its HTTP status. Anything else is a 500.
const handle = (fn) => async (req, res) => {
    try {
        await fn(req, res);
    } catch (err) {
        if (err instanceof ClearanceError) {
            return res.status(err.httpStatus).json({ message: err.message });
        }
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

const parseId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// Student applies for clearance.
router.post('/', requireAuth, requireRole('STUDENT'), handle(async (req, res) => {
    res.status(201).json(await submitClearance(req.user));
}));

// Student: my clearance applications.
router.get('/mine', requireAuth, requireRole('STUDENT'), handle(async (req, res) => {
    res.json(await listMine(req.user));
}));

// Staff: their queue, scoped from the logged-in user (office or department), never from the request.
router.get('/queue', requireAuth, requireRole(...CLEARANCE_STAFF), handle(async (req, res) => {
    res.json(await listQueue(req.user));
}));

// Staff: every clearance action they have recorded.
router.get('/history', requireAuth, requireRole(...CLEARANCE_STAFF), handle(async (req, res) => {
    res.json(await listStaffHistory(req.user));
}));

// Staff: act on a task. Body: { type, remark?, finding?, dueAmount?, dueReason? }
router.post('/tasks/:id/actions', requireAuth, requireRole(...CLEARANCE_STAFF), handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid task id' });
    res.json(await actOnTask(id, req.user, req.body ?? {}));
}));

// Details, tasks and timeline. The service decides who may see which clearance.
router.get('/:id', requireAuth, handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid clearance id' });
    res.json(await getClearance(id, req.user));
}));

// Student resubmits after an edit request. Body: { remark? }
router.patch('/:id', requireAuth, requireRole('STUDENT'), handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid clearance id' });
    res.json(await resubmitClearance(id, req.user, req.body ?? {}));
}));

export default router;
