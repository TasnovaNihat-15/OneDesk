import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const toIso = (v) => (v instanceof Date ? v.toISOString() : String(v).replace(' ', 'T'));

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = Number.parseInt(req.query.limit, 10);
    const limit = Number.isNaN(parsed) ? 50 : Math.min(Math.max(parsed, 1), 100);

    const [rows] = await pool.query(
      `SELECT n.id, n.title, n.message, n.published_at, u.name AS created_by
         FROM notices n
         LEFT JOIN users u ON u.id = n.created_by_id
        ORDER BY n.published_at DESC, n.id DESC
        LIMIT ?`,
      [limit],
    );

    res.json(
      rows.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        publishedAt: toIso(n.published_at),
        createdBy: n.created_by,
      })),
    );
  } catch (err) {
    next(err);
  }
});

export default router;
