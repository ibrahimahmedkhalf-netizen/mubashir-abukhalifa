import { DatabaseSchema } from "@/types";

/**
 * واجهة موحدة لنظام إدارة البيانات المركزي بين الموقع ولوحة الأدمن.
 * يمكن تنفيذها عبر التخزين المحلي، أو API خارجي، أو GitHub Repository.
 */
export interface DataAdapter {
  readonly driverName: string;
  readAll(): Promise<DatabaseSchema>;
  writeAll(data: DatabaseSchema): Promise<void>;
  update<T>(updater: (db: DatabaseSchema) => { db: DatabaseSchema; result: T } | Promise<{ db: DatabaseSchema; result: T }>): Promise<T>;
}
