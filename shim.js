/* Thay cho window.claude khi chạy ngoài claude.ai.
   Có máy chủ (Vercel): dữ liệu ở /api/db, ảnh ở /api/upload, AI (Google Gemini) ở /api/ai.
   Không có máy chủ (mở file, GitHub Pages): dữ liệu lưu trong trình duyệt, không có ảnh và AI. */
(() => {
  const LSK = 'gp-pw', LDB = 'gp-local-db';
  const pw = () => { try { return localStorage.getItem(LSK) || '' } catch (e) { return '' } };
  const H = (x = {}) => ({ ...x, 'x-edit-password': pw() });
  let docs = {}, mode = null, edit = false, ready = null;
  const subs = new Set();
  const isColl = p => p.split('/').length % 2 === 1;
  const snapColl = c => ({
    docs: Object.keys(docs).filter(p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/'))
      .map(p => ({ id: p.slice(c.length + 1), data: () => JSON.parse(JSON.stringify(docs[p])) })),
    metadata: { fromCache: false }
  });
  const snapDoc = p => ({ id: p.split('/').pop(), exists: p in docs, data: () => p in docs ? JSON.parse(JSON.stringify(docs[p])) : undefined, metadata: { fromCache: false } });
  const emit = () => subs.forEach(s => { try { s.cb(isColl(s.path) ? snapColl(s.path) : snapDoc(s.path)) } catch (e) { console.error(e) } });
  const saveLocal = () => { try { localStorage.setItem(LDB, JSON.stringify(docs)) } catch (e) {} };
  async function pull() {
    if (mode === 'local') return;
    const r = await fetch('/api/db', { headers: H() });
    if (!r.ok) throw new Error('db ' + r.status);
    const j = await r.json(); docs = j.docs || {}; edit = !!j.edit; emit();
  }
  function init() {
    if (ready) return ready;
    ready = (async () => {
      try { await pull(); mode = 'server'; setInterval(() => { if (!document.hidden) pull().catch(() => {}) }, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull().catch(() => {}) }) }
      catch (e) { mode = 'local'; edit = true; try { docs = JSON.parse(localStorage.getItem(LDB) || '{}') } catch (e2) { docs = {} } }
      loginButton();
    })();
    return ready;
  }
  async function write(op, path, data) {
    if (mode === 'local') {
      if (op === 'delete') delete docs[path];
      else if (op === 'update') { if (!(path in docs)) throw { code: 'not_found' }; docs[path] = { ...docs[path], ...data } }
      else docs[path] = { ...data };
      saveLocal(); emit(); return;
    }
    const r = await fetch('/api/db', { method: 'POST', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify({ op, path, data }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: j.error || 'error', message: j.error };
    if (op === 'delete') delete docs[path]; else docs[path] = j.data;
    emit();
  }
  const clean = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v));
  const ref = path => ({
    path, id: path.split('/').pop(),
    set: d => write('set', path, clean(d)),
    update: d => write('update', path, clean(d)),
    delete: () => write('delete', path),
    get: async () => { await init(); return isColl(path) ? snapColl(path) : snapDoc(path) },
    onSnapshot(cb, err) { const s = { path, cb }; subs.add(s); init().then(() => subs.has(s) && cb(isColl(path) ? snapColl(path) : snapDoc(path))).catch(e => err && err(e)); return () => subs.delete(s) },
    doc: id => ref(path + '/' + id),
    collection: c => ref(path + '/' + c)
  });
  const db = { doc: ref, collection: ref };
  const assets = {
    async upload(blob, o = {}) {
      const r = await fetch('/api/upload', { method: 'POST', headers: H({ 'Content-Type': o.type || blob.type || 'image/jpeg' }), body: blob });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw { code: r.status === 413 ? 'quota_or_state' : (j.error || 'error') };
      return j;
    },
    async delete(id) { await fetch('/_blob/' + encodeURIComponent(id), { method: 'DELETE', headers: H() }) },
    async list() { return { assets: [], usage: {} } }
  };
  const downloads = {
    async save({ filename, data }) {
      const b = data instanceof Blob ? data : new Blob([data]);
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = filename || 'tai-ve'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
    }
  };
  const user = { isOwner: async () => edit, canEdit: async () => edit, can: async () => { await init(); return edit }, id: async () => 'me', me: async () => ({ id: 'me', name: '' }) };
  const ask = async (input, json) => {
    const r = await fetch('/api/ai', { method: 'POST', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify({ input, json: !!json }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: r.status === 403 ? 'not_granted' : r.status === 429 ? 'rate_limited' : (j.error || 'error'), message: j.error };
    return { text: j.text || '', truncated: false };
  };
  const sample = Object.assign(ask, {
    async json(input) { const { text } = await ask(input, true); const a = text.indexOf('{'), b = text.lastIndexOf('}'), a2 = text.indexOf('['), b2 = text.lastIndexOf(']'); const s = a >= 0 && (a2 < 0 || a < a2) ? text.slice(a, b + 1) : text.slice(a2, b2 + 1); return JSON.parse(s) },
    async limits() { return { images: false } }
  });
  function loginButton() {
    if (mode !== 'server' || document.getElementById('gpLogin')) return;
    const b = document.createElement('button');
    b.id = 'gpLogin'; b.type = 'button';
    b.textContent = pw() ? (edit ? 'Đăng xuất sửa' : 'Sai mật khẩu · đăng nhập lại') : (edit ? 'Đang mở quyền sửa' : 'Đăng nhập để sửa');
    b.style.cssText = 'position:fixed;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9999;font:13px system-ui,sans-serif;padding:7px 12px;border-radius:16px;border:1px solid #c99a3c;background:#fbf3df;color:#7d1a12;cursor:pointer;opacity:.85';
    b.onclick = async () => {
      if (pw() && edit) { localStorage.removeItem(LSK); location.reload(); return }
      const p = prompt('Mật khẩu chỉnh sửa gia phả:'); if (p == null) return;
      localStorage.setItem(LSK, p);
      const r = await fetch('/api/auth', { headers: H() }).then(x => x.json()).catch(() => ({}));
      if (!r.edit) { localStorage.removeItem(LSK); alert('Sai mật khẩu'); return }
      location.reload();
    };
    document.body.appendChild(b);
  }
  const caps = { db, assets, downloads, user, sample };
  window.claude = {
    async use(name) {
      await init();
      if (mode === 'local' && (name === 'assets' || name === 'sample')) return null;
      if (!edit && (name === 'assets' || name === 'sample')) return null;
      return caps[name] || null;
    }
  };
})();
