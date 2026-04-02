import mysql, { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
interface TypedRowDataPacket extends RowDataPacket {
}
export type DbResult<T = TypedRowDataPacket[]> = T[];
export type InsertResult = ResultSetHeader;
declare const pool: Pool;
export default pool;
export declare function execute<T = TypedRowDataPacket>(sql: string, params?: any[]): Promise<[T, mysql.FieldPacket[]]>;
export declare function query<T = TypedRowDataPacket>(sql: string, params?: any[]): Promise<[T, mysql.FieldPacket[]]>;
export declare function getConnection(): Promise<mysql.PoolConnection>;
//# sourceMappingURL=mysql.d.ts.map