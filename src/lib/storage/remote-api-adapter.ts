import { DataAdapter } from "@/lib/storage/adapter";
import { DatabaseSchema } from "@/types";
import { connectionConfig } from "@/config/connection";

/**
 * محوّل الربط مع API Endpoint أو IP Server خارجي.
 * يتم تفعيله عند ضبط ABU_KHALIFA_STORAGE_DRIVER=remote-api
 * وتحديد ABU_KHALIFA_API_URL و ABU_KHALIFA_API_KEY في ملف .env.local
 */
export class RemoteApiAdapter implements DataAdapter {
  readonly driverName = "remote-api";

  private get headers(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (connectionConfig.remoteApi.apiKey) {
      headers["Authorization"] = `Bearer ${connectionConfig.remoteApi.apiKey}`;
    }
    return headers;
  }

  private assertConfigured() {
    if (!connectionConfig.remoteApi.baseUrl) {
      throw new Error("Remote API baseUrl غير مضبوط في src/config/connection.ts أو .env.local");
    }
  }

  async readAll(): Promise<DatabaseSchema> {
    this.assertConfigured();
    const res = await fetch(`${connectionConfig.remoteApi.baseUrl.replace(/\/$/, "")}/database`, {
      method: "GET",
      headers: this.headers,
      signal: AbortSignal.timeout(connectionConfig.remoteApi.timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`فشل الاتصال بالخادم الخارجي: ${res.status}`);
    }
    return (await res.json()) as DatabaseSchema;
  }

  async writeAll(data: DatabaseSchema): Promise<void> {
    this.assertConfigured();
    const res = await fetch(`${connectionConfig.remoteApi.baseUrl.replace(/\/$/, "")}/database`, {
      method: "PUT",
      headers: this.headers,
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(connectionConfig.remoteApi.timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`فشل حفظ البيانات على الخادم الخارجي: ${res.status}`);
    }
  }

  async update<T>(
    updater: (db: DatabaseSchema) => { db: DatabaseSchema; result: T } | Promise<{ db: DatabaseSchema; result: T }>
  ): Promise<T> {
    const current = await this.readAll();
    const { db, result } = await updater(current);
    await this.writeAll(db);
    return result;
  }
}
