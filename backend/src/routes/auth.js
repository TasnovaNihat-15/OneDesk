import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { z } from 'zod';
import { clearFailures, lockRemainingMs, recordFailure } from '../middleware/loginLimiter.js';

function sendLocked(res, waitMs) {
    res.set('Retry-After', String(Math.ceil(waitMs / 1000)));
    return res.status(429).json({
        message: `Too many failed attempts. Try again in ${Math.ceil(waitMs / 60000)} minute(s).`,
    });
}

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('dummy', 10);

// Secure only in production. Lax is enough because Vercel proxies /api, so the cookie is first-party.
const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
};

async function getProfile(userId) {
    const [rows] = await pool.query(
        `SELECT u.id, u.login_id, u.name, u.email, u.role, u.designation,
            u.department_id, u.clearance_office,
            d.code AS department_code, d.name AS department_name,
            s.session_year, s.current_semester, s.phone
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN students s ON s.user_id = u.id
     WHERE u.id = ?`, [userId]);
    const r = rows[0];
    return {
        id: r.id, loginId: r.login_id, name: r.name, email: r.email, role: r.role,
        designation: r.designation, departmentId: r.department_id,
        departmentCode: r.department_code, departmentName: r.department_name,
        clearanceOffice: r.clearance_office,
        session: r.session_year, semester: r.current_semester, phone: r.phone,
    };
}

router.post('/login', async (req, res, next) => {
    try {
        const { loginId, password } = req.body;
        // Strings only. An object here would be expanded by mysql2 into SQL.
        if (typeof loginId !== 'string' || typeof password !== 'string'
            || !loginId || !password || password.length > 200) {
            return res.status(400).json({ message: 'Missing fields' });
        }

        const wait = lockRemainingMs(loginId);
        if (wait > 0) return sendLocked(res, wait);
        const [rows] = await pool.query('SELECT * FROM users WHERE login_id = ?', [loginId]);
        const user = rows[0];
        const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
        if (!user || !user.is_active || !ok) {
            recordFailure(loginId);
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        clearFailures(loginId);

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.cookie('token', token, { ...COOKIE_OPTIONS, maxAge: 8 * 60 * 60 * 1000 });
        res.json(await getProfile(user.id));
    } catch (e) { next(e); }
});

router.post('/logout', (_req, res) => { res.clearCookie('token', COOKIE_OPTIONS); res.json({ ok: true }); });

router.get('/me', requireAuth, async (req, res, next) => {
    try { res.json(await getProfile(req.user.id)); } catch (e) { next(e); }
});

const passwordSchema = z.object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    newPassword: z
        .string()
        .min(8, 'New password must be at least 8 characters')
        .max(72, 'New password is too long (max 72 characters)'),
});

router.post('/change-password', requireAuth, async (req, res, next) => {
    try {
        const parsed = passwordSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues[0].message });
        }

        const { currentPassword, newPassword } = parsed.data;

        if (currentPassword === newPassword) {
            return res.status(400).json({ message: 'New password must be different from the current one' });
        }

        // Wrong current passwords count too, so a stolen session cannot guess the password.
        const lockKey = `password:${req.user.id}`;
        const wait = lockRemainingMs(lockKey);
        if (wait > 0) return sendLocked(res, wait);

        const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
        const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);

        if (!ok) {
            recordFailure(lockKey);
            return res.status(400).json({ message: 'Current password is incorrect' });
        }

        const hash = await bcrypt.hash(newPassword, 10);
        await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
        clearFailures(lockKey);

        res.json({ ok: true });
    } catch (e) { next(e); }
});

export default router;