"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const mysql_1 = require("../db/mysql");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// POST /api/reports
router.post('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const { type, title, description, location, country, severity } = zod_1.z.object({
            type: zod_1.z.enum(['waste', 'air', 'water', 'noise', 'deforestation', 'other']),
            title: zod_1.z.string().min(1),
            description: zod_1.z.string().optional(),
            location: zod_1.z.string().optional(),
            country: zod_1.z.string().optional(),
            severity: zod_1.z.enum(['Low', 'Medium', 'High', 'Critical']).optional()
        }).parse(req.body);
        const user_id = req.user.id;
        const [result] = await (0, mysql_1.execute)('INSERT INTO reports (user_id, type, title, description, location, country, severity) VALUES (?, ?, ?, ?, ?, ?, ?)', [user_id, type, title, description, location, country, severity || 'Medium']);
        res.status(201).json({ id: Number(result.insertId) });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// GET /api/reports/recent?limit=5
router.get('/recent', auth_1.authMiddleware, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;
        const [reports] = await (0, mysql_1.query)(`SELECT r.*, u.display_name 
       FROM reports r 
       JOIN users u ON r.user_id = u.id 
       ORDER BY r.created_at DESC 
       LIMIT ?`, [limit]);
        res.json(reports);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});
// GET /api/reports/stats
router.get('/stats', auth_1.authMiddleware, async (req, res) => {
    try {
        const [stats] = await (0, mysql_1.query)(`
      SELECT 
        COUNT(*) as total_reports,
        COUNT(CASE WHEN status = 'Open' THEN 1 END) as open_issues,
        COUNT(CASE WHEN type = 'waste' THEN 1 END) as waste_reports
      FROM reports
    `);
        res.json(stats[0]);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});
// GET /api/reports/admin/reports?status=Open&page=1&limit=10
router.get('/admin/reports', auth_1.authMiddleware, async (req, res) => {
    try {
        // Check if admin
        const [adminUsers] = await (0, mysql_1.execute)('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        let whereClause = '1=1';
        const statusParams = [];
        const status = req.query.status;
        if (status) {
            whereClause += ' AND r.status = ?';
            statusParams.push(status);
        }
        const params = [...statusParams, limit, offset];
        const [reports] = await (0, mysql_1.execute)(`SELECT r.*, u.display_name FROM reports r JOIN users u ON r.user_id = u.id WHERE ${whereClause} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`, params);
        const countParams = [...statusParams];
        const [countRes] = await (0, mysql_1.execute)(`SELECT COUNT(*) as total FROM reports r WHERE ${whereClause}`, countParams);
        const total = Number(countRes[0].total);
        res.json({
            reports,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});
// PATCH /api/reports/admin/reports/:id
router.patch('/admin/reports/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { status } = zod_1.z.object({
            status: zod_1.z.enum(['Open', 'Investigating', 'Verified', 'Resolved'])
        }).parse(req.body);
        // Check admin
        const [adminUsers] = await (0, mysql_1.execute)('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        const [result] = await (0, mysql_1.execute)('UPDATE reports SET status = ? WHERE id = ?', [status, id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }
        res.json({ success: true });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=reports.js.map