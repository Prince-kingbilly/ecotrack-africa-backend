import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

const upload = multer({ dest: 'uploads/' });

// POST /api/classify (mock AI - replace with real service)
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const schema = z.object({
      imageBase64: z.string().optional() // For base64 input
    });
    
    // Mock classification based on filename or random
    const mockCategories = [
      { category: 'plastic', confidence: 0.92, description: 'Plastic bottle detected', recyclable: true, disposal_tip: 'Recycle at designated center' },
      { category: 'organic', confidence: 0.87, description: 'Food waste', recyclable: false, disposal_tip: 'Compost in green bin' },
      { category: 'paper', confidence: 0.95, description: 'Cardboard box', recyclable: true, disposal_tip: 'Flatten and recycle' }
    ];

    const result = mockCategories[Math.floor(Math.random() * mockCategories.length)];

    // Save image if uploaded
    if (req.file) {
      const newPath = path.join('uploads', `${Date.now()}-${req.file.originalname}`);
      fs.renameSync(req.file.path, newPath);
      (result as any).image_url = `/uploads/${path.basename(newPath)}`;
    }

    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
