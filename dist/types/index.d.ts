import type { ResultSetHeader } from 'mysql2/promise';
export interface User {
    id: number;
    email: string;
    display_name: string;
    role?: 'user' | 'admin' | 'authority';
    country?: string;
    created_at: string;
    password_hash?: string;
}
export interface Report {
    id: number;
    user_id: number;
    type: 'waste' | 'air' | 'water' | 'noise' | 'deforestation' | 'other';
    title: string;
    description?: string;
    location?: string;
    country?: string;
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
    image_url?: string;
    category?: string;
    confidence?: number;
    recyclable?: boolean;
    status: 'Open' | 'Investigating' | 'Verified' | 'Resolved';
    created_at: string;
    display_name?: string;
}
export interface WasteClassification {
    category: string;
    confidence: number;
    description: string;
    recyclable: boolean;
    disposal_tip: string;
}
export type InsertResult = ResultSetHeader;
export type DbResult<T = any[]> = T[];
//# sourceMappingURL=index.d.ts.map