"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.execute = execute;
exports.query = query;
exports.getConnection = getConnection;
const promise_1 = __importDefault(require("mysql2/promise"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const pool = promise_1.default.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecotrack_africa',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '+00:00',
});
exports.default = pool;
// Typed execute - returns [rows: T, fields]
async function execute(sql, params) {
    return pool.execute(sql, params);
}
// Typed query - returns [rows: T, fields]
async function query(sql, params) {
    return pool.query(sql, params);
}
// Get connection for transactions etc.
async function getConnection() {
    return await pool.getConnection();
}
//# sourceMappingURL=mysql.js.map