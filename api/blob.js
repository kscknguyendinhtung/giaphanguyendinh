import { get, del } from '@vercel/blob';
import { canEdit } from './_lib.js';
const okId = id => typeof id === 'string' && /^[a-z0-9]{6,40}\.(jpg|png|webp)$/.test(id);
async function fetchBlob(id) {
  for (const access of [process.env.BLOB_ACCESS || 'private', 'public']) {
    try { const r = await get('gp/' + id, { access }); if (r && r.statusCode === 200 && r.stream) return r; } catch (e) {}
  }
  return null;
}
export default async function handler(req, res) {
  const id = req.query.id;
  if (!okId(id)) return res.status(400).end();
  try {
    const r = await fetchBlob(id);
    if (!r) return res.status(404).end();
    if (req.method === 'DELETE') {
      if (!canEdit(req)) return res.status(403).json({ error: 'not_granted' });
      await del(r.blob.url); return res.json({ ok: true });
    }
    const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
    res.setHeader('Content-Type', r.blob.contentType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(buf);
  } catch (e) { res.status(404).end(); }
}
