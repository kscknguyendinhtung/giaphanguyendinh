import { redis, hasKV, KEY, canEdit, readBody, storeInfo } from './_lib.js';
const okPath = p => typeof p === 'string' && /^[A-Za-z0-9_\-\/]{1,200}$/.test(p) && p.split('/').length % 2 === 0;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasKV()) return res.status(503).json({ error: 'no_storage', found: storeInfo().found });
  try {
    if (req.method === 'GET') {
      const arr = (await redis('HGETALL', KEY)) || [];
      const docs = {};
      for (let i = 0; i < arr.length; i += 2) { try { docs[arr[i]] = JSON.parse(arr[i + 1]); } catch {} }
      return res.json({ docs, edit: canEdit(req) });
    }
    if (req.method !== 'POST') return res.status(405).end();
    if (!canEdit(req)) return res.status(403).json({ error: 'not_granted' });
    const { op, path, data } = await readBody(req);
    if (!okPath(path)) return res.status(400).json({ error: 'bad_path' });
    if (op === 'delete') { await redis('HDEL', KEY, path); return res.json({ ok: true }); }
    if (!data || typeof data !== 'object') return res.status(400).json({ error: 'bad_data' });
    let v = data;
    if (op === 'update') {
      const cur = await redis('HGET', KEY, path);
      if (cur == null) return res.status(404).json({ error: 'not_found' });
      v = { ...JSON.parse(cur), ...data };
    } else if (op !== 'set') return res.status(400).json({ error: 'bad_op' });
    const s = JSON.stringify(v);
    if (s.length > 900000) return res.status(413).json({ error: 'too_large' });
    await redis('HSET', KEY, path, s);
    return res.json({ ok: true, data: v });
  } catch (e) { return res.status(500).json({ error: 'storage_error', detail: String(e.message || e).slice(0, 200) }); }
}
