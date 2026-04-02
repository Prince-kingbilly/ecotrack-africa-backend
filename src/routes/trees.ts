import { Router, Request } from 'express';
import { z } from 'zod';
import { execute } from '../db/mysql';
import type { Tree } from '../types';
import { authMiddleware } from '../middleware/auth';

const router = Router();

interface AuthRequest extends Request {
  user?: { id: number; email: string; role: string };
}

// POST /api/trees - Plant a tree
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { species, location, latitude, longitude, organization_id, notes, image_url } = z.object({
      species: z.string().min(1).max(100),
      location: z.string().min(5).max(255),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      organization_id: z.number().nullable().optional(),
      notes: z.string().optional(),
      image_url: z.string().optional()
    }).parse(req.body);

    const [result] = await execute<any>('INSERT INTO trees (user_id, organization_id, species, location, latitude, longitude, notes, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      req.user!.id,
      organization_id || null,
      species,
      location,
      latitude || null,
      longitude || null,
      notes || null,
      image_url || null
    ]);

    // Fetch created tree
    const [trees] = await execute<Tree[]>('SELECT t.*, u.display_name as user_name, o.name as org_name FROM trees t LEFT JOIN users u ON t.user_id = u.id LEFT JOIN organizations o ON t.organization_id = o.id WHERE t.id = ?', [result.insertId]);
    
    // Calculate estimated CO2 (simple lookup, enhance later)
    const co2Offset = getSpeciesCo2Offset(species);
    await execute('UPDATE trees SET estimated_co2_offset = ? WHERE id = ?', [co2Offset, result.insertId]);

    res.status(201).json(trees[0]);
  } catch (error: any) {
    console.error('Plant tree error:', error);
    res.status(400).json({ error: error.message });
  }
});

// GET /api/trees - List user's trees or leaderboard
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = 1, limit = 10, status, leaderboard } = req.query;

    if (leaderboard === 'true') {
      // Leaderboard: top planters
      const [leaderboardData] = await execute(`
        SELECT u.id, u.display_name, COUNT(t.id) as trees_count, SUM(t.estimated_co2_offset) as total_co2, 
               o.name as org_name
        FROM users u 
        LEFT JOIN trees t ON u.id = t.user_id AND t.status = 'verified'
        LEFT JOIN organizations o ON u.organization_id = o.id
        GROUP BY u.id
        ORDER BY trees_count DESC
        LIMIT 10
      `);
      return res.json({ leaderboard: leaderboardData });
    }

    // User's trees
    let query = `
      SELECT t.*, u.display_name as user_name, o.name as org_name,
             (SELECT COUNT(*) FROM tree_growth tg WHERE tg.tree_id = t.id) as growth_entries
      FROM trees t 
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN organizations o ON t.organization_id = o.id
      WHERE t.user_id = ?
    `;
    const params: any[] = [req.user!.id];

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    query += ' ORDER BY t.created_at DESC';

    const [trees] = await execute<Tree[]>(query, params);
    res.json({ data: trees, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error: any) {
    console.error('Get trees error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/trees/:id
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const treeId = parseInt(req.params.id);
    const [trees] = await execute<Tree[]>(`
      SELECT t.*, u.display_name as user_name, o.name as org_name,
             tg.height_cm, tg.diameter_cm, tg.health_status, tg.measured_at
      FROM trees t 
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN organizations o ON t.organization_id = o.id
      LEFT JOIN tree_growth tg ON t.id = tg.tree_id AND tg.id = (SELECT MAX(id) FROM tree_growth WHERE tree_id = t.id)
      WHERE t.id = ?
    `, [treeId]);

    if (!trees.length) return res.status(404).json({ error: 'Tree not found' });
    res.json(trees[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

function getSpeciesCo2Offset(species: string): number {
  const offsets: Record<string, number> = {
    'eucalyptus': 25, 'acacia': 20, 'mango': 15, 'bamboo': 30, 'baobab': 35,
    'pine': 22, 'neem': 18, 'other': 15
  };
  const lowerSpecies = species.toLowerCase();
  return offsets[lowerSpecies as keyof typeof offsets] || 15;
}

export default router;

