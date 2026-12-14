import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

export async function requireAuth(req, res, next) {
    try {
        const token = req.cookies.token;
        if (!token) return res.status(401).json({ message: 'Not logged in' });
        const { id } = jwt.verify(token, process.env.JWT_SECRET);
        const [rows] = await pool.query(
            `SELECT id, login_id, name, role, department_id, clearance_office, is_active
       FROM users WHERE id = ?`, [id]);
        const user = rows[0];
        if (!user || !user.is_active) return res.status(401).json({ message: 'Not logged in' });
        req.user = user;
        next();
    } catch {
        res.status(401).json({ message: 'Not logged in' });
    }
}

export const requireRole = (...roles) => (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Forbidden' });