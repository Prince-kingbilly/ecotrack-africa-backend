import { Router, Request } from 'express';
import { z } from 'zod';
import { execute } from '../db/mysql';
import type { User } from '../types';
import { authMiddleware } from '../middleware/auth';

const router = Router();

interface AuthRequest extends Request {
  user?: { id: number; email: string; role: string };
}

// Middleware to check admin role
const adminOnly = async (req: AuthRequest, res: any, next: any) => {
  try {
    // Role is already in JWT token, set by authMiddleware
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authorization error' });
  }
};

// GET /api/admin/stats
router.get('/stats', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const [totalReportsData] = await execute<any[]>('SELECT COUNT(*) as count FROM reports');
    const totalReports = totalReportsData[0]?.count || 0;

    const [openReportsData] = await execute<any[]>('SELECT COUNT(*) as count FROM reports WHERE status = ?', ['Open']);
    const openReports = openReportsData[0]?.count || 0;

    const [wasteReportsData] = await execute<any[]>('SELECT COUNT(*) as count FROM reports WHERE type = ?', ['waste']);
    const wasteReports = wasteReportsData[0]?.count || 0;

    const [usersCountData] = await execute<any[]>('SELECT COUNT(*) as count FROM users');
    const usersCount = usersCountData[0]?.count || 0;

    const [activeWasteData] = await execute<any[]>('SELECT COUNT(*) as count FROM reports WHERE type = ? AND status IN (?, ?)', ['waste', 'Open', 'Investigating']);
    const activeWaste = activeWasteData[0]?.count || 0;

    const [resolvedTodayData] = await execute<any[]>(
      "SELECT COUNT(*) as count FROM reports WHERE status = ? AND DATE(created_at) = DATE('now')",
      ['Resolved']
    );
    const resolvedToday = resolvedTodayData[0]?.count || 0;

    res.json({
      total_reports: totalReports,
      open_reports: openReports,
      waste_reports: wasteReports,
      active_waste_reports: activeWaste,
      users_count: usersCount,
      avg_response_time: '2.5 hrs',
      resolved_today: resolvedToday,
      active_users: usersCount,
    });
  } catch (error: any) {
    console.error('Stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/reports?page=1&limit=10&status=Open
router.get('/reports', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;

    const offset = (page - 1) * limit;
    let query = 'SELECT r.*, u.display_name FROM reports r LEFT JOIN users u ON r.user_id = u.id';
    let countQuery = 'SELECT COUNT(*) as count FROM reports';
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' WHERE r.status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [reports] = await execute<any[]>(query, params);
    
    const countParams = status && status !== 'all' ? [status] : [];
    const [countResult] = await execute<any[]>(countQuery, countParams);
    const total = countResult[0]?.count || 0;

    res.json({
      data: reports || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error('Reports error:', error);
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/admin/reports/:id
router.patch('/reports/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const reportId = parseInt(req.params.id);
    const { status, severity } = z.object({
      status: z.enum(['Open', 'Investigating', 'Verified', 'Resolved']).optional(),
      severity: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
    }).parse(req.body);

    if (status) {
      await execute('UPDATE reports SET status = ? WHERE id = ?', [status, reportId]);
    }
    if (severity) {
      await execute('UPDATE reports SET severity = ? WHERE id = ?', [severity, reportId]);
    }

    res.json({ success: true, message: 'Report updated' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/admin/reports/:id
router.delete('/reports/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const reportId = parseInt(req.params.id);
    await execute('DELETE FROM reports WHERE id = ?', [reportId]);
    res.json({ success: true, message: 'Report deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/waste?page=1&limit=10
router.get('/waste', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;
    const offset = (page - 1) * limit;

    let query = `SELECT r.*, u.display_name FROM reports r LEFT JOIN users u ON r.user_id = u.id WHERE r.type = ?`;
    let countQuery = `SELECT COUNT(*) as count FROM reports WHERE type = ?`;
    const params: any[] = ['waste'];
    const countParams: any[] = ['waste'];

    if (status && status !== 'all') {
      query += ' AND r.status = ?';
      countQuery += ' AND status = ?';
      params.push(status);
      countParams.push(status);
    }

    query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [wasteReports] = await execute<any[]>(query, params);
    const [countResult] = await execute<any[]>(countQuery, countParams);
    const total = countResult[0]?.count || 0;

    res.json({
      data: wasteReports || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/waste/:id/approve
router.post('/waste/:id/approve', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const reportId = parseInt(req.params.id);
    await execute('UPDATE reports SET is_approved = TRUE, is_rejected = FALSE, status = ? WHERE id = ?', ['Verified', reportId]);
    res.json({ success: true, message: 'Waste report approved' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/waste/:id/reject
router.post('/waste/:id/reject', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const reportId = parseInt(req.params.id);
    await execute('UPDATE reports SET is_rejected = TRUE, is_approved = FALSE, status = ? WHERE id = ?', ['Open', reportId]);
    res.json({ success: true, message: 'Waste report rejected' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/waste/:id/assign
router.post('/waste/:id/assign', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const reportId = parseInt(req.params.id);
    const { authority_id } = z.object({ authority_id: z.number() }).parse(req.body);
    await execute('UPDATE reports SET assigned_to = ? WHERE id = ?', [authority_id, reportId]);
    res.json({ success: true, message: 'Waste report assigned to authority' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/collection-activities
router.post('/collection-activities', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { report_id, authority_id, notes, status } = z.object({
      report_id: z.number(),
      authority_id: z.number(),
      notes: z.string().optional(),
      status: z.enum(['scheduled','in_progress','completed','cancelled']).optional(),
    }).parse(req.body);
    await execute(
      'INSERT INTO garbage_collection_activities (report_id, authority_id, notes, status) VALUES (?, ?, ?, ?)',
      [report_id, authority_id, notes || null, status || 'scheduled']
    );
    res.status(201).json({ success: true, message: 'Collection activity created' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
// GET /api/admin/collection-activities
router.get('/collection-activities', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const [activities] = await execute<any[]>(
      `SELECT a.*, u.display_name as authority_name, r.title as report_title FROM garbage_collection_activities a
       LEFT JOIN users u ON a.authority_id = u.id
       LEFT JOIN reports r ON a.report_id = r.id
       ORDER BY a.collection_date DESC`
    );
    res.json({ data: activities });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/rewards
router.post('/rewards', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { user_id, points, reason } = z.object({
      user_id: z.number(),
      points: z.number(),
      reason: z.string().optional(),
    }).parse(req.body);
    const [result] = await execute<any>(
      'INSERT INTO rewards (user_id, points, reason) VALUES (?, ?, ?)',
      [user_id, points, reason || null]
    );
    res.status(201).json({ success: true, id: result.insertId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/rewards
router.get('/rewards', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const [rewards] = await execute<any[]>(
      `SELECT r.*, u.display_name as user_name FROM rewards r LEFT JOIN users u ON r.user_id = u.id ORDER BY r.created_at DESC`
    );
    res.json({ data: rewards });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
// ... then continue GET /api/admin/users?page=1&limit=20
router.get('/users', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const [users] = await execute<any[]>(
      `SELECT u.id, u.email, u.display_name, u.role, u.status, u.country, u.organization_id, u.created_at, u.updated_at, o.name as organization_name 
       FROM users u 
       LEFT JOIN organizations o ON u.organization_id = o.id 
       ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    const [countResult] = await execute<any[]>('SELECT COUNT(*) as count FROM users');
    const total = countResult[0]?.count || 0;

    res.json({
      data: users || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params.id);
    const [users] = await execute<User[]>(
      `SELECT u.*, o.name as organization_name 
       FROM users u 
       LEFT JOIN organizations o ON u.organization_id = o.id 
       WHERE u.id = ?`,
      [userId]
    );
    
    if (!users || users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(users[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { 
      role, 
      display_name, 
      status, 
      organization_id 
    } = z.object({
      role: z.enum(['user', 'admin', 'authority']).optional(),
      display_name: z.string().optional(),
      status: z.enum(['active', 'suspended', 'banned']).optional(),
      organization_id: z.number().optional(),
    }).parse(req.body);

    const updates: string[] = [];
    const values: any[] = [];

    if (role) {
      updates.push('role = ?');
      values.push(role);
    }
    if (display_name) {
      updates.push('display_name = ?');
      values.push(display_name);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (organization_id !== undefined) {
      updates.push('organization_id = ?');
      values.push(organization_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(userId);

    await execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    res.json({ success: true, message: 'User updated' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params.id);
    // Prevent deleting self
    if (userId === req.user!.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    await execute('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ success: true, message: 'User deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/reports/export
router.get('/reports/export', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const [reports] = await execute<any[]>(`
      SELECT 
        r.id, r.title, r.type, r.status, r.severity, r.location, r.country, r.created_at,
        u.email as user_email, u.display_name
      FROM reports r 
      LEFT JOIN users u ON r.user_id = u.id 
      ORDER BY r.created_at DESC
    `);

    // Create CSV content
    const csvHeaders = 'ID,Title,Type,Status,Severity,Location,Country,User Email,User Name,Created At\n';
    const csvRows = (reports || []).map((report: any) => 
      `${report.id},"${report.title}","${report.type}","${report.status}","${report.severity}","${report.location || ''}","${report.country || ''}","${report.user_email}","${report.display_name || ''}","${report.created_at}"`
    ).join('\n');
    
    const csvContent = csvHeaders + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="reports_export.csv"');
    res.send(csvContent);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============= ORGANIZATION ENDPOINTS =============

// GET /api/admin/organizations?page=1&limit=20
router.get('/organizations', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const [organizations] = await execute<any[]>(
      `SELECT * FROM organizations ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    const [countResult] = await execute<any[]>('SELECT COUNT(*) as count FROM organizations');
    const total = countResult[0]?.count || 0;

    res.json({
      data: organizations || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/organizations/:id
router.get('/organizations/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const orgId = parseInt(req.params.id);
    const [orgs] = await execute<any[]>(
      `SELECT * FROM organizations WHERE id = ?`,
      [orgId]
    );
    
    if (!orgs || orgs.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }
    
    // Get members count
    const [members] = await execute<any[]>(
      `SELECT COUNT(*) as count FROM users WHERE organization_id = ?`,
      [orgId]
    );
    
    res.json({
      ...orgs[0],
      members_count: members[0]?.count || 0
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/organizations
router.post('/organizations', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const {
      name,
      organization_type,
      description,
      location,
      country,
      contact_email,
      contact_phone,
      status
    } = z.object({
      name: z.string().min(1),
      organization_type: z.enum(['school', 'ngo', 'group', 'other']),
      description: z.string().optional(),
      location: z.string().optional(),
      country: z.string().optional(),
      contact_email: z.string().email().optional(),
      contact_phone: z.string().optional(),
      status: z.enum(['active', 'inactive']).optional(),
    }).parse(req.body);

    const [result] = await execute<any>(
      `INSERT INTO organizations (name, organization_type, description, location, country, contact_email, contact_phone, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        organization_type,
        description || null,
        location || null,
        country || null,
        contact_email || null,
        contact_phone || null,
        status || 'active'
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Organization created',
      id: result.insertId
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/admin/organizations/:id
router.patch('/organizations/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const orgId = parseInt(req.params.id);
    const {
      name,
      organization_type,
      description,
      location,
      country,
      contact_email,
      contact_phone,
      status
    } = z.object({
      name: z.string().optional(),
      organization_type: z.enum(['school', 'ngo', 'group', 'other']).optional(),
      description: z.string().optional(),
      location: z.string().optional(),
      country: z.string().optional(),
      contact_email: z.string().email().optional(),
      contact_phone: z.string().optional(),
      status: z.enum(['active', 'inactive']).optional(),
    }).parse(req.body);

    const updates: string[] = [];
    const values: any[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (organization_type !== undefined) {
      updates.push('organization_type = ?');
      values.push(organization_type);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      values.push(location);
    }
    if (country !== undefined) {
      updates.push('country = ?');
      values.push(country);
    }
    if (contact_email !== undefined) {
      updates.push('contact_email = ?');
      values.push(contact_email);
    }
    if (contact_phone !== undefined) {
      updates.push('contact_phone = ?');
      values.push(contact_phone);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(orgId);

    await execute(`UPDATE organizations SET ${updates.join(', ')} WHERE id = ?`, values);
    res.json({ success: true, message: 'Organization updated' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/admin/organizations/:id
router.delete('/organizations/:id', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const orgId = parseInt(req.params.id);
    
    // Check if organization has members
    const [members] = await execute<any[]>(
      `SELECT COUNT(*) as count FROM users WHERE organization_id = ?`,
      [orgId]
    );
    
    if (members[0]?.count > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete organization with members. Please reassign members first.' 
      });
    }
    
    await execute(`DELETE FROM organizations WHERE id = ?`, [orgId]);
    res.json({ success: true, message: 'Organization deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/organizations/:id/members
router.get('/organizations/:id/members', authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const orgId = parseInt(req.params.id);
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const [members] = await execute<any[]>(
      `SELECT id, email, display_name, role, status, created_at FROM users WHERE organization_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [orgId, limit, offset]
    );
    const [countResult] = await execute<any[]>(
      `SELECT COUNT(*) as count FROM users WHERE organization_id = ?`,
      [orgId]
    );
    const total = countResult[0]?.count || 0;

    res.json({
      data: members || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
