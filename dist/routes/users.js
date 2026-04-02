"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const mysql_1 = require("../db/mysql");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// GET /api/users/me
router.get('/me', auth_1.authMiddleware, async (req, res) => {
    try {
        const user_id = req.user.id;
        const [users] = await (0, mysql_1.execute)(`SELECT id, email, display_name, role, country, created_at FROM users WHERE id = ?`, [user_id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(users[0]);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});
// GET /api/users/admin/users?page=1&limit=20
router.get('/admin/users', auth_1.authMiddleware, async (req, res) => {
    try {
        // Check if admin
        const [adminUsers] = await (0, mysql_1.execute)('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const [users] = await (0, mysql_1.execute)(`SELECT id, email, display_name, role, country, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`, [limit, offset]);
        const [countRes] = await (0, mysql_1.execute)(`SELECT COUNT(*) as total FROM users`);
        const total = Number(countRes[0].total);
        res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map