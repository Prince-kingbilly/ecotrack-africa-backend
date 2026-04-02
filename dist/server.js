"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const mysql_1 = require("./db/mysql");
const auth_1 = __importDefault(require("./routes/auth"));
const reports_1 = __importDefault(require("./routes/reports"));
const users_1 = __importDefault(require("./routes/users"));
const classify_1 = __importDefault(require("./routes/classify"));
const admin_1 = __importDefault(require("./routes/admin"));
const auth_2 = require("./middleware/auth");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
console.log('CORS allowed origins:', allowedOrigins);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // allow non-browser clients (no origin header) and same-origin requests
        if (!origin) {
            return callback(null, true);
        }
        // direct match
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        // support wildcard
        if (allowedOrigins.includes('*')) {
            return callback(null, true);
        }
        console.warn('CORS rejected origin:', origin);
        return callback(new Error('CORS policy does not allow this origin'), false);
    },
    credentials: true,
    optionsSuccessStatus: 204,
    preflightContinue: false,
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Static uploads
app.use('/uploads', express_1.default.static('./uploads'));
// DB connection check
app.get('/health', async (req, res) => {
    try {
        const [rows] = await (0, mysql_1.execute)('SELECT 1 as healthy');
        res.json({ healthy: true, db: rows[0].healthy });
    }
    catch (error) {
        res.status(500).json({ healthy: false, error: 'DB connection failed' });
    }
});
// Routes
app.use('/api/auth', auth_1.default);
app.use('/auth', auth_1.default); // optional compatibility for old paths
app.use('/api/reports', auth_2.authMiddleware, reports_1.default);
app.use('/api/users', auth_2.authMiddleware, users_1.default);
app.use('/api/admin', auth_2.authMiddleware, admin_1.default); // Admin routes with auth check
app.use('/api/classify', classify_1.default); // Public for guest classification
// 404
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Not found' });
});
const startServer = async () => {
    try {
        await (0, mysql_1.execute)('SELECT 1');
        console.log('✅ MySQL connected');
        app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
            console.log(`📊 Health: http://localhost:${PORT}/health`);
        });
    }
    catch (error) {
        console.error('Server failed to start:', error);
        process.exit(1);
    }
};
startServer();
exports.default = app;
//# sourceMappingURL=server.js.map