import { put } from '@vercel/blob';
import { canEdit } from './_lib.js';
export const config = { api: { bodyParser: false } };
// Kho Blob có thể là private (mặc định mới của Vercel) hoặc public: thử private trước.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!canEdit(req)) return res.status(403).json({ error: 'not_granted' });
  const type = String(req.headers['content-type'] || 'image/jpeg');
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return res.status(415).json({ error: 'bad_type' });
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 4e6) return res.status(413).json({ error: 'too_large' }); chunks.push(c); }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + (type === 'image/png' ? '.png' : type === 'image/webp' ? '.webp' : '.jpg');
  const body = Buffer.concat(chunks); let last;
  for (const access of [process.env.BLOB_ACCESS || 'private', 'public']) {
    try { await put('gp/' + id, body, { access, contentType: type, addRandomSuffix: false }); return res.json({ id, url: '/_blob/' + id, sizeBytes: n, contentType: type }); }
    catch (e) { last = e; }
  }
  res.status(503).json({ error: 'blob: ' + (last?.message || 'error') });
}
