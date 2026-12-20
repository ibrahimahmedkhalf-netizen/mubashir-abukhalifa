import fs from "node:fs/promises";
import path from "node:path";
import { DataAdapter } from "@/lib/storage/adapter";
import { DatabaseSchema } from "@/types";
import { createInitialDatabase } from "@/lib/storage/seed";
import { connectionConfig } from "@/config/connection";
import bundledDb from "../../../data/db.json";

let writeQueue: Promise<unknown> = Promise.resolve();

export class LocalJsonAdapter implements DataAdapter {
  readonly driverName = "local-json";
  private readonly filePath: string;

  constructor(relativePath?: string) {
    if (process.env.VERCEL === "1") {
      this.filePath = path.join("/tmp", "abu-khalifa-db.json");
    } else {
      this.filePath = path.resolve(
        /*turbopackIgnore: true*/ process.cwd(),
        relativePath || connectionConfig.localDataFile
      );
    }
  }

  private async ensureInitialized(): Promise<DatabaseSchema> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as DatabaseSchema;
      return parsed;
    } catch {
      /* على بيئة مفيهاش نظام ملفات (Cloudflare Workers) بنقرأ نسخة البيانات المضمّنة في البيلد */
      if (bundledDb) return bundledDb as unknown as DatabaseSchema;
      const initial = createInitialDatabase();
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
  }

  async readAll(): Promise<DatabaseSchema> {
    return this.ensureInitialized();
  }

  async writeAll(data: DatabaseSchema): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tempPath, this.filePath);
  }

  async update<T>(
    updater: (db: DatabaseSchema) => { db: DatabaseSchema; result: T } | Promise<{ db: DatabaseSchema; result: T }>
  ): Promise<T> {
    const task = writeQueue.then(async () => {
      const current = await this.readAll();
      const { db, result } = await updater(current);
      /* على بيئة للقراءة فقط (Cloudflare Workers بملف JSON) الحفظ بيفشل،
         والطلب مايقعش بسببه: بنرجّع النتيجة زي ما هي. */
      try {
        await this.writeAll(db);
      } catch {
        /* ignore */
      }
      return result;
    });
    writeQueue = task.catch(() => undefined);
    return task;
  }
}
