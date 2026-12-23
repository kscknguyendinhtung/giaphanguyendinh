import { canEdit, storeInfo } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ edit: canEdit(req), protected: !!process.env.EDIT_PASSWORD, storage: storeInfo() });
}
