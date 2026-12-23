import { canEdit, readBody } from './_lib.js';
export const config = { maxDuration: 60 };
// Google Gemini API (generateContent). Khóa: GEMINI_API_KEY. Model: GEMINI_MODEL.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!canEdit(req)) return res.status(403).json({ error: 'not_granted' });
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) return res.status(503).json({ error: 'no_ai' });
  const { input, json } = await readBody(req);
  const contents = typeof input === 'string' ? [{ role: 'user', parts: [{ text: input.slice(0, 20000) }] }]
    : Array.isArray(input) ? input.slice(-20).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content).slice(0, 20000) }] })) : null;
  if (!contents) return res.status(400).json({ error: 'bad_input' });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 4000, ...(json ? { responseMimeType: 'application/json' } : {}) } })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: j?.error?.message || 'ai_error' });
  const text = (j.candidates?.[0]?.content?.parts || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('');
  if (!text) return res.status(502).json({ error: 'empty_response' });
  res.json({ text });
}
