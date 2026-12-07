/* github.js — كل التعامل مع GitHub من مكان واحد. التوكن بيتبعت في هيدر بس، ومش بيرجع في أي رد. */
import { HttpError } from './lib.js';

export function repoInfo(env) {
  return {
    owner: env.REPO_OWNER || 'ibrahimahmedkhalf-netizen',
    name: env.REPO_NAME || 'mubashir-abukhalifa',
    branch: env.REPO_BRANCH || 'main',
  };
}
function token(env) {
  if (!env.GITHUB_TOKEN) throw new HttpError(500, 'token_missing', 'إعداد الخادم ناقص (GITHUB_TOKEN)');
  return env.GITHUB_TOKEN;
}
const encPath = (p) => String(p).split('/').map(encodeURIComponent).join('/');

async function gh(env, path, init) {
  const headers = {
    Authorization: 'Bearer ' + token(env),
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'mubashir-gate/1.0',
  };
  if (init && init.body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch('https://api.github.com' + path, { ...(init || {}), headers });
  } catch {
    throw new HttpError(502, 'github_unreachable', 'تعذر الوصول لـ GitHub');
  }
  return res;
}

function ghError(status) {
  if (status === 401) return new HttpError(502, 'github_auth', 'توكن GitHub مرفوض أو منتهي');
  if (status === 403) return new HttpError(502, 'github_forbidden', 'توكن GitHub مالوش الصلاحية المطلوبة');
  if (status === 404) return new HttpError(404, 'not_found', 'الملف مش موجود في المستودع');
  if (status === 409) return new HttpError(409, 'conflict', 'تعارض في النسخة على GitHub');
  if (status === 422) return new HttpError(422, 'invalid', 'GitHub رفض المحتوى');
  return new HttpError(502, 'github_error', 'GitHub رجّع خطأ (' + status + ')');
}

/* بيرجّع { sha, content(base64), size } أو null لو الملف مش موجود */
export async function readFile(env, path) {
  const r = repoInfo(env);
  const res = await gh(env, `/repos/${r.owner}/${r.name}/contents/${encPath(path)}?ref=${r.branch}`);
  if (res.status === 404) return null;
  if (!res.ok) throw ghError(res.status);
  const j = await res.json();
  if (Array.isArray(j)) throw new HttpError(400, 'bad_path', 'المسار مجلد مش ملف');
  let content = j.content || '';
  let size = j.size || 0;
  if (j.encoding === 'none' || !content) {
    /* ملف كبير: Contents API بيرجّع content فاضي، فبنجيب الـblob */
    const b = await gh(env, `/repos/${r.owner}/${r.name}/git/blobs/${j.sha}`);
    if (!b.ok) throw ghError(b.status);
    const bj = await b.json();
    content = bj.content || '';
    size = bj.size || size;
  }
  return { sha: j.sha, content: String(content).replace(/\s/g, ''), size };
}

/* إنشاء أو تحديث. sha مطلوب للتحديث، ولو الملف موجود وsha مش مبعوت → 409 (مفيش كتابة فوق حد بالغلط) */
export async function writeFile(env, { path, content, message, sha }) {
  const r = repoInfo(env);
  const body = { message: String(message || 'update').slice(0, 200), content, branch: r.branch };
  if (sha) body.sha = sha;
  const res = await gh(env, `/repos/${r.owner}/${r.name}/contents/${encPath(path)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (res.status === 409 || res.status === 422) {
    const j = await res.json().catch(() => ({}));
    const msg = String(j.message || '');
    if (/sha/i.test(msg) || res.status === 409) throw new HttpError(409, 'sha_conflict', 'الملف اتغير من حد تاني — لازم تحمّل النسخة الجديدة');
    throw ghError(res.status);
  }
  if (!res.ok) throw ghError(res.status);
  const j = await res.json();
  return { sha: (j.content && j.content.sha) || '', commit: (j.commit && j.commit.sha) || '' };
}
