import { Router, Request } from 'express';
import { z } from 'zod';
import { execute, query } from '../db/mysql';
import type { Report, InsertResult, User } from '../types';
import { authMiddleware } from '../middleware/auth';

const router = Router();

interface AuthRequest extends Request {
  user?: { id: number };
}

// POST /api/reports
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type, title, description, location, country, severity } = z.object({
      type: z.enum(['waste', 'air', 'water', 'noise', 'deforestation', 'other']),
      title: z.string().min(1),
      description: z.string().optional(),
      location: z.string().optional(),
      country: z.string().optional(),
      severity: z.enum(['Low', 'Medium', 'High', 'Critical']).optional()
    }).parse(req.body);

    const user_id = req.user!.id;
    
    const [result] = await execute<InsertResult>(
      'INSERT INTO reports (user_id, type, title, description, location, country, severity) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_id, type, title, description, location, country, severity || 'Medium']
    );

    res.status(201).json({ id: Number(result.insertId) });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/reports/recent?limit=5
router.get('/recent', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 5;
    const [reports] = await query<(Report & {display_name: string})[]>(
      `SELECT r.*, u.display_name 
       FROM reports r 
       JOIN users u ON r.user_id = u.id 
       ORDER BY r.created_at DESC 
       LIMIT ?`,
      [limit]
    );
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// GET /api/reports/stats
router.get('/stats', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const [stats] = await query<{
      total_reports: number;
      open_issues: number;
      waste_reports: number;
    }[]>(`
      SELECT 
        COUNT(*) as total_reports,
        COUNT(CASE WHEN status = 'Open' THEN 1 END) as open_issues,
        COUNT(CASE WHEN type = 'waste' THEN 1 END) as waste_reports
      FROM reports
    `);
    res.json(stats[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/reports/admin/reports?status=Open&page=1&limit=10
router.get('/admin/reports', authMiddleware, async (req: AuthRequest, res) => {
  try {
    // Check if admin
    const [adminUsers] = await execute<User[]>('SELECT role FROM users WHERE id = ?', [req.user!.id]);
    if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    
    let whereClause = '1=1';
    const statusParams: any[] = [];
    const status = req.query.status as string;
    if (status) {
      whereClause += ' AND r.status = ?';
      statusParams.push(status);
    }
    const params = [...statusParams, limit, offset];
    
    const [reports] = await execute<Report[]>(`SELECT r.*, u.display_name FROM reports r JOIN users u ON r.user_id = u.id WHERE ${whereClause} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`, params);

    const countParams = [...statusParams];
    const [countRes] = await execute(`SELECT COUNT(*) as total FROM reports r WHERE ${whereClause}`, countParams);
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// PATCH /api/reports/admin/reports/:id
router.patch('/admin/reports/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = z.object({
      status: z.enum(['Open', 'Investigating', 'Verified', 'Resolved'])
    }).parse(req.body);

    // Check admin
    const [adminUsers] = await execute<User[]>('SELECT role FROM users WHERE id = ?', [req.user!.id]);
    if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const [result] = await execute('UPDATE reports SET status = ? WHERE id = ?', [status, id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
