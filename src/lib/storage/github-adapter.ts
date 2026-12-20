import { DataAdapter } from "@/lib/storage/adapter";
import { DatabaseSchema } from "@/types";
import { connectionConfig } from "@/config/connection";
import { createInitialDatabase } from "@/lib/storage/seed";

/**
 * محوّل الربط مع مستودع GitHub عبر الخادم فقط (Server-Side).
 * يتم تفعيله عند ضبط ABU_KHALIFA_STORAGE_DRIVER=github
 * وتوفير ABU_KHALIFA_GITHUB_OWNER و ABU_KHALIFA_GITHUB_REPO و ABU_KHALIFA_GITHUB_TOKEN في .env.local
 */
/* كاش قراءة قصير داخل نفس الـisolate: يمنع قراءة db.json (٤٣٣ كيلو) من GitHub
   وحلّها JSON مع كل طلب. بيتم تصفيره فورًا بعد أي كتابة. */
const READ_TTL_MS = 30_000;
let readCache: { data: DatabaseSchema; at: number } | null = null;

export class GitHubAdapter implements DataAdapter {
  readonly driverName = "github";

  private assertConfigured() {
    const { owner, repo, token } = connectionConfig.github;
    if (!owner || !repo || !token) {
      throw new Error("إعدادات GitHub غير مكتملة في .env.local");
    }
  }

  private get apiUrl(): string {
    const { owner, repo, filePath } = connectionConfig.github;
    return `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
  }

  private get headers(): HeadersInit {
    return {
      Authorization: `Bearer ${connectionConfig.github.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      /* جيتهاب بيرفض الطلبات من غير User-Agent (403 administrative rules) */
      "User-Agent": "abu-khalifa-live/1.0",
    };
  }

  private async fetchWithSha(): Promise<{ data: DatabaseSchema; sha?: string }> {
    this.assertConfigured();
    const res = await fetch(`${this.apiUrl}?ref=${connectionConfig.github.branch}`, {
      headers: this.headers,
      cache: "no-store",
    });

    if (res.status === 404) {
      return { data: createInitialDatabase(), sha: undefined };
    }
    if (!res.ok) {
      throw new Error(`GitHub API error: ${res.status}`);
    }

    const json = (await res.json()) as { content: string; sha: string };
    const decoded = Buffer.from(json.content, "base64").toString("utf8");
    return { data: JSON.parse(decoded) as DatabaseSchema, sha: json.sha };
  }

  /** بيمسح كاش القراءة — للصفحات اللي لازم تشوف آخر كتابة فورًا (السجل). */
  clearCache() {
    readCache = null;
  }

  async readAll(): Promise<DatabaseSchema> {
    if (readCache && Date.now() - readCache.at < READ_TTL_MS) {
      return readCache.data;
    }
    const { data } = await this.fetchWithSha();
    readCache = { data, at: Date.now() };
    return data;
  }

  async writeAll(data: DatabaseSchema, sha?: string): Promise<void> {
    this.assertConfigured();
    const targetSha = sha ?? (await this.fetchWithSha()).sha;
    const content = Buffer.from(JSON.stringify(data, null, 2), "utf8").toString("base64");
    const res = await fetch(this.apiUrl, {
      method: "PUT",
      headers: this.headers,
      body: JSON.stringify({
        message: `chore(data): update Abu Khalifa Live data [${new Date().toISOString()}]`,
        content,
        branch: connectionConfig.github.branch,
        ...(targetSha ? { sha: targetSha } : {}),
      }),
    });
    if (!res.ok) {
      readCache = null;
      throw new Error(`فشل الحفظ على GitHub: ${res.status}`);
    }
    readCache = { data, at: Date.now() };
  }

  async update<T>(
    updater: (db: DatabaseSchema) => { db: DatabaseSchema; result: T } | Promise<{ db: DatabaseSchema; result: T }>
  ): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, sha } = await this.fetchWithSha();
      const { db, result } = await updater(data);
      try {
        await this.writeAll(db, sha);
        return result;
      } catch (err) {
        if (attempt < 2 && err instanceof Error && err.message.includes("409")) {
          continue;
        }
        throw err;
      }
    }
    throw new Error("فشل الحفظ على GitHub بعد عدة محاولات");
  }
}
