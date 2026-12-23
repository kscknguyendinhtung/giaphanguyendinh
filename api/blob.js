import { head, del } from '@vercel/blob';
import { canEdit, readBody } from './_lib.js';
const okId = id => typeof id === 'string' && /^[a-z0-9]{6,40}\.(jpg|png|webp)$/.test(id);
export default async function handler(req, res) {
  const id = req.query.id;
  if (!okId(id)) return res.status(400).end();
  try {
    if (req.method === 'DELETE') {
      if (!canEdit(req)) return res.status(403).json({ error: 'not_granted' });
      const h = await head('gp/' + id); await del(h.url); return res.json({ ok: true });
    }
    const h = await head('gp/' + id);
    const r = await fetch(h.url);
    if (!r.ok) return res.status(404).end();
    res.setHeader('Content-Type', h.contentType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.status(404).end(); }
}
