import { Router, Request } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { execute } from '../db/mysql';
import type { User, InsertResult } from '../types';

const router = Router();

interface AuthRequest extends Request {
  user?: { id: number; email: string };
}

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  display_name: z.string().min(2)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

// POST /api/auth/signup
router.post('/signup', async (req: AuthRequest, res) => {
  try {
    const { email, password, display_name } = signupSchema.parse(req.body);
    
    const [existing] = await execute<{ id: number }[]>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    
    const [result] = await execute<InsertResult>(
      'INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?)',
      [email, password_hash, display_name, 'user']
    );

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET not set');
    
    const token = (jwt.sign as any)(
      { id: result.insertId!, email, role: 'user' },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({ token, user: { id: Number(result.insertId), email, display_name, role: 'user' } });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Signup failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: AuthRequest, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    
    const [users] = await execute<User[]>('SELECT * FROM users WHERE email = ?', [email]);
    const user = users[0];
    
    if (!user || !(await bcrypt.compare(password, user.password_hash!))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET not set');
    
    const token = (jwt.sign as any)(
      { id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({ 
      token, 
      user: { 
        id: user.id, 
        email: user.email, 
        display_name: user.display_name,
        role: user.role,
        country: user.country
      } 
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Login failed' });
  }
});

export default router;
