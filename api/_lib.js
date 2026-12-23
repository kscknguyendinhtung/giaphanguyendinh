// Kho dữ liệu: tự nhận mọi kiểu biến môi trường mà Vercel có thể đặt khi nối Redis.
//  - Upstash REST: KV_REST_API_URL/KV_REST_API_TOKEN, UPSTASH_REDIS_REST_URL/TOKEN, hoặc có tiền tố tùy chọn (vd. STORAGE_KV_REST_API_URL)
//  - Redis thường (Redis Cloud, Upstash dạng TCP): REDIS_URL, KV_URL hoặc có tiền tố (vd. STORAGE_REDIS_URL)
const env = process.env;
const findKey = re => Object.keys(env).find(k => re.test(k) && env[k]);
const restUrlKey = findKey(/(^|_)(KV_REST_API_URL|REDIS_REST_URL|UPSTASH_REDIS_REST_URL)$/);
const restUrl = restUrlKey && env[restUrlKey];
const restTok = restUrlKey && (env[restUrlKey.replace(/URL$/, 'TOKEN')] || env[findKey(/(^|_)(KV_REST_API_TOKEN|REDIS_REST_TOKEN)$/)]);
const tcpKey = findKey(/(^|_)(REDIS_URL|KV_URL|REDIS_TLS_URL)$/);
const tcpUrl = tcpKey && env[tcpKey];
export const KEY = env.GP_KEY || 'giapha';
export const storeInfo = () => ({
  rest: !!(restUrl && restTok), tcp: !!tcpUrl,
  found: Object.keys(env).filter(k => /REDIS|KV_|UPSTASH|BLOB/.test(k)).sort()
});
export const hasKV = () => !!((restUrl && restTok) || tcpUrl);
let tcp = null;
async function tcpClient() {
  if (tcp) return tcp;
  const { createClient } = await import('redis');
  const c = createClient({ url: tcpUrl, socket: { connectTimeout: 8000, reconnectStrategy: n => n > 2 ? false : 300 } });
  c.on('error', () => {});
  tcp = c.connect().then(() => c).catch(e => { tcp = null; throw e });
  return tcp;
}
export async function redis(...cmd) {
  if (restUrl && restTok) {
    const r = await fetch(restUrl, { method: 'POST', headers: { Authorization: 'Bearer ' + restTok, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j.result;
  }
  const c = await tcpClient();
  const r = await c.sendCommand(cmd.map(String));
  if (r instanceof Map) return [...r.entries()].flat().map(String);
  if (r && typeof r === 'object' && !Array.isArray(r) && !Buffer.isBuffer(r)) return Object.entries(r).flat().map(String);
  return r;
}
export function canEdit(req) {
  const pw = env.EDIT_PASSWORD;
  if (!pw) return true;
  return (req.headers['x-edit-password'] || '') === pw;
}
export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
