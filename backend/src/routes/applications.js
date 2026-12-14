import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { transition, WorkflowError } from '../services/workflow.js';
import { submitApplication, resubmitApplication } from '../services/submission.js';
import { getClearanceState } from '../services/clearanceGate.js';
import { generateDraft } from '../services/documentGeneration.js';
import { streamDocumentPdf } from '../services/documentPdf.js';
import { handleApplicationUpload, UPLOAD_DIR } from '../middleware/upload.js';
import path from 'node:path';
import {
    getFormInit,
    listMine,
    listQueue,
    listCollected,
    listHistory,
    getApplicationDetail,
    loadViewable,
    listMyAttachments,
} from '../services/applicationQueries.js';
import { STAGE_RULES } from '../config/stageRules.js';

const router = Router();

function handleError(res, err) {
    if (err?.httpStatus) {
        return res.status(err.httpStatus).json({ message: err.message });
    }

    console.error(err);
    res.status(500).json({ message: 'Server error' });
}

router.post('/', requireAuth, requireRole('STUDENT'), handleApplicationUpload, async (req, res) => {
    try {
        const result = await submitApplication(req.user, req.body ?? {}, req.files ?? {});
        res.status(201).json(result);
    } catch (err) {
        handleError(res, err);
    }
});

router.get('/certificate-gate', requireAuth, requireRole('STUDENT'), async (req, res) => {
    try {
        res.json(await getClearanceState(pool, req.user.id));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

const toId = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
};

router.get('/form-init', requireAuth, requireRole('STUDENT'), async (req, res) => {
    try {
        res.json(await getFormInit(req.user, String(req.query.documentType ?? '')));
    } catch (err) {
        handleError(res, err);
    }
});

router.get('/mine', requireAuth, requireRole('STUDENT'), async (req, res) => {
    try {
        res.json(await listMine(req.user.id));
    } catch (err) {
        handleError(res, err);
    }
});

const STAFF_ROLES = [...new Set(Object.values(STAGE_RULES).map((r) => r.role))];

router.get('/queue', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
    try {
        res.json(await listQueue(req.user, {
            stage: req.query.stage ? String(req.query.stage) : undefined,
            documentType: req.query.documentType ? String(req.query.documentType) : undefined,
            waiting: req.query.waiting === '1',
        }));
    } catch (err) {
        handleError(res, err);
    }
});

// Applications this staff member has already acted on. Registered before /:id.
router.get('/history', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
    try {
        res.json(await listHistory(req.user, {
            documentType: req.query.documentType ? String(req.query.documentType) : undefined,
            from: req.query.from ? String(req.query.from) : undefined,
            to: req.query.to ? String(req.query.to) : undefined,
        }));
    } catch (err) {
        handleError(res, err);
    }
});

// Documents already handed over at the counter. Registered before /:id.
router.get('/collected', requireAuth, requireRole('COUNTER_OFFICER'), async (req, res) => {
    try {
        res.json(await listCollected({
            documentType: req.query.documentType ? String(req.query.documentType) : undefined,
            q: req.query.q ? String(req.query.q) : undefined,
        }));
    } catch (err) {
        handleError(res, err);
    }
});

// Student's own earlier uploads of one kind, for the "choose from previous submissions" picker.
router.get('/my-attachments', requireAuth, requireRole('STUDENT'), async (req, res) => {
    try {
        res.json(await listMyAttachments(req.user.id, String(req.query.kind ?? '')));
    } catch (err) {
        handleError(res, err);
    }
});

// Opens one of the student's own earlier files. Ownership is checked in the query itself.
router.get('/my-attachments/:attachmentId/file', requireAuth, requireRole('STUDENT'), async (req, res) => {
    const attachmentId = toId(req.params.attachmentId);

    if (!attachmentId) {
        return res.status(400).json({ message: 'Invalid id' });
    }

    try {
        const [rows] = await pool.execute(
            `SELECT att.storage_path, att.mime_type
             FROM attachments att
             JOIN applications a ON a.id = att.application_id
             WHERE att.id = ? AND a.student_id = ?`,
            [attachmentId, req.user.id],
        );

        if (!rows[0]) {
            return res.status(404).json({ message: 'File not found' });
        }

        const filePath = path.join(UPLOAD_DIR, path.basename(rows[0].storage_path));

        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.type(rows[0].mime_type);

        res.sendFile(filePath, (err) => {
            if (err && !res.headersSent) {
                res.status(404).json({ message: 'File not found' });
            }
        });
    } catch (err) {
        handleError(res, err);
    }
});

