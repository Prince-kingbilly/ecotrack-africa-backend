import { Router, Request } from 'express';
import { execute } from '../db/mysql';
import type { User } from '../types';
import { authMiddleware } from '../middleware/auth';

const router = Router();

interface AuthRequest extends Request {
  user?: { id: number };
}

// GET /api/users/me
router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user_id = req.user!.id;
    const [users] = await execute<User[]>(`SELECT id, email, display_name, role, country, created_at FROM users WHERE id = ?`, [user_id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(users[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// GET /api/users/admin/users?page=1&limit=20
router.get('/admin/users', authMiddleware, async (req: AuthRequest, res) => {
  try {
    // Check if admin
    const [adminUsers] = await execute<User[]>('SELECT role FROM users WHERE id = ?', [req.user!.id]);
    if (!adminUsers[0] || adminUsers[0].role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    
    const [users] = await execute<User[]>(`SELECT id, email, display_name, role, country, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`, [limit, offset]);
    const [countRes] = await execute(`SELECT COUNT(*) as total FROM users`);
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

export default router;
