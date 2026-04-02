"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const mysql_1 = require("../db/mysql");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Middleware to check admin role
const adminOnly = async (req, res, next) => {
    try {
        const [users] = await (0, mysql_1.execute)('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (!users[0] || users[0].role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        next();
    }
    catch (error) {
        res.status(500).json({ error: 'Authorization error' });
    }
};
// GET /api/admin/stats
router.get('/stats', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const [totalReports] = await (0, mysql_1.execute)('SELECT COUNT(*) as count FROM reports');
        const [openReports] = await (0, mysql_1.execute)('SELECT COUNT(*) as count FROM reports WHERE status = ?', ['Open']);
        const [usersCount] = await (0, mysql_1.execute)('SELECT COUNT(*) as count FROM users');
        const [resolvedToday] = await (0, mysql_1.execute)('SELECT COUNT(*) as count FROM reports WHERE status = ? AND DATE(created_at) = CURDATE()', ['Resolved']);
        res.json({
            total_reports: totalReports[0]?.count || 0,
            open_reports: openReports[0]?.count || 0,
            users_count: usersCount[0]?.count || 0,
            avg_response_time: '2.5 hrs',
            resolved_today: resolvedToday[0]?.count || 0,
            active_users: usersCount[0]?.count || 0,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// GET /api/admin/reports?page=1&limit=10&status=Open
router.get('/reports', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status;
        const offset = (page - 1) * limit;
        let query = 'SELECT r.*, u.display_name FROM reports r JOIN users u ON r.user_id = u.id';
        let countQuery = 'SELECT COUNT(*) as count FROM reports';
        const params = [];
        if (status && status !== 'all') {
            query += ' WHERE r.status = ?';
            countQuery += ' WHERE status = ?';
            params.push(status);
        }
        query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        const [reports] = await (0, mysql_1.execute)(query, params);
        const [countResult] = await (0, mysql_1.execute)(countQuery, status && status !== 'all' ? [status] : []);
        const total = countResult[0]?.count || 0;
        res.json({
            data: reports,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// PATCH /api/admin/reports/:id
router.patch('/reports/:id', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const reportId = parseInt(req.params.id);
        const { status, severity } = zod_1.z.object({
            status: zod_1.z.enum(['Open', 'Investigating', 'Verified', 'Resolved']).optional(),
            severity: zod_1.z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
        }).parse(req.body);
        if (status) {
            await (0, mysql_1.execute)('UPDATE reports SET status = ? WHERE id = ?', [status, reportId]);
        }
        if (severity) {
            await (0, mysql_1.execute)('UPDATE reports SET severity = ? WHERE id = ?', [severity, reportId]);
        }
        res.json({ success: true, message: 'Report updated' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// DELETE /api/admin/reports/:id
router.delete('/reports/:id', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const reportId = parseInt(req.params.id);
        await (0, mysql_1.execute)('DELETE FROM reports WHERE id = ?', [reportId]);
        res.json({ success: true, message: 'Report deleted' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// GET /api/admin/users?page=1&limit=20
router.get('/users', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const [users] = await (0, mysql_1.execute)('SELECT id, email, display_name, role, country, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
        const [countResult] = await (0, mysql_1.execute)('SELECT COUNT(*) as count FROM users');
        const total = countResult[0]?.count || 0;
        res.json({
            data: users,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// PATCH /api/admin/users/:id
router.patch('/users/:id', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const { role, display_name } = zod_1.z.object({
            role: zod_1.z.enum(['user', 'admin', 'authority']).optional(),
            display_name: zod_1.z.string().optional(),
        }).parse(req.body);
        if (role) {
            await (0, mysql_1.execute)('UPDATE users SET role = ? WHERE id = ?', [role, userId]);
        }
        if (display_name) {
            await (0, mysql_1.execute)('UPDATE users SET display_name = ? WHERE id = ?', [display_name, userId]);
        }
        res.json({ success: true, message: 'User updated' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// DELETE /api/admin/users/:id
router.delete('/users/:id', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        // Prevent deleting self
        if (userId === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }
        await (0, mysql_1.execute)('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ success: true, message: 'User deleted' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// GET /api/admin/reports/export
router.get('/reports/export', auth_1.authMiddleware, adminOnly, async (req, res) => {
    try {
        const [reports] = await (0, mysql_1.execute)(`
      SELECT 
        r.id, r.title, r.type, r.status, r.severity, r.location, r.country, r.created_at,
        u.email as user_email, u.display_name
      FROM reports r 
      JOIN users u ON r.user_id = u.id 
      ORDER BY r.created_at DESC
    `);
        // Create CSV content
        const csvHeaders = 'ID,Title,Type,Status,Severity,Location,Country,User Email,User Name,Created At\n';
        const csvRows = reports.map((report) => `${report.id},"${report.title}","${report.type}","${report.status}","${report.severity}","${report.location || ''}","${report.country || ''}","${report.user_email}","${report.display_name || ''}","${report.created_at}"`).join('\n');
        const csvContent = csvHeaders + csvRows;
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="reports_export.csv"');
        res.send(csvContent);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=admin.js.map