router.get('/:id', requireAuth, async (req, res) => {
    const id = toId(req.params.id);

    if (!id) {
        return res.status(400).json({ message: 'Invalid application id' });
    }

    try {
        res.json(await getApplicationDetail(req.user, id));
    } catch (err) {
        handleError(res, err);
    }
});

// Serves an uploaded file, only to people allowed to view the application (FR-3.14).
router.get('/:id/attachments/:attachmentId/file', requireAuth, async (req, res) => {
    const id = toId(req.params.id);
    const attachmentId = toId(req.params.attachmentId);

    if (!id || !attachmentId) {
        return res.status(400).json({ message: 'Invalid id' });
    }

    try {
        await loadViewable(req.user, id);

        const [rows] = await pool.execute(
            'SELECT storage_path, mime_type FROM attachments WHERE id = ? AND application_id = ?',
            [attachmentId, id],
        );

        if (!rows[0]) {
            return res.status(404).json({ message: 'File not found' });
        }

        // basename() strips any directory part, so a bad DB value can't escape the uploads folder.
        const filePath = path.join(UPLOAD_DIR, path.basename(rows[0].storage_path));

        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.type(rows[0].mime_type);

        res.sendFile(filePath, (err) => {
            if (err && !res.headersSent) {
                res.status(404).json({ message: 'File not found' });
            }
        });
    } catch (err) {
        handleError(res, err);
    }
});

// Checked before the upload middleware so a bad id can't leave orphan files behind.
const validId = (req, res, next) =>
    toId(req.params.id)
        ? next()
        : res.status(400).json({ message: 'Invalid application id' });

router.post(
    '/:id/resubmit',
    requireAuth,
    requireRole('STUDENT'),
    validId,
    handleApplicationUpload,
    async (req, res) => {
        try {
            res.json(
                await resubmitApplication(
                    req.user,
                    toId(req.params.id),
                    req.body ?? {},
                    req.files ?? {},
                ),
            );
        } catch (err) {
            handleError(res, err);
        }
    },
);

router.post(
    '/:id/generate',
    requireAuth,
    requireRole('DOC_GENERATION_OFFICER'),
    validId,
    async (req, res) => {
        try {
            res.json(await generateDraft(toId(req.params.id), req.user));
        } catch (err) {
            handleError(res, err);
        }
    },
);

// The generated draft as a PDF. Staff only; students never see drafts.
router.get('/:id/document', requireAuth, validId, async (req, res) => {
    try {
        const id = toId(req.params.id);

        await loadViewable(req.user, id);

        if (req.user.role === 'STUDENT') {
            return res.status(404).json({ message: 'Application not found' });
        }

        const [rows] = await pool.execute(
            `SELECT document_no AS documentNo, content, generated_at AS generatedAt
             FROM issued_documents
             WHERE application_id = ? AND generated_at IS NOT NULL`,
            [id],
        );

        if (!rows[0]) {
            return res.status(404).json({ message: 'No document has been generated yet' });
        }

        const content = typeof rows[0].content === 'string'
            ? JSON.parse(rows[0].content)
            : rows[0].content;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${rows[0].documentNo}.pdf"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');

        streamDocumentPdf(res, {
            documentNo: rows[0].documentNo,
            generatedAt: rows[0].generatedAt,
            content,
        });
    } catch (err) {
        handleError(res, err);
    }
});

router.post('/:id/actions', requireAuth, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ message: 'Invalid application id' });
    }

    try {
        const result = await transition(id, req.user, req.body ?? {});
        res.json(result);
    } catch (err) {
        if (err instanceof WorkflowError) {
            return res.status(err.httpStatus).json({ message: err.message });
        }

        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

export default router;