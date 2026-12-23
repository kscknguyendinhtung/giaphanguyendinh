// Lưu trữ: Upstash Redis qua REST (Vercel Marketplace tự thêm biến môi trường)
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const KEY = process.env.GP_KEY || 'giapha';
export const hasKV = () => !!(URL_ && TOK);
export async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
export function canEdit(req) {
  const pw = process.env.EDIT_PASSWORD;
  if (!pw) return true; // chưa đặt mật khẩu: ai cũng sửa được
  return (req.headers['x-edit-password'] || '') === pw;
}
export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
