"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({ dest: 'uploads/' });
// POST /api/classify (mock AI - replace with real service)
router.post('/', upload.single('image'), async (req, res) => {
    try {
        const schema = zod_1.z.object({
            imageBase64: zod_1.z.string().optional() // For base64 input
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
            const newPath = path_1.default.join('uploads', `${Date.now()}-${req.file.originalname}`);
            fs_1.default.renameSync(req.file.path, newPath);
            result.image_url = `/uploads/${path_1.default.basename(newPath)}`;
        }
        res.json(result);
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=classify.js.